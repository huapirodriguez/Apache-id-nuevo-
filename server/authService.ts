import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  role: string;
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
    return JSON.parse(raw);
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

export function registerUser(email: string, password: string, name?: string) {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Formato de correo electrónico inválido');
  }
  if (!password || password.length < 6) {
    throw new Error('La contraseña debe contener al menos 6 caracteres');
  }

  const users = readUsers();
  if (users.some((u) => u.email === normalizedEmail)) {
    throw new Error('El correo electrónico ya se encuentra registrado');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const newUser: UserRecord = {
    id: `usr_${crypto.randomBytes(8).toString('hex')}`,
    email: normalizedEmail,
    name: name?.trim() || normalizedEmail.split('@')[0],
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
    role: 'Operador Nexus',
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
  interactionType: 'telemetry_scan' | 'biometrics_analysis' | 'alert_triggered' | 'bookmark_item',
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
  }

  user.interactions.lastActiveAt = new Date().toISOString();
  writeUsers(users);
  return sanitizeUser(user);
}
