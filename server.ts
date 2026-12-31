import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import {
  registerUser,
  authenticateUser,
  authenticateWithGoogle,
  sendPhoneVerificationCode,
  verifyPhoneCode,
  linkGoogleToUser,
  unlinkGoogleFromUser,
  getUserByToken,
  getUserByApiKey,
  getUserByTokenOrApiKey,
  regenerateUserApiKey,
  terminateSession,
  updateUserPreferences,
  recordInteraction,
  sanitizeUser
} from './server/authService.ts';
import {
  registerPetOwnership,
  getAnimalsByOwner,
  readRegisteredAnimals,
  verifyAnimalByHash,
  updateRegisteredAnimal,
  deleteRegisteredAnimal
} from './server/animalService.ts';
import { computeRecommendations } from './src/lib/recommendations.ts';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Helper to authenticate user via Token (Bearer) or personal API Key (X-API-Key or Bearer)
function extractUserFromRequest(req: express.Request) {
  const apiKeyHeader = (req.headers['x-api-key'] || '') as string;
  if (apiKeyHeader) {
    return getUserByApiKey(apiKeyHeader);
  }
  const authHeader = (req.headers.authorization || '') as string;
  if (authHeader) {
    return getUserByTokenOrApiKey(authHeader);
  }
  return null;
}

// CORS headers for PWA validation tools, PWABuilder, Capacitor Android WebView, and remote verification
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Body parser for JSON with base64 images
app.use(express.json({ limit: '15mb' }));

// Manifest endpoints for PWABuilder and browser installation
app.get(['/manifest.json', '/manifest.webmanifest'], (req, res) => {
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(path.join(process.cwd(), 'public', 'manifest.json'));
});

// Health endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'ApacheID Core Nexus Server', timestamp: new Date().toISOString() });
});

// App version endpoint (never cached) so web, PWA, and Android clients can prompt users to update
app.get('/api/version', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  let version = '2.1.0';
  try {
    const pkgPath = path.join(process.cwd(), 'package.json');
    const pkgRaw = fs.readFileSync(pkgPath, 'utf-8');
    const pkgParsed = JSON.parse(pkgRaw);
    if (typeof pkgParsed.version === 'string' && pkgParsed.version.trim()) {
      version = pkgParsed.version.trim();
    }
  } catch {
    // Fallback to default version
  }

  res.json({
    version,
    title: 'Nueva versión disponible',
    message: 'Actualizá ApacheID para usar el escáner más rápido y la interfaz más simple.',
    updatedAt: new Date().toISOString()
  });
});

// Digital Asset Links for Google Play TWA Verification
app.get('/.well-known/assetlinks.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.sendFile(path.join(process.cwd(), 'public', '.well-known', 'assetlinks.json'));
});

// Security & Architecture Documentation Endpoint
app.get('/docs/SECURITY_DOCUMENTATION.md', (req, res) => {
  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.sendFile(path.join(process.cwd(), 'docs', 'SECURITY_DOCUMENTATION.md'));
});

// Authentication endpoints
app.post('/api/auth/signup', (req, res) => {
  try {
    const { email, password, name, identificationNumber, birthDate } = req.body;
    const result = registerUser(email, password, name, identificationNumber, birthDate);
    res.status(201).json({ success: true, ...result });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error al procesar el registro' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;
    const result = authenticateUser(email, password);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(401).json({ success: false, error: err.message || 'Credenciales no válidas' });
  }
});

// Helper to verify Firebase ID Tokens (no IAM required)
function getVerifiedAdminAuth() {
  const configPath = path.join(process.cwd(), 'firebase-applet-config.json');
  if (!fs.existsSync(configPath)) return null;
  const firebaseCfg = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  const projectId = firebaseCfg?.projectId;
  if (!projectId || projectId === 'remixed-project-id') return null;
  const adminApp = getAdminApps().length ? getAdminApp() : initializeAdminApp({ projectId });
  return getAdminAuth(adminApp);
}

// Google Account Authentication Endpoint (Verifies Firebase Google OAuth ID Token)
app.post('/api/auth/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ success: false, error: 'Token de autenticación de Google requerido' });
    }

    const adminAuth = getVerifiedAdminAuth();
    if (!adminAuth) {
      return res.status(503).json({ success: false, error: 'Servicio Firebase Auth no configurado en el servidor.' });
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email || decoded.email_verified !== true) {
      return res.status(401).json({ success: false, error: 'Tu cuenta de Google debe tener un correo verificado.' });
    }

    const result = authenticateWithGoogle(
      decoded.email,
      decoded.name || decoded.email.split('@')[0],
      decoded.uid,
      decoded.picture
    );
    res.json({ success: true, ...result });
  } catch (err: any) {
    console.error('Error verifying Google ID token:', err?.message || err);
    res.status(401).json({ success: false, error: 'Token de Google inválido o expirado. Vuelve a iniciar sesión.' });
  }
});

// Phone Number SMS Code Request Endpoint
app.post('/api/auth/phone/send-code', (req, res) => {
  try {
    const { phoneNumber } = req.body;
    if (!phoneNumber) {
      return res.status(400).json({ success: false, error: 'Número de teléfono requerido' });
    }
    const result = sendPhoneVerificationCode(phoneNumber);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error al emitir código SMS' });
  }
});

// Phone Number SMS Code Verification & Login Endpoint
app.post('/api/auth/phone/verify', (req, res) => {
  try {
    const { phoneNumber, code, name } = req.body;
    if (!phoneNumber || !code) {
      return res.status(400).json({ success: false, error: 'Número de teléfono y código de 6 dígitos requeridos' });
    }
    const result = verifyPhoneCode(phoneNumber, code, name);
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(401).json({ success: false, error: err.message || 'Código de verificación inválido' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const authHeader = req.headers.authorization || '';
  terminateSession(authHeader);
  res.json({ success: true, message: 'Sesión finalizada exitosamente' });
});

app.get('/api/auth/me', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Sesión no válida o expirada' });
  }
  res.json({ success: true, user: sanitizeUser(user) });
});

// User API Key Management Endpoints
app.get('/api/user/api-key', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'No autenticado. Inicia sesión para consultar tu API Key.' });
  }
  res.json({
    success: true,
    apiKey: user.apiKey,
    userId: user.id,
    ownerName: user.name,
    ownerEmail: user.email,
    issuedAt: user.createdAt
  });
});

app.post('/api/user/regenerate-api-key', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'No autenticado. Inicia sesión para regenerar tu API Key.' });
  }
  try {
    const newKey = regenerateUserApiKey(user.id);
    res.json({
      success: true,
      apiKey: newKey,
      message: 'Se ha generado exitosamente una nueva clave criptográfica para tu cuenta.'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Error al regenerar API Key' });
  }
});

app.post('/api/user/link-google', async (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'No autenticado. Inicia sesión para vincular tu cuenta de Google.' });
  }
  try {
    const { idToken } = req.body;
    if (!idToken || typeof idToken !== 'string') {
      return res.status(400).json({ success: false, error: 'Token de verificación de Google requerido' });
    }

    const adminAuth = getVerifiedAdminAuth();
    if (!adminAuth) {
      return res.status(503).json({ success: false, error: 'Servicio Firebase Auth no configurado en el servidor.' });
    }

    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.email || decoded.email_verified !== true) {
      return res.status(401).json({ success: false, error: 'Tu cuenta de Google debe tener un correo verificado.' });
    }

    const updated = linkGoogleToUser(
      user.id,
      decoded.email,
      decoded.name || decoded.email.split('@')[0],
      decoded.uid,
      decoded.picture
    );
    res.json({ success: true, user: updated, message: 'Cuenta de Google asociada exitosamente.' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error al asociar cuenta de Google' });
  }
});

app.post('/api/user/unlink-google', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'No autenticado' });
  }
  try {
    const updated = unlinkGoogleFromUser(user.id);
    res.json({ success: true, user: updated, message: 'Cuenta de Google desvinculada.' });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Error al desvincular cuenta de Google' });
  }
});

// Real-time telemetry tracking: connected users & real scans per region
interface ClientSessionInfo {
  lastSeen: number;
  ip: string;
  country: string;
  countryCode: string;
  regionName: string;
  city?: string;
}

const activeClientSessions = new Map<string, ClientSessionInfo>();

interface RegionalScanStats {
  totalProcessedAnimals: number;
  scansByCountry: Record<string, { name: string; code: string; count: number; regionName: string }>;
  scansByRegion: Record<string, number>;
}

const STATS_FILE = path.join(process.cwd(), 'data', 'telemetry_stats.json');

const KNOWN_REGIONS = ['Nodo Cono Sur', 'Nodo Andino', 'Nodo Internacional'] as const;

const COUNTRY_MAP: Record<string, { name: string; regionName: string }> = {
  AR: { name: 'Argentina', regionName: 'Nodo Cono Sur' },
  CL: { name: 'Chile', regionName: 'Nodo Cono Sur' },
  UY: { name: 'Uruguay', regionName: 'Nodo Cono Sur' },
  BR: { name: 'Brasil', regionName: 'Nodo Cono Sur' },
  CO: { name: 'Colombia', regionName: 'Nodo Andino' },
  PE: { name: 'Perú', regionName: 'Nodo Andino' },
  EC: { name: 'Ecuador', regionName: 'Nodo Andino' },
  MX: { name: 'México', regionName: 'Nodo Internacional' },
  ES: { name: 'España', regionName: 'Nodo Internacional' },
  US: { name: 'Estados Unidos', regionName: 'Nodo Internacional' }
};

function createEmptyStats(): RegionalScanStats {
  return {
    totalProcessedAnimals: 0,
    scansByCountry: {},
    scansByRegion: {
      'Nodo Cono Sur': 0,
      'Nodo Andino': 0,
      'Nodo Internacional': 0
    }
  };
}

function detectClientRegion(req: express.Request): { country: string; countryCode: string; regionName: string; city?: string } {
  // Check Cloudflare, App Engine, Cloud Run or standard headers
  const cfCountry = (req.headers['cf-ipcountry'] as string) || '';
  const gcpRegion = (req.headers['x-appengine-country'] as string) || (req.headers['x-client-geo-country'] as string) || '';
  const acceptLang = (req.headers['accept-language'] as string) || '';
  const timezone = (req.headers['x-client-timezone'] as string) || (req.query.tz as string) || '';

  // Determine country from headers or fallback
  let code = (cfCountry || gcpRegion || '').toUpperCase().trim();

  if (!code || code === 'XX' || code === 'T1' || !/^[A-Z]{2}$/.test(code)) {
    // Infer from timezone or accept-language
    if (timezone.includes('Argentina') || timezone.includes('Buenos_Aires') || acceptLang.includes('es-AR')) {
      code = 'AR';
    } else if (timezone.includes('Santiago') || acceptLang.includes('es-CL')) {
      code = 'CL';
    } else if (timezone.includes('Montevideo') || acceptLang.includes('es-UY')) {
      code = 'UY';
    } else if (timezone.includes('Bogota') || acceptLang.includes('es-CO')) {
      code = 'CO';
    } else if (timezone.includes('Lima') || acceptLang.includes('es-PE')) {
      code = 'PE';
    } else if (timezone.includes('Mexico') || acceptLang.includes('es-MX')) {
      code = 'MX';
    } else if (timezone.includes('Madrid') || acceptLang.includes('es-ES')) {
      code = 'ES';
    } else if (timezone.includes('America') || acceptLang.includes('en-US')) {
      code = 'AR'; // Primary base
    } else {
      code = 'AR';
    }
  }

  const match = COUNTRY_MAP[code];
  if (match) {
    return {
      country: match.name,
      countryCode: code,
      regionName: match.regionName
    };
  }

  return {
    country: code,
    countryCode: code,
    regionName: 'Nodo Internacional'
  };
}

function reconcileStats(raw: unknown): { stats: RegionalScanStats; repaired: boolean } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { stats: createEmptyStats(), repaired: true };
  }

  const input = raw as Partial<RegionalScanStats>;
  const scansByCountry: RegionalScanStats['scansByCountry'] = {};
  const scansByRegion: Record<string, number> = {
    'Nodo Cono Sur': 0,
    'Nodo Andino': 0,
    'Nodo Internacional': 0
  };
  let repaired = false;
  let computedTotal = 0;

  if (input.scansByCountry && typeof input.scansByCountry === 'object' && !Array.isArray(input.scansByCountry)) {
    for (const [rawCode, entry] of Object.entries(input.scansByCountry)) {
      if (!entry || typeof entry !== 'object') {
        repaired = true;
        continue;
      }
      const code = String(entry.code || rawCode).toUpperCase().trim().slice(0, 8);
      if (!code) {
        repaired = true;
        continue;
      }
      const rawCount = Number(entry.count);
      const count = Number.isFinite(rawCount) && rawCount >= 0 ? Math.floor(rawCount) : 0;
      if (count !== entry.count) repaired = true;

      const knownCountry = COUNTRY_MAP[code];
      const regionName =
        typeof entry.regionName === 'string' && KNOWN_REGIONS.includes(entry.regionName as (typeof KNOWN_REGIONS)[number])
          ? entry.regionName
          : knownCountry?.regionName || 'Nodo Internacional';
      const name =
        typeof entry.name === 'string' && entry.name.trim().length > 0
          ? entry.name.trim()
          : knownCountry?.name || code;

      if (code !== rawCode || regionName !== entry.regionName || name !== entry.name) {
        repaired = true;
      }

      if (count > 0) {
        scansByCountry[code] = {
          name,
          code,
          count: (scansByCountry[code]?.count || 0) + count,
          regionName
        };
        scansByRegion[regionName] = (scansByRegion[regionName] || 0) + count;
        computedTotal += count;
      } else {
        repaired = true;
      }
    }
  } else {
    repaired = true;
  }

  if (input.totalProcessedAnimals !== computedTotal) {
    repaired = true;
  }

  if (!input.scansByRegion || typeof input.scansByRegion !== 'object' || Array.isArray(input.scansByRegion)) {
    repaired = true;
  } else {
    for (const reg of KNOWN_REGIONS) {
      if (input.scansByRegion[reg] !== scansByRegion[reg]) {
        repaired = true;
      }
    }
    if (Object.keys(input.scansByRegion).length !== Object.keys(scansByRegion).length) {
      repaired = true;
    }
  }

  return {
    stats: {
      totalProcessedAnimals: computedTotal,
      scansByCountry,
      scansByRegion
    },
    repaired
  };
}

function savePersistentStats(stats: RegionalScanStats): void {
  const tmpFile = `${STATS_FILE}.tmp`;
  try {
    const dir = path.dirname(STATS_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(tmpFile, JSON.stringify(stats, null, 2) + '\n', 'utf-8');
    fs.renameSync(tmpFile, STATS_FILE);
  } catch (err) {
    console.warn('No se pudo guardar telemetry_stats.json:', err instanceof Error ? err.message : err);
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // ignore cleanup error
    }
  }
}

function getPersistentStats(): RegionalScanStats {
  try {
    if (fs.existsSync(STATS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATS_FILE, 'utf-8'));
      const { stats, repaired } = reconcileStats(parsed);
      if (repaired) {
        savePersistentStats(stats);
      }
      return stats;
    }
  } catch (err) {
    console.warn('telemetry_stats.json corrupto o ilegible, reparando:', err instanceof Error ? err.message : err);
  }
  const empty = createEmptyStats();
  savePersistentStats(empty);
  return empty;
}

let globalStats = getPersistentStats();
let peakTodayState = {
  day: new Date().toISOString().slice(0, 10),
  count: 0
};

function updateDailyPeak(activeCount: number): number {
  const today = new Date().toISOString().slice(0, 10);
  if (peakTodayState.day !== today) {
    peakTodayState = { day: today, count: activeCount };
  } else if (activeCount > peakTodayState.count) {
    peakTodayState.count = activeCount;
  }
  return peakTodayState.count;
}

interface SseClient {
  id: string;
  res: express.Response;
}

const sseClients = new Set<SseClient>();
const recentCentinelaAlerts: Array<{
  id: string;
  timestamp: string;
  isoTimestamp: string;
  severity: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  anomalyType: string;
  telemetry?: { alpha: number; beta: number; gamma: number };
  gForce?: number;
  fcmStatus?: string;
  operatorName?: string;
}> = [];

function buildTelemetrySnapshot(extraGeo?: { country: string; countryCode: string; regionName: string }) {
  const realActiveUsers = activeClientSessions.size;
  const peakToday = updateDailyPeak(realActiveUsers);
  const connectedByRegion: Record<string, { count: number; countries: Record<string, number> }> = {
    'Nodo Cono Sur (AR/CL/UY)': { count: 0, countries: {} },
    'Nodo Andino (CO/PE)': { count: 0, countries: {} },
    'Nodo Internacional (MX/ES/US)': { count: 0, countries: {} }
  };

  for (const session of activeClientSessions.values()) {
    let targetKey = 'Nodo Cono Sur (AR/CL/UY)';
    if (session.regionName === 'Nodo Andino') {
      targetKey = 'Nodo Andino (CO/PE)';
    } else if (session.regionName === 'Nodo Internacional') {
      targetKey = 'Nodo Internacional (MX/ES/US)';
    }
    connectedByRegion[targetKey].count += 1;
    connectedByRegion[targetKey].countries[session.country] =
      (connectedByRegion[targetKey].countries[session.country] || 0) + 1;
  }

  const countryList = Object.values(globalStats.scansByCountry || {}).sort((a, b) => b.count - a.count);
  const topCountry = countryList[0] || { name: 'Sin datos', code: '--', count: 0, regionName: 'Nodo Cono Sur' };
  const topRegionEntry = Object.entries(globalStats.scansByRegion || {}).sort((a, b) => b[1] - a[1])[0];
  const topRegionName = topRegionEntry?.[0] || 'Nodo Cono Sur';
  const activeProcessingNow = realActiveUsers > 0 ? Math.min(realActiveUsers, Math.max(1, Math.round(realActiveUsers * 0.4))) : 0;

  return {
    success: true,
    connectedUsers: realActiveUsers,
    totalProcessedAnimals: globalStats.totalProcessedAnimals,
    activeProcessingNow,
    localCount: realActiveUsers,
    peakToday,
    timestamp: new Date().toISOString(),
    regions: [
      {
        name: 'Nodo Cono Sur (AR/CL/UY)',
        count: connectedByRegion['Nodo Cono Sur (AR/CL/UY)'].count,
        scansCount: globalStats.scansByRegion['Nodo Cono Sur'] ?? 0,
        isPrimary: topRegionName === 'Nodo Cono Sur'
      },
      {
        name: 'Nodo Andino (CO/PE)',
        count: connectedByRegion['Nodo Andino (CO/PE)'].count,
        scansCount: globalStats.scansByRegion['Nodo Andino'] ?? 0,
        isPrimary: topRegionName === 'Nodo Andino'
      },
      {
        name: 'Nodo Internacional (MX/ES/US)',
        count: connectedByRegion['Nodo Internacional (MX/ES/US)'].count,
        scansCount: globalStats.scansByRegion['Nodo Internacional'] ?? 0,
        isPrimary: topRegionName === 'Nodo Internacional'
      }
    ],
    topScanningCountry: {
      name: topCountry.name,
      code: topCountry.code,
      totalScans: topCountry.count,
      percentage:
        globalStats.totalProcessedAnimals > 0
          ? Math.round((topCountry.count / globalStats.totalProcessedAnimals) * 100)
          : 0,
      region: topCountry.regionName || topRegionName
    },
    topScanningRegion: {
      name: topRegionName,
      totalScans: globalStats.scansByRegion[topRegionName] ?? 0
    },
    clientDetectedLocation: extraGeo
      ? {
          country: extraGeo.country,
          code: extraGeo.countryCode,
          region: extraGeo.regionName
        }
      : undefined
  };
}

function broadcastRealtimeEvent(eventName: string, payload: unknown) {
  if (sseClients.size === 0) return;
  const serialized = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    if (client.res.writableEnded || client.res.destroyed) {
      sseClients.delete(client);
      continue;
    }
    try {
      client.res.write(serialized);
    } catch {
      sseClients.delete(client);
    }
  }
}

export function recordBiometricScan(clientGeo?: { country: string; countryCode: string; regionName: string }): number {
  globalStats.totalProcessedAnimals += 1;
  const cCode = clientGeo?.countryCode || 'AR';
  const cName = clientGeo?.country || 'Argentina';
  const regName = clientGeo?.regionName || 'Nodo Cono Sur';

  if (!globalStats.scansByCountry) globalStats.scansByCountry = {};
  if (!globalStats.scansByRegion) globalStats.scansByRegion = {};

  if (!globalStats.scansByCountry[cCode]) {
    globalStats.scansByCountry[cCode] = { name: cName, code: cCode, count: 0, regionName: regName };
  }
  globalStats.scansByCountry[cCode].count += 1;
  globalStats.scansByRegion[regName] = (globalStats.scansByRegion[regName] || 0) + 1;

  savePersistentStats(globalStats);
  broadcastRealtimeEvent('scan-completed', buildTelemetrySnapshot(clientGeo));
  return globalStats.totalProcessedAnimals;
}

// Clean up stale client sessions every 10 seconds
setInterval(() => {
  const now = Date.now();
  let removed = false;
  for (const [clientId, session] of activeClientSessions.entries()) {
    if (now - session.lastSeen > 35000) {
      activeClientSessions.delete(clientId);
      removed = true;
    }
  }
  if (removed) {
    broadcastRealtimeEvent('telemetry', buildTelemetrySnapshot());
  }
}, 10000);

// Rotate SSE connections gracefully before reverse-proxy / Cloud Run gateway timeouts (60s)
const SSE_MAX_DURATION_MS = 45000;

// Real-time Server-Sent Events (SSE) stream for live telemetry, scan counters, and Centinela alerts
app.get('/api/realtime/stream', (req, res) => {
  const clientId = String(req.query.clientId || req.ip || `sse_${Date.now()}`).slice(0, 100);
  const geo = detectClientRegion(req);

  activeClientSessions.set(clientId, {
    lastSeen: Date.now(),
    ip: req.ip || '',
    country: geo.country,
    countryCode: geo.countryCode,
    regionName: geo.regionName
  });

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const sseClient: SseClient = { id: clientId, res };
  sseClients.add(sseClient);

  const safeWrite = (chunk: string) => {
    if (res.writableEnded || res.destroyed) return false;
    try {
      res.write(chunk);
      return true;
    } catch {
      return false;
    }
  };

  // Ask EventSource to reconnect quickly after graceful stream rotation
  safeWrite('retry: 1500\n\n');

  // Send immediate telemetry snapshot to the connecting client and notify all clients
  const snapshot = buildTelemetrySnapshot(geo);
  safeWrite(`event: telemetry\ndata: ${JSON.stringify(snapshot)}\n\n`);
  for (const recentAlert of recentCentinelaAlerts.slice(0, 5)) {
    safeWrite(`event: centinela-alert\ndata: ${JSON.stringify({ alert: recentAlert })}\n\n`);
  }
  broadcastRealtimeEvent('telemetry', snapshot);

  let cleaned = false;
  let rotating = false;

  const heartbeat = setInterval(() => {
    const session = activeClientSessions.get(clientId);
    if (session) {
      session.lastSeen = Date.now();
    }
    if (!safeWrite(`: heartbeat ${Date.now()}\n\n`)) {
      cleanup();
    }
  }, 15000);

  const rotationTimer = setTimeout(() => {
    rotating = true;
    const session = activeClientSessions.get(clientId);
    if (session) {
      session.lastSeen = Date.now();
    }
    safeWrite(': rotate\n\n');
    cleanup();
    if (!res.writableEnded && !res.destroyed) {
      try {
        res.end();
      } catch {
        // ignore end error on closed socket
      }
    }
  }, SSE_MAX_DURATION_MS);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearInterval(heartbeat);
    clearTimeout(rotationTimer);
    sseClients.delete(sseClient);
    if (!rotating) {
      activeClientSessions.delete(clientId);
      broadcastRealtimeEvent('telemetry', buildTelemetrySnapshot());
    }
  };

  res.on('close', cleanup);
  req.on('aborted', cleanup);
});

// Real-time Centinela anomaly broadcast endpoint
app.post('/api/realtime/centinela-alert', (req, res) => {
  const body = req.body || {};
  const user = extractUserFromRequest(req);

  const severityRaw = String(body.severity || 'critical');
  const severity: 'critical' | 'warning' | 'info' | 'success' =
    severityRaw === 'warning' || severityRaw === 'info' || severityRaw === 'success' ? severityRaw : 'critical';

  const title = String(body.title || 'Anomalía Detectada por Centinela').trim().slice(0, 160);
  const description = String(body.description || 'Evento telemétrico registrado en tiempo real.').trim().slice(0, 600);
  const anomalyType = String(body.anomalyType || 'gravitational_impact').slice(0, 60);
  const id = String(body.id || `alert_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 128);

  const rawOri = body.telemetry || {};
  const telemetry = {
    alpha: Math.max(-360, Math.min(360, Number(rawOri.alpha) || 0)),
    beta: Math.max(-180, Math.min(180, Number(rawOri.beta) || 0)),
    gamma: Math.max(-180, Math.min(180, Number(rawOri.gamma) || 0))
  };

  const alertRecord = {
    id,
    timestamp: new Date().toLocaleTimeString('es-AR', { hour12: false }),
    isoTimestamp: new Date().toISOString(),
    severity,
    title,
    description,
    anomalyType,
    telemetry,
    gForce: Math.max(0, Math.min(20, Number(body.gForce) || 1)),
    fcmStatus: String(body.fcmStatus || 'logged_only').slice(0, 40),
    operatorName: user?.name || String(body.operatorName || 'Operador Centinela').slice(0, 80)
  };

  recentCentinelaAlerts.unshift(alertRecord);
  if (recentCentinelaAlerts.length > 30) {
    recentCentinelaAlerts.pop();
  }

  broadcastRealtimeEvent('centinela-alert', {
    alert: alertRecord,
    telemetry: buildTelemetrySnapshot()
  });

  res.status(201).json({
    success: true,
    alert: alertRecord,
    activeSubscribers: sseClients.size
  });
});

app.get('/api/realtime/centinela-alerts', (_req, res) => {
  res.json({ success: true, alerts: recentCentinelaAlerts });
});

app.get('/api/realtime/connected-users', (req, res) => {
  const clientId = (req.query.clientId as string) || req.ip || 'anon-client';
  const geo = detectClientRegion(req);

  activeClientSessions.set(clientId, {
    lastSeen: Date.now(),
    ip: req.ip || '',
    country: geo.country,
    countryCode: geo.countryCode,
    regionName: geo.regionName
  });

  res.json(buildTelemetrySnapshot(geo));
});

// Pet Ownership & Biometric Registration Endpoints
app.get('/api/animals/my-animals', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Inicia sesión para ver tus animales registrados.' });
  }
  const animals = getAnimalsByOwner(user.id);
  res.json({ success: true, animals });
});

app.post('/api/animals/register', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({
      success: false,
      error: 'Iniciá sesión para guardar la ficha de tu mascota.'
    });
  }

  try {
    const registered = registerPetOwnership(user, req.body);
    recordInteraction(user.id, 'biometrics_analysis');

    res.status(201).json({
      success: true,
      message: `¡${registered.name} se guardó en Mis Mascotas!`,
      animal: registered
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'No se pudo guardar la mascota.' });
  }
});

app.patch('/api/animals/:id', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'Iniciá sesión para editar esta mascota.' });
  }
  try {
    const updated = updateRegisteredAnimal(req.params.id, user.id, {
      name: req.body?.name,
      photoUrl: req.body?.photoUrl,
      age: req.body?.age,
      weight: req.body?.weight,
      vaccines: req.body?.vaccines,
      notes: req.body?.notes,
      microchipId: req.body?.microchipId
    });
    if (!updated) {
      return res.status(404).json({
        success: false,
        error: 'No encontramos esa mascota en tu cuenta.'
      });
    }
    res.json({ success: true, animal: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'No se pudo actualizar la ficha.' });
  }
});

app.delete('/api/animals/:id', (req, res) => {
  const user = extractUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ success: false, error: 'No autenticado' });
  }
  const deleted = deleteRegisteredAnimal(req.params.id, user.id);
  if (!deleted) {
    return res.status(404).json({
      success: false,
      error: 'No encontramos esa mascota en tu cuenta.'
    });
  }
  res.json({ success: true, message: 'Mascota eliminada de tu lista.' });
});

// Public verification endpoint by ownership hash or DNA hash
app.get('/api/animals/verify/:hash', (req, res) => {
  const found = verifyAnimalByHash(req.params.hash);
  if (!found) {
    return res.status(404).json({
      success: false,
      verified: false,
      error: 'No se encontró ningún animal registrado con ese Hash de Titularidad en la Red Nexus.'
    });
  }
  res.json({
    success: true,
    verified: true,
    animal: found,
    verificationStatement: `El animal "${found.name}" (${found.breed}) está oficialmente registrado y protegido bajo la titularidad de ${found.ownerName} (${found.ownerEmail}) mediante firma biométrica ApacheID.`
  });
});

// Public directory of registered animals (for cross-matching / visual verification)
app.get('/api/animals/all', (_req, res) => {
  const animals = readRegisteredAnimals().map((a) => ({
    id: a.id,
    name: a.name,
    breed: a.breed,
    isMixedBreed: a.isMixedBreed,
    customOwnershipHash: a.customOwnershipHash,
    visualDnaHash: a.visualDnaHash,
    photoUrl: a.photoUrl,
    registeredAt: a.registeredAt,
    ownerName: a.ownerName,
    ownerId: a.ownerId
  }));
  res.json({ success: true, animals });
});

app.post('/api/auth/preferences', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const user = getUserByToken(authHeader);
  if (!user) {
    return res.status(401).json({ success: false, error: 'No autenticado' });
  }
  try {
    const updated = updateUserPreferences(user.id, req.body.preferences || {});
    res.json({ success: true, user: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/track-interaction', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const user = getUserByToken(authHeader);
  const { type, itemId } = req.body;
  let updatedUser = null;
  if (user && type) {
    updatedUser = recordInteraction(user.id, type, itemId);
  }
  const recommendations = computeRecommendations(
    updatedUser?.preferences || user?.preferences,
    updatedUser?.interactions || user?.interactions,
    { limit: 4 }
  );
  res.json({ success: true, user: updatedUser, recommendations });
});

app.get('/api/recommendations', (req, res) => {
  const authHeader = req.headers.authorization || '';
  const user = getUserByToken(authHeader);
  const limit = parseInt(req.query.limit as string) || 4;
  const type = (req.query.type as any) || 'all';
  const recommendations = computeRecommendations(
    user?.preferences,
    user?.interactions,
    { limit, type }
  );
  res.json({ success: true, recommendations });
});

// Singleton Gemini client & short-lived biometric scan cache to eliminate repeated latency
let cachedAiClient: { apiKey: string; client: GoogleGenAI } | null = null;
function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedAiClient || cachedAiClient.apiKey !== apiKey) {
    cachedAiClient = {
      apiKey,
      client: new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          apiVersion: 'v1beta',
          headers: { 'User-Agent': 'aistudio-build' }
        }
      })
    };
  }
  return cachedAiClient.client;
}

const SCAN_CACHE_TTL_MS = 10 * 60 * 1000;
const SCAN_CACHE_MAX_ENTRIES = 64;
const biometricScanCache = new Map<string, { expiresAt: number; payload: any }>();

// Biometrics analysis endpoint using Gemini Vision
app.post('/api/analyze-biometrics', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', minConfidence = 0.75, turboMode = false } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'No se recibieron datos de imagen para analizar.' });
    }

    // Clamp minConfidence between 0.50 (flexible) and 0.95 (strict anti-false positive)
    const numericMinConfidence = Math.max(0.50, Math.min(0.95, Number(minConfidence) || 0.75));
    const isTurbo = Boolean(turboMode);

    const cleanBase64 = String(imageBase64).replace(/^data:image\/[^;]+;base64,/, '').trim();
    if (!cleanBase64) {
      return res.status(400).json({ error: 'La imagen capturada está vacía o tiene un formato no válido.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(503).json({
        error: 'El servicio de visión Gemini 4 no tiene una API Key configurada en Settings > Secrets.'
      });
    }

    // Fast-path cache lookup for identical frame + parameters
    const cacheKey = crypto
      .createHash('sha256')
      .update(`${cleanBase64}|${numericMinConfidence.toFixed(2)}|${isTurbo ? '1' : '0'}`)
      .digest('hex');
    const cachedEntry = biometricScanCache.get(cacheKey);
    if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
      const geo = detectClientRegion(req);
      recordBiometricScan(geo);
      return res.json({
        ...cachedEntry.payload,
        timestamp: new Date().toISOString()
      });
    }
    if (cachedEntry) {
      biometricScanCache.delete(cacheKey);
    }

    const ai = getGeminiClient(apiKey);

    const minConfidencePercent = Math.round(numericMinConfidence * 100);
    const systemPrompt = `Eres ApacheID, identificador amigable de razas de mascotas. Responde JSON breve y claro en español cotidiano.
${isTurbo ? 'MODO RÁPIDO: textos muy cortos (máx. 1 frase).' : 'Textos concisos y fáciles de entender.'}
Umbral mínimo de confianza: ${minConfidencePercent}%.
- Si NO es un animal vivo o certeza < ${minConfidencePercent}%: is_animal=false, detection_status breve, breed="No detectamos una mascota", unique_marks=[], facial_geometry={symmetry:"No aplicable",eye_distance:"No aplicable",snout_profile:"No aplicable"}, precision_score < ${numericMinConfidence}, visual_dna_hash="".
- Si SÍ es animal y certeza >= ${minConfidencePercent}%: is_animal=true, detection_status breve, breed (nombre común o "Cruza: ..."), 3 unique_marks cortas, facial_geometry (symmetry con %, eye_distance mm, snout_profile), precision_score (${numericMinConfidence}..0.99), visual_dna_hash (16 hex ej "0x8F4A2B9C7E1D3F05"), coat_pattern breve, rhinarium_analysis breve, is_mixed_breed, lineage_summary breve, lineage_breakdown (suma=100), landmarks 0..100 (face_box, left_eye, right_eye, nose_tip), y care_guide con temperament (ej. "Cariñoso y sociable"), energy_level ("Baja" | "Media" | "Alta" + 2 palabras), ideal_size (ej. "Mediano (12–22 kg)") y 3 care_tips prácticos y cortos para dueños.`;

    const schema = {
      type: 'object',
      properties: {
        is_animal: { type: 'boolean' },
        detection_status: { type: 'string' },
        breed: { type: 'string' },
        is_mixed_breed: { type: 'boolean' },
        lineage_summary: { type: 'string' },
        lineage_breakdown: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              breed: { type: 'string' },
              percentage: { type: 'number' },
              observable_traits: { type: 'string' }
            },
            required: ['breed', 'percentage']
          }
        },
        coat_pattern: { type: 'string' },
        rhinarium_analysis: { type: 'string' },
        unique_marks: { type: 'array', items: { type: 'string' } },
        facial_geometry: {
          type: 'object',
          properties: {
            symmetry: { type: 'string' },
            eye_distance: { type: 'string' },
            snout_profile: { type: 'string' }
          },
          required: ['symmetry', 'eye_distance', 'snout_profile']
        },
        landmarks: {
          type: 'object',
          properties: {
            face_box: {
              type: 'object',
              properties: {
                ymin: { type: 'number' },
                xmin: { type: 'number' },
                ymax: { type: 'number' },
                xmax: { type: 'number' }
              },
              required: ['ymin', 'xmin', 'ymax', 'xmax']
            },
            left_eye: {
              type: 'object',
              properties: { x: { type: 'number' }, y: { type: 'number' } },
              required: ['x', 'y']
            },
            right_eye: {
              type: 'object',
              properties: { x: { type: 'number' }, y: { type: 'number' } },
              required: ['x', 'y']
            },
            nose_tip: {
              type: 'object',
              properties: { x: { type: 'number' }, y: { type: 'number' } },
              required: ['x', 'y']
            },
            mouth_center: {
              type: 'object',
              properties: { x: { type: 'number' }, y: { type: 'number' } }
            },
            left_ear_tip: {
              type: 'object',
              properties: { x: { type: 'number' }, y: { type: 'number' } }
            },
            right_ear_tip: {
              type: 'object',
              properties: { x: { type: 'number' }, y: { type: 'number' } }
            }
          },
          required: ['face_box', 'left_eye', 'right_eye', 'nose_tip']
        },
        precision_score: { type: 'number' },
        visual_dna_hash: { type: 'string' },
        care_guide: {
          type: 'object',
          properties: {
            temperament: { type: 'string' },
            energy_level: { type: 'string' },
            ideal_size: { type: 'string' },
            care_tips: { type: 'array', items: { type: 'string' } }
          },
          required: ['temperament', 'energy_level', 'care_tips']
        }
      },
      required: ['is_animal', 'detection_status', 'breed', 'unique_marks', 'facial_geometry', 'precision_score']
    };

    // Estrategia de baja latencia y alta confiabilidad para Free Tier y Paid Tier:
    // - gemini-3.5-flash-lite ('minimal') responde en ~2-4s con cuota generosa.
    // - Se evita gemini-4-hydrogen en la ruta automática porque tiene límite de 20 req/día en Free Tier
    //   y suele agotar el timeout de 20s.
    // - Ante errores transitorios (no 429/auth), reintenta una vez gemini-3.5-flash-lite tras 500ms.
    // - Como respaldo final usa gemini-helium ('minimal'). Presupuesto total <40s (<60s proxy).
    type ThinkingLevelLiteral = 'minimal' | 'low' | 'medium';
    const candidateModels: Array<{
      model: string;
      thinkingLevel: ThinkingLevelLiteral;
      timeoutMs: number;
      delayBeforeMs?: number;
      skipIfRateLimited?: boolean;
    }> = [
      { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', timeoutMs: 12000 },
      { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal', timeoutMs: 13000, delayBeforeMs: 500, skipIfRateLimited: true },
      { model: 'gemini-helium', thinkingLevel: 'minimal', timeoutMs: 14000 }
    ];

    let lastError: any = null;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const invokeModelOnce = async (
      model: string,
      thinkingLevel: ThinkingLevelLiteral,
      timeoutMs: number
    ) => {
      const controller = new AbortController();
      let timedOut = false;
      const timeoutTimer = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs);

      try {
        return await ai.interactions.create(
          {
            model,
            input: [
              {
                type: 'image',
                mime_type: mimeType,
                data: cleanBase64
              },
              {
                type: 'text',
                text: 'Analiza la imagen biométrica y devuelve JSON estricto.'
              }
            ],
            system_instruction: systemPrompt,
            generation_config: {
              thinking_level: thinkingLevel
            },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema
            },
            store: false
          },
          {
            timeout: timeoutMs,
            signal: controller.signal,
            maxRetries: 0
          }
        );
      } catch (err: any) {
        if (timedOut || controller.signal.aborted || err?.name === 'AbortError' || err?.name === 'TimeoutError') {
          throw new Error(`Tiempo de inferencia agotado (${Math.round(timeoutMs / 1000)}s)`);
        }
        throw err;
      } finally {
        clearTimeout(timeoutTimer);
      }
    };

    const rateLimitedModels = new Set<string>();

    for (const candidate of candidateModels) {
      if (candidate.skipIfRateLimited && rateLimitedModels.has(candidate.model)) {
        continue;
      }
      if (candidate.delayBeforeMs) {
        await new Promise((resolve) => setTimeout(resolve, candidate.delayBeforeMs));
      }
      try {
        const interaction = await invokeModelOnce(
          candidate.model,
          candidate.thinkingLevel,
          candidate.timeoutMs
        );
        const text = (interaction?.output_text || '').trim();
        if (!text) {
          throw new Error(`El modelo ${candidate.model} devolvió una respuesta vacía.`);
        }

        let parsed: any;
        try {
          parsed = JSON.parse(text);
        } catch {
          const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
          parsed = JSON.parse(cleaned);
        }

        parsed.min_confidence_applied = numericMinConfidence;
        parsed.turbo_mode = isTurbo;

        // CRITICAL ANTI-FALSE POSITIVE FILTER:
        // If precision is below user's minimum confidence threshold, reject as low confidence/false positive
        if (parsed.is_animal && typeof parsed.precision_score === 'number' && parsed.precision_score < numericMinConfidence) {
          parsed.is_animal = false;
          parsed.detection_status = `Fotograma descartado por umbral de confianza (${minConfidencePercent}%): la certeza observada (${(parsed.precision_score * 100).toFixed(0)}%) no superó el filtro configurado para evitar falsos positivos. Enfoque el rostro del animal más cerca o con mejor iluminación.`;
          parsed.breed = 'Falso positivo / Confianza insuficiente';
          parsed.unique_marks = [];
          delete parsed.landmarks;
        }

        if (parsed.is_animal && !parsed.visual_dna_hash) {
          parsed.visual_dna_hash = '0x' + Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('').toUpperCase();
        }

        // Normalize coordinates uniformly: if any coordinate is > 100, treat entire landmark set as 0-1000 scale
        if (parsed.landmarks) {
          const lm = parsed.landmarks;
          const coordsToCheck: number[] = [];
          if (lm.face_box) {
            coordsToCheck.push(
              Number(lm.face_box.ymin),
              Number(lm.face_box.xmin),
              Number(lm.face_box.ymax),
              Number(lm.face_box.xmax)
            );
          }
          for (const key of ['left_eye', 'right_eye', 'nose_tip', 'mouth_center', 'left_ear_tip', 'right_ear_tip']) {
            if (lm[key]) {
              coordsToCheck.push(Number(lm[key].x), Number(lm[key].y));
            }
          }
          const isThousandScale = coordsToCheck.some((n) => !isNaN(n) && n > 100);
          const norm = (v: any) => {
            const num = Number(v);
            if (isNaN(num)) return 0;
            const scaled = isThousandScale ? num / 10 : num;
            return Math.max(0, Math.min(100, Math.round(scaled * 10) / 10));
          };

          if (lm.face_box) {
            const ymin = norm(lm.face_box.ymin);
            const xmin = norm(lm.face_box.xmin);
            const ymax = Math.max(ymin + 1, norm(lm.face_box.ymax));
            const xmax = Math.max(xmin + 1, norm(lm.face_box.xmax));
            parsed.landmarks.face_box = {
              ymin,
              xmin,
              ymax: Math.min(100, ymax),
              xmax: Math.min(100, xmax)
            };
          }
          if (lm.left_eye) {
            parsed.landmarks.left_eye = { x: norm(lm.left_eye.x), y: norm(lm.left_eye.y) };
          }
          if (lm.right_eye) {
            parsed.landmarks.right_eye = { x: norm(lm.right_eye.x), y: norm(lm.right_eye.y) };
          }
          if (lm.nose_tip) {
            parsed.landmarks.nose_tip = { x: norm(lm.nose_tip.x), y: norm(lm.nose_tip.y) };
          }
          if (lm.mouth_center) {
            parsed.landmarks.mouth_center = { x: norm(lm.mouth_center.x), y: norm(lm.mouth_center.y) };
          }
          if (lm.left_ear_tip) {
            parsed.landmarks.left_ear_tip = { x: norm(lm.left_ear_tip.x), y: norm(lm.left_ear_tip.y) };
          }
          if (lm.right_ear_tip) {
            parsed.landmarks.right_ear_tip = { x: norm(lm.right_ear_tip.x), y: norm(lm.right_ear_tip.y) };
          }
        }

        // Normalize lineage breakdown percentages
        if (parsed.is_animal) {
          if (!Array.isArray(parsed.lineage_breakdown) || parsed.lineage_breakdown.length === 0) {
            if (parsed.is_mixed_breed) {
              parsed.lineage_breakdown = [
                { breed: parsed.breed || 'Mestizo Dominante', percentage: 65, observable_traits: 'Rasgos fenotípicos craneales y de manto' },
                { breed: 'Cruza secundaria / Indeterminada', percentage: 35, observable_traits: 'Estructura ósea y proporciones zootécnicas' }
              ];
            } else {
              parsed.lineage_breakdown = [
                { breed: parsed.breed || 'Raza Pura Identificada', percentage: 100, observable_traits: 'Conformación fenotípica estándar de la raza' }
              ];
            }
          } else {
            let total = 0;
            parsed.lineage_breakdown = parsed.lineage_breakdown.map((item: any) => {
              const pct = Math.max(1, Math.min(100, Math.round(Number(item.percentage) || 0)));
              total += pct;
              return {
                breed: String(item.breed || 'Raza no especificada'),
                percentage: pct,
                observable_traits: item.observable_traits ? String(item.observable_traits) : undefined
              };
            });

            if (total > 0 && total !== 100 && parsed.lineage_breakdown.length > 0) {
              const diff = 100 - total;
              parsed.lineage_breakdown[0].percentage = Math.max(1, parsed.lineage_breakdown[0].percentage + diff);
            }
          }
        }

        // Increment strictly monotonic processed animal counter with real geo-tracking
        const geo = detectClientRegion(req);
        recordBiometricScan(geo);

        parsed.timestamp = new Date().toISOString();
        parsed.engine = isTurbo
          ? `Nexus Turbo (${candidate.model})`
          : `Nexus Vision (${candidate.model})`;

        if (biometricScanCache.size >= SCAN_CACHE_MAX_ENTRIES) {
          const oldestKey = biometricScanCache.keys().next().value;
          if (oldestKey) biometricScanCache.delete(oldestKey);
        }
        biometricScanCache.set(cacheKey, {
          expiresAt: Date.now() + SCAN_CACHE_TTL_MS,
          payload: parsed
        });

        return res.json(parsed);
      } catch (err: any) {
        const errStatus = Number(err?.status ?? err?.statusCode ?? 0);
        const errBody = typeof err?.body === 'string' ? err.body : '';
        const errMsg = err?.message || String(err);
        const combined = `${errStatus} ${err?.name || ''} ${errMsg} ${errBody}`;
        const isAuthError =
          errStatus === 401 ||
          errStatus === 403 ||
          combined.includes('UNAUTHENTICATED') ||
          combined.includes('AuthenticationError') ||
          combined.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
          combined.includes('API_KEY_INVALID') ||
          combined.includes('PERMISSION_DENIED');

        const isRateLimit = errStatus === 429 || combined.includes('RESOURCE_EXHAUSTED');
        if (isRateLimit) {
          rateLimitedModels.add(candidate.model);
        }

        console.warn(`[ApacheID Nexus] Error con ${candidate.model} (${errStatus || 'sin código'}):`, isAuthError ? 'Error de autenticación con GEMINI_API_KEY' : errMsg);
        lastError = err;
        if (isAuthError) {
          break;
        }
      }
    }

    const lastStatus = Number(lastError?.status ?? lastError?.statusCode ?? 0);
    const lastBody = typeof lastError?.body === 'string' ? lastError.body : '';
    const errMsg = lastError?.message || String(lastError || 'Error desconocido');
    const combinedErr = `${lastStatus} ${lastError?.name || ''} ${errMsg} ${lastBody}`;

    if (
      lastStatus === 401 ||
      combinedErr.includes('UNAUTHENTICATED') ||
      combinedErr.includes('AuthenticationError') ||
      combinedErr.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
      combinedErr.includes('API_KEY_INVALID')
    ) {
      return res.status(401).json({
        error: 'La clave GEMINI_API_KEY configurada no es válida o no es compatible. Verifica o selecciona una clave válida de Gemini en Settings > Secrets.'
      });
    }
    if (lastStatus === 403 || combinedErr.includes('PERMISSION_DENIED')) {
      return res.status(403).json({
        error: 'Permiso denegado en el servicio de IA. Verifica tu clave GEMINI_API_KEY y sus permisos en Settings > Secrets.'
      });
    }
    if (lastStatus === 503 || combinedErr.includes('UNAVAILABLE') || combinedErr.toLowerCase().includes('high demand')) {
      return res.status(503).json({
        error: 'El servicio de IA tiene alta demanda temporal en este momento. Intenta escanear nuevamente en unos segundos.'
      });
    }
    if (lastStatus === 429 || combinedErr.includes('RESOURCE_EXHAUSTED')) {
      return res.status(429).json({
        error: 'Se alcanzó el límite temporal de consultas gratuitas. Intenta nuevamente en unos segundos o configura un plan con más cuota en Settings > Secrets.'
      });
    }
    if (lastStatus === 400) {
      return res.status(400).json({
        error: 'Solicitud inválida enviada al servicio de IA. Verifica la imagen e intenta nuevamente.'
      });
    }
    if (lastStatus === 404 || combinedErr.includes('NOT_FOUND')) {
      return res.status(502).json({
        error: 'El modelo de análisis no estuvo disponible en este punto de acceso. Intenta nuevamente.'
      });
    }
    if (errMsg.includes('agotado')) {
      return res.status(504).json({
        error: 'Tiempo de espera agotado al analizar la imagen. Usa el modo Rápido o acerca más el rostro del animal.'
      });
    }

    return res.status(502).json({
      error: `No se pudo completar el escaneo biométrico: ${errMsg}`
    });
  } catch (error: any) {
    console.error('Server error in /api/analyze-biometrics:', error);
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.status(500).json({ error: 'Error procesando biometría en el motor Nexus: ' + (error.message || 'Error interno') });
    }
  }
});

// Ensure 404 for unhandled API routes returns JSON, not HTML
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `Ruta API no encontrada: ${req.method} ${req.path}` });
});

// Explicit API error handler middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api/')) {
    console.error('API Error:', err);
    if (!res.headersSent) {
      return res.status(err.status || 500).json({
        error: err.message || 'Error en el procesamiento de la solicitud API'
      });
    }
    return;
  }
  next(err);
});

async function start() {
  const isProduction =
    process.env.NODE_ENV === 'production' ||
    (process.env.PORT !== undefined && process.env.PORT !== '3000');

  app.use((req, res, next) => {
    if (
      req.path === '/' ||
      req.path.endsWith('.html') ||
      req.path === '/sw.js' ||
      req.path === '/firebase-messaging-sw.js' ||
      req.path === '/manifest.json' ||
      req.path === '/manifest.webmanifest'
    ) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    next();
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true' ? undefined : false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html') || filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
          }
        }
      })
    );
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`ApacheID Core Server running on http://0.0.0.0:${PORT} (mode: ${isProduction ? 'production' : 'development'})`);
  });

  // Prevent intermittent 502 Bad Gateway errors behind Cloud Run / reverse proxies:
  // keepAliveTimeout must exceed the proxy idle timeout (typically 60s).
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;
  server.requestTimeout = 60000;
}

process.on('unhandledRejection', (reason) => {
  console.error('[ApacheID Core] Unhandled rejection prevented crash:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('[ApacheID Core] Uncaught exception:', err);
});

start();
