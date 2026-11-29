import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash?: string;
  salt?: string;
  createdAt: string;
  role: string;
  apiKey: string; // API Key propia y única de usuario para firmar registros
  authProvider?: 'google' | 'phone' | 'email';
  phoneNumber?: string;
  avatarUrl?: string;
  birthDate?: string; // Fecha de nacimiento (YYYY-MM-DD)
  identificationNumber?: string; // DNI / Identificación oficial
  googleId?: string;
  googleEmail?: string;
  preferences: {
    primaryInterest: string;
    categories: string[];
    alertSensitivity: 'standard' | 'high' | 'ultra';
    telemetryMode: 'balanced' | 'precision' | 'battery';
  };
  interactions: {
    telemetryScans: number;
    biometricsAnalyses: number;
    alertsTriggered: number;
    viewedRecommendations: string[];
    bookmarkedItems: string[];
    lastActiveAt: string;
  };
}

const DATA_DIR = path.join(process.cwd(), 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// In-memory active tokens mapped to user ID
const activeSessions = new Map<string, string>();

export function generateNewApiKey(): string {
  return 'apid_sec_' + crypto.randomBytes(18).toString('hex');
}

function ensureStorage(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(USERS_FILE)) {
      // Seed default demo user: operador@secondbit.io / nexus2026
      const demoSalt = crypto.randomBytes(16).toString('hex');
      const demoHash = hashPassword('nexus2026', demoSalt);
      const initialUsers: UserRecord[] = [
        {
          id: 'usr_operador_nexus',
          email: 'operador@secondbit.io',
          name: 'Operador Nexus #01',
          passwordHash: demoHash,
          salt: demoSalt,
          createdAt: new Date().toISOString(),
          role: 'Operador Certificado Second Bit',
          apiKey: 'apid_sec_9b83a17e04f2910d5c88b209fae3c1784d01',
          preferences: {
            primaryInterest: 'canine',
            categories: ['biometria', 'inercial', 'field_security'],
            alertSensitivity: 'high',
            telemetryMode: 'precision'
          },
          interactions: {
            telemetryScans: 4,
            biometricsAnalyses: 3,
            alertsTriggered: 1,
            viewedRecommendations: [],
            bookmarkedItems: ['feat-impact-simulation'],
            lastActiveAt: new Date().toISOString()
          }
        }
      ];
      fs.writeFileSync(USERS_FILE, JSON.stringify(initialUsers, null, 2), 'utf-8');
    }
  } catch (err) {
    console.error('Failed to initialize user storage:', err);
  }
}

export function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
}

export function readUsers(): UserRecord[] {
  ensureStorage();
  try {
    const raw = fs.readFileSync(USERS_FILE, 'utf-8');
    const users: UserRecord[] = JSON.parse(raw);
    let mutated = false;
    // Upgrade existing users without apiKey
    for (const u of users) {
      if (!u.apiKey) {
        u.apiKey = generateNewApiKey();
        mutated = true;
      }
    }
    if (mutated) {
      writeUsers(users);
    }
    return users;
  } catch {
    return [];
  }
}

export function writeUsers(users: UserRecord[]): void {
  ensureStorage();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

export function sanitizeUser(user: UserRecord) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, salt, ...safeUser } = user;
  return safeUser;
}

export function registerUser(
  email: string,
  password?: string,
  name?: string,
  identificationNumber?: string,
  birthDate?: string
) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Formato de correo electrónico inválido');
  }

  const cleanName = (name || '').trim();
  if (!cleanName) {
    throw new Error('El Nombre y Apellido es un requisito obligatorio.');
  }

  const cleanDni = (identificationNumber || '').trim();
  if (!cleanDni) {
    throw new Error('El Número de Identificación (DNI / Cédula / Pasaporte) es obligatorio.');
  }

  const cleanBirthDate = (birthDate || '').trim();
  if (!cleanBirthDate) {
    throw new Error('La Fecha de Nacimiento es un requisito obligatorio.');
  }

  const users = readUsers();
  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error('El correo electrónico ya se encuentra registrado');
  }

  const pwdToHash = password && password.length >= 4 ? password : 'nexus_' + cleanDni;
  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(pwdToHash, salt);
  const newUser: UserRecord = {
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    email: normalizedEmail,
    name: cleanName,
    identificationNumber: cleanDni,
    birthDate: cleanBirthDate,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
    role: 'Propietario / Operador ApacheID',
    apiKey: generateNewApiKey(),
    preferences: {
      primaryInterest: 'canine',
      categories: ['biometria', 'inercial'],
      alertSensitivity: 'standard',
      telemetryMode: 'balanced'
    },
    interactions: {
      telemetryScans: 0,
      biometricsAnalyses: 0,
      alertsTriggered: 0,
      viewedRecommendations: [],
      bookmarkedItems: [],
      lastActiveAt: new Date().toISOString()
    }
  };

  users.push(newUser);
  writeUsers(users);

  const token = `tok_${crypto.randomBytes(24).toString('hex')}`;
  activeSessions.set(token, newUser.id);

  return { token, user: sanitizeUser(newUser) };
}

export function authenticateUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const users = readUsers();
  const user = users.find((u) => u.email === normalizedEmail);

  if (!user) {
    throw new Error('Credenciales incorrectas: usuario no encontrado');
  }

  if (!user.salt || !user.passwordHash) {
    throw new Error('Esta cuenta fue registrada mediante Google o Teléfono. Inicia sesión utilizando dicho proveedor.');
  }

  const computedHash = hashPassword(password, user.salt);
  if (computedHash !== user.passwordHash) {
    throw new Error('Credenciales incorrectas: contraseña no válida');
  }

  user.interactions.lastActiveAt = new Date().toISOString();
  writeUsers(users);

  const token = `tok_${crypto.randomBytes(24).toString('hex')}`;
  activeSessions.set(token, user.id);

  return { token, user: sanitizeUser(user) };
}

export function getUserByToken(token: string): UserRecord | null {
  if (!token) return null;
  const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
  const userId = activeSessions.get(cleanToken);
  if (!userId) return null;

  const users = readUsers();
  const found = users.find((u) => u.id === userId);
  return found || null;
}

export function getUserByApiKey(apiKey: string): UserRecord | null {
  if (!apiKey) return null;
  const cleanKey = apiKey.trim();
  const users = readUsers();
  const found = users.find((u) => u.apiKey === cleanKey);
  return found || null;
}

export function getUserByTokenOrApiKey(headerOrKey: string): UserRecord | null {
  if (!headerOrKey) return null;
  const clean = headerOrKey.replace(/^Bearer\s+/i, '').trim();
  // Check active token first
  const userFromToken = getUserByToken(clean);
  if (userFromToken) return userFromToken;
  // Check API Key
  return getUserByApiKey(clean);
}

export function regenerateUserApiKey(userId: string): string {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) throw new Error('Usuario no encontrado');

  const newKey = generateNewApiKey();
  user.apiKey = newKey;
  writeUsers(users);
  return newKey;
}

export function terminateSession(token: string): boolean {
  if (!token) return false;
  const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
  return activeSessions.delete(cleanToken);
}

export function updateUserPreferences(
  userId: string,
  newPreferences: Partial<UserRecord['preferences']>
) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) throw new Error('Usuario no encontrado');

  user.preferences = {
    ...user.preferences,
    ...newPreferences
  };
  writeUsers(users);
  return sanitizeUser(user);
}

export function recordInteraction(
  userId: string,
  interactionType:
    | 'telemetry_scan'
    | 'biometrics_analysis'
    | 'alert_triggered'
    | 'bookmark_item'
    | 'view_recommendation'
    | 'reset_interactions',
  itemId?: string
) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return null;

  if (interactionType === 'telemetry_scan') {
    user.interactions.telemetryScans = (user.interactions.telemetryScans || 0) + 1;
  } else if (interactionType === 'biometrics_analysis') {
    user.interactions.biometricsAnalyses = (user.interactions.biometricsAnalyses || 0) + 1;
  } else if (interactionType === 'alert_triggered') {
    user.interactions.alertsTriggered = (user.interactions.alertsTriggered || 0) + 1;
  } else if (interactionType === 'bookmark_item' && itemId) {
    if (!user.interactions.bookmarkedItems) user.interactions.bookmarkedItems = [];
    if (user.interactions.bookmarkedItems.includes(itemId)) {
      user.interactions.bookmarkedItems = user.interactions.bookmarkedItems.filter((id) => id !== itemId);
    } else {
      user.interactions.bookmarkedItems.push(itemId);
    }
  } else if (interactionType === 'view_recommendation' && itemId) {
    if (!user.interactions.viewedRecommendations) user.interactions.viewedRecommendations = [];
    if (!user.interactions.viewedRecommendations.includes(itemId)) {
      user.interactions.viewedRecommendations.push(itemId);
    }
  } else if (interactionType === 'reset_interactions') {
    user.interactions.telemetryScans = 0;
    user.interactions.biometricsAnalyses = 0;
    user.interactions.alertsTriggered = 0;
    user.interactions.bookmarkedItems = [];
    user.interactions.viewedRecommendations = [];
  }

  user.interactions.lastActiveAt = new Date().toISOString();
  writeUsers(users);
  return sanitizeUser(user);
}

// Active Phone OTP store (phoneNumber -> record)
interface PhoneOtpRecord {
  phoneNumber: string;
  code: string;
  expiresAt: number;
  attempts: number;
}
const activePhoneOtps = new Map<string, PhoneOtpRecord>();

/**
 * Autentica o registra un usuario mediante Cuenta de Google
 */
export function authenticateWithGoogle(
  email: string,
  name?: string,
  googleId?: string,
  avatarUrl?: string
) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Dirección de correo de Google inválida');
  }

  const users = readUsers();
  let user = users.find(
    (u) =>
      u.email === normalizedEmail ||
      (googleId && u.googleId === googleId)
  );

  if (user) {
    user.authProvider = 'google';
    if (googleId && !user.googleId) user.googleId = googleId;
    if (avatarUrl && !user.avatarUrl) user.avatarUrl = avatarUrl;
    if (name && (!user.name || user.name === user.email.split('@')[0])) {
      user.name = name;
    }
    if (!user.apiKey) {
      user.apiKey = generateNewApiKey();
    }
    user.interactions.lastActiveAt = new Date().toISOString();
  } else {
    user = {
      id: `usr_goog_${crypto.randomBytes(8).toString('hex')}`,
      email: normalizedEmail,
      name: name?.trim() || normalizedEmail.split('@')[0],
      createdAt: new Date().toISOString(),
      role: 'Operador Nexus (Google)',
      apiKey: generateNewApiKey(),
      authProvider: 'google',
      googleId: googleId || `gid_${crypto.randomBytes(10).toString('hex')}`,
      avatarUrl: avatarUrl || undefined,
      preferences: {
        primaryInterest: 'canine',
        categories: ['biometria', 'inercial'],
        alertSensitivity: 'standard',
        telemetryMode: 'balanced'
      },
      interactions: {
        telemetryScans: 0,
        biometricsAnalyses: 0,
        alertsTriggered: 0,
        viewedRecommendations: [],
        bookmarkedItems: [],
        lastActiveAt: new Date().toISOString()
      }
    };
    users.push(user);
  }

  writeUsers(users);
  const token = `tok_${crypto.randomBytes(24).toString('hex')}`;
  activeSessions.set(token, user.id);

  return { token, user: sanitizeUser(user) };
}

/**
 * Envía un código OTP de 6 dígitos al número de teléfono especificado
 */
export function sendPhoneVerificationCode(phoneNumber: string) {
  const cleaned = phoneNumber.replace(/[^\d+]/g, '').trim();
  if (!cleaned || cleaned.length < 8) {
    throw new Error('El número de teléfono debe incluir código de país y al menos 8 dígitos.');
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutos de validez

  activePhoneOtps.set(cleaned, {
    phoneNumber: cleaned,
    code,
    expiresAt,
    attempts: 0
  });

  return {
    success: true,
    message: `Código de verificación SMS emitido para ${cleaned}`,
    phoneNumber: cleaned,
    code // Código emitido para visualización en el simulador de SMS en vivo
  };
}

/**
 * Valida el código OTP de teléfono y autentica o crea la cuenta con su API Key propia
 */
export function verifyPhoneCode(phoneNumber: string, code: string, name?: string) {
  const cleaned = phoneNumber.replace(/[^\d+]/g, '').trim();
  const trimmedCode = (code || '').trim();

  if (!cleaned) {
    throw new Error('Número de teléfono requerido');
  }
  if (!trimmedCode || trimmedCode.length !== 6) {
    throw new Error('El código de verificación debe contener exactamente 6 dígitos');
  }

  const record = activePhoneOtps.get(cleaned);
  if (!record) {
    throw new Error('No hay solicitud de código activa para este número o ha expirado. Solicita un nuevo código.');
  }

  if (Date.now() > record.expiresAt) {
    activePhoneOtps.delete(cleaned);
    throw new Error('El código ha expirado (validez 5 minutos). Solicita un nuevo código.');
  }

  if (record.attempts >= 5) {
    activePhoneOtps.delete(cleaned);
    throw new Error('Demasiados intentos fallidos. Por seguridad solicita un nuevo código SMS.');
  }

  if (record.code !== trimmedCode) {
    record.attempts += 1;
    throw new Error(`Código de verificación incorrecto. Intento ${record.attempts} de 5.`);
  }

  // Verificación exitosa: consumir código
  activePhoneOtps.delete(cleaned);

  const users = readUsers();
  let user = users.find((u) => u.phoneNumber === cleaned);

  if (user) {
    if (!user.apiKey) {
      user.apiKey = generateNewApiKey();
    }
    if (name && (!user.name || user.name.startsWith('Operador Móvil'))) {
      user.name = name;
    }
    user.interactions.lastActiveAt = new Date().toISOString();
  } else {
    const safeDigits = cleaned.replace(/\D/g, '');
    const virtualEmail = `tel_${safeDigits}@nexus.secondbit.io`;
    user = {
      id: `usr_ph_${crypto.randomBytes(8).toString('hex')}`,
      email: virtualEmail,
      phoneNumber: cleaned,
      name: name?.trim() || `Operador (+${cleaned.slice(-4)})`,
      createdAt: new Date().toISOString(),
      role: 'Operador Móvil Nexus',
      apiKey: generateNewApiKey(),
      authProvider: 'phone',
      preferences: {
        primaryInterest: 'canine',
        categories: ['biometria', 'inercial'],
        alertSensitivity: 'standard',
        telemetryMode: 'balanced'
      },
      interactions: {
        telemetryScans: 0,
        biometricsAnalyses: 0,
        alertsTriggered: 0,
        viewedRecommendations: [],
        bookmarkedItems: [],
        lastActiveAt: new Date().toISOString()
      }
    };
    users.push(user);
  }

  writeUsers(users);
  const token = `tok_${crypto.randomBytes(24).toString('hex')}`;
  activeSessions.set(token, user.id);

  return { token, user: sanitizeUser(user) };
}

/**
 * Vincula / Asocia una Cuenta de Google al perfil del usuario autenticado
 */
export function linkGoogleToUser(
  userId: string,
  googleEmail: string,
  name?: string,
  googleId?: string,
  avatarUrl?: string
) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) {
    throw new Error('Usuario no encontrado');
  }

  const normalized = googleEmail.trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('Dirección de correo de Google inválida');
  }

  // Verificar si otro usuario ya está usando esta cuenta de Google
  const conflict = users.find(
    (u) =>
      u.id !== userId &&
      (u.email === normalized ||
        u.googleEmail === normalized ||
        (googleId && u.googleId === googleId))
  );
  if (conflict) {
    throw new Error('Esta cuenta de Google ya se encuentra asociada a otro operador.');
  }

  user.googleId = googleId || `gid_${crypto.randomBytes(10).toString('hex')}`;
  user.googleEmail = normalized;
  if (avatarUrl) user.avatarUrl = avatarUrl;
  if (!user.name || user.name.startsWith('Operador (+') || user.name.startsWith('Operador Móvil')) {
    if (name) user.name = name;
  }
  user.interactions.lastActiveAt = new Date().toISOString();
  writeUsers(users);

  return sanitizeUser(user);
}

/**
 * Desvincula la Cuenta de Google del perfil
 */
export function unlinkGoogleFromUser(userId: string) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) {
    throw new Error('Usuario no encontrado');
  }

  if (!user.phoneNumber && !user.passwordHash) {
    throw new Error('No puedes desvincular Google si es tu único método de acceso.');
  }

  delete user.googleId;
  delete user.googleEmail;
  if (user.authProvider === 'google') {
    user.authProvider = user.phoneNumber ? 'phone' : 'email';
  }
  user.interactions.lastActiveAt = new Date().toISOString();
  writeUsers(users);

  return sanitizeUser(user);
}
