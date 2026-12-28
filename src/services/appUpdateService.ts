import { apiUrl } from '../config/api';

export interface AppUpdateState {
  available: boolean;
  latestVersion: string | null;
  title: string;
  message: string;
  isUpdating: boolean;
}

type Listener = (state: AppUpdateState) => void;

const DEFAULT_TITLE = 'Nueva versión disponible';
const DEFAULT_MESSAGE = 'Actualizá ApacheID para usar el escáner más rápido y la interfaz más simple.';

const listeners = new Set<Listener>();
let swUpdateFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
let state: AppUpdateState = {
  available: false,
  latestVersion: null,
  title: DEFAULT_TITLE,
  message: DEFAULT_MESSAGE,
  isUpdating: false
};

export function getCurrentAppVersion(): string {
  return typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.1.0';
}

function parseSemver(version: string): [number, number, number] {
  const parts = version
    .trim()
    .replace(/^v/i, '')
    .split('.')
    .map((p) => {
      const n = parseInt(p, 10);
      return Number.isFinite(n) && n >= 0 ? n : 0;
    });
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

export function isNewerVersion(remoteVersion: string, currentVersion: string): boolean {
  const [rMaj, rMin, rPat] = parseSemver(remoteVersion);
  const [cMaj, cMin, cPat] = parseSemver(currentVersion);
  if (rMaj !== cMaj) return rMaj > cMaj;
  if (rMin !== cMin) return rMin > cMin;
  return rPat > cPat;
}

function emit() {
  const snapshot = { ...state };
  listeners.forEach((listener) => listener(snapshot));
}

export function subscribeToAppUpdate(listener: Listener): () => void {
  listeners.add(listener);
  listener({ ...state });
  return () => {
    listeners.delete(listener);
  };
}

export function notifySwUpdateAvailable(updateFn: (reloadPage?: boolean) => Promise<void>) {
  swUpdateFn = updateFn;
  state = {
    ...state,
    available: true,
    isUpdating: false
  };
  emit();
}

export async function checkServerAppVersion(): Promise<void> {
  if (typeof window === 'undefined' || !navigator.onLine) return;
  try {
    const res = await fetch(`${apiUrl('/api/version')}?_t=${Date.now()}`, {
      cache: 'no-store'
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      version?: string;
      title?: string;
      message?: string;
    };
    const remoteVersion = typeof data.version === 'string' ? data.version.trim() : '';
    if (!remoteVersion) return;

    if (isNewerVersion(remoteVersion, getCurrentAppVersion())) {
      state = {
        ...state,
        available: true,
        latestVersion: remoteVersion,
        title: data.title || DEFAULT_TITLE,
        message: data.message || DEFAULT_MESSAGE
      };
      emit();
    }
  } catch {
    // Ignore transient network errors during background version checks
  }
}

export async function applyAppUpdate(): Promise<void> {
  if (state.isUpdating) return;
  state = { ...state, isUpdating: true };
  emit();

  try {
    // Ask waiting Service Worker to take over and reload if available
    if (swUpdateFn) {
      await swUpdateFn(true);
      // Safety fallback if the SW didn't trigger reload within 1.5s
      window.setTimeout(() => {
        window.location.reload();
      }, 1500);
      return;
    }

    // Otherwise clear old browser caches & update any registered Service Worker
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }

    if ('serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((reg) => reg.update().catch(() => {})));
    }
  } catch {
    // Still reload below
  }

  window.location.reload();
}
