import {
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
  onMessage,
  Messaging,
  MessagePayload
} from 'firebase/messaging';
import { app } from '../firebase';
import { OrientationData } from '../types';
import { realtimeStore } from '../hooks/useRealtimeStream';
import { apiUrl } from '../config/api';

export type FcmDeliveryStatus =
  | 'sent_sw'
  | 'foreground_delivered'
  | 'token_missing'
  | 'permission_denied'
  | 'logged_only';

export type CentinelaAnomalyType =
  | 'gravitational_impact'
  | 'tilt_threshold'
  | 'manual_simulation'
  | 'emergency_dispatch'
  | 'system_notice';

export interface CentinelaAlertRecord {
  id: string;
  ownerUid: string;
  severity: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  anomalyType: CentinelaAnomalyType;
  alpha: number;
  beta: number;
  gamma: number;
  gForce: number;
  acknowledged: boolean;
  fcmStatus: FcmDeliveryStatus;
  createdAtMs: number;
  createdAtLabel: string;
}

export interface FcmStatusSnapshot {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  token: string | null;
  hasVapidKey: boolean;
  swActive: boolean;
  lastError: string | null;
}

const FCM_SW_URL = '/firebase-messaging-sw.js';
const FCM_SW_SCOPE = '/firebase-cloud-messaging-push-scope/';
const LOCAL_FCM_TOKEN_KEY = 'apacheid_fcm_token';

let cachedMessaging: Messaging | null = null;
let cachedSwRegistration: ServiceWorkerRegistration | null = null;

function sanitizeAlertId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `alert_${Date.now()}`;
}

export async function registerFcmServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    if (cachedSwRegistration) return cachedSwRegistration;
    const reg = await navigator.serviceWorker.register(FCM_SW_URL, {
      scope: FCM_SW_SCOPE
    });
    cachedSwRegistration = reg;
    return reg;
  } catch (err) {
    console.warn('No se pudo registrar firebase-messaging-sw.js:', err);
    return null;
  }
}

async function getMessagingInstance(): Promise<Messaging | null> {
  if (cachedMessaging) return cachedMessaging;
  try {
    const supported = await isMessagingSupported();
    if (!supported) return null;
    cachedMessaging = getMessaging(app);
    return cachedMessaging;
  } catch {
    return null;
  }
}

export async function getFcmCapabilities(): Promise<FcmStatusSnapshot> {
  const hasNotification = typeof window !== 'undefined' && 'Notification' in window;
  const permission: NotificationPermission | 'unsupported' = hasNotification
    ? Notification.permission
    : 'unsupported';
  const vapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim();
  let supported = false;
  try {
    supported = await isMessagingSupported();
  } catch {
    supported = false;
  }

  let storedToken: string | null = null;
  try {
    storedToken = localStorage.getItem(LOCAL_FCM_TOKEN_KEY);
  } catch {
    storedToken = null;
  }

  const reg = await registerFcmServiceWorker();

  return {
    supported,
    permission,
    token: storedToken,
    hasVapidKey: vapidKey.length > 0,
    swActive: !!reg,
    lastError: null
  };
}

export async function enableFcmAlerts(): Promise<FcmStatusSnapshot> {
  const vapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim();
  const hasNotification = typeof window !== 'undefined' && 'Notification' in window;

  if (!hasNotification) {
    return {
      supported: false,
      permission: 'unsupported',
      token: null,
      hasVapidKey: vapidKey.length > 0,
      swActive: false,
      lastError: 'Este navegador no soporta notificaciones Web Push.'
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  const swReg = await registerFcmServiceWorker();
  const supported = await isMessagingSupported().catch(() => false);

  if (permission !== 'granted') {
    return {
      supported,
      permission,
      token: null,
      hasVapidKey: vapidKey.length > 0,
      swActive: !!swReg,
      lastError: 'Permiso de notificaciones denegado en el navegador.'
    };
  }

  let token: string | null = null;
  let lastError: string | null = null;

  if (supported && swReg) {
    const messaging = await getMessagingInstance();
    if (messaging) {
      try {
        token = await getToken(messaging, {
          vapidKey: vapidKey || undefined,
          serviceWorkerRegistration: swReg
        });
        if (token) {
          try {
            localStorage.setItem(LOCAL_FCM_TOKEN_KEY, token);
          } catch {
            // Ignore storage restriction
          }
        }
      } catch (err: any) {
        const msg = err?.message || String(err);
        if (!vapidKey) {
          lastError =
            'Notificaciones del sistema activadas. Para recibir push remoto FCM con la pestaña cerrada, configura VITE_FIREBASE_VAPID_KEY.';
        } else {
          lastError = `Token FCM pendiente: ${msg}`;
        }
      }
    }
  }

  return {
    supported,
    permission,
    token,
    hasVapidKey: vapidKey.length > 0,
    swActive: !!swReg,
    lastError
  };
}

export async function subscribeToForegroundFcm(
  onForegroundAlert: (payload: MessagePayload) => void
): Promise<() => void> {
  const messaging = await getMessagingInstance();
  let unsubMessaging = () => {};

  if (messaging) {
    unsubMessaging = onMessage(messaging, (payload) => {
      onForegroundAlert(payload);
    });
  }

  const swMessageHandler = (event: MessageEvent) => {
    if (event.data?.type === 'CENTINELA_FCM_PUSH_RECEIVED' && event.data?.payload) {
      onForegroundAlert(event.data.payload);
    }
  };

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', swMessageHandler);
  }

  return () => {
    unsubMessaging();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.removeEventListener('message', swMessageHandler);
    }
  };
}

async function showCriticalSwNotification(payload: {
  alertId: string;
  title: string;
  body: string;
  severity: string;
}): Promise<FcmDeliveryStatus> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'logged_only';
  }
  if (Notification.permission === 'denied') {
    return 'permission_denied';
  }
  if (Notification.permission !== 'granted') {
    return 'token_missing';
  }

  try {
    const reg = await registerFcmServiceWorker();
    if (reg) {
      if (reg.active) {
        reg.active.postMessage({
          type: 'CENTINELA_CRITICAL_ALERT',
          payload: {
            title: payload.title,
            body: payload.body,
            data: {
              alertId: payload.alertId,
              severity: payload.severity
            }
          }
        });
        return 'sent_sw';
      }
      await reg.showNotification(payload.title, {
        body: payload.body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: `centinela-alert-${payload.alertId}`,
        requireInteraction: true,
        data: { url: '/?tab=2bits', alertId: payload.alertId, severity: payload.severity }
      });
      return 'sent_sw';
    }

    // Direct Web Notification fallback
    new Notification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      tag: `centinela-alert-${payload.alertId}`
    });
    return 'foreground_delivered';
  } catch {
    return 'foreground_delivered';
  }
}

export async function dispatchAndLogCentinelaAlert(params: {
  severity: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  anomalyType: CentinelaAnomalyType;
  orientation: OrientationData;
  gForce?: number;
  operatorName?: string;
  authToken?: string | null;
}): Promise<{ alertId: string; persistedInFirestore: boolean; fcmStatus: FcmDeliveryStatus }> {
  const alertId = sanitizeAlertId(`alert_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const alpha = Number(Math.max(-360, Math.min(360, params.orientation.alpha || 0)).toFixed(2));
  const beta = Number(Math.max(-180, Math.min(180, params.orientation.beta || 0)).toFixed(2));
  const gamma = Number(Math.max(-180, Math.min(180, params.orientation.gamma || 0)).toFixed(2));
  const gForce = Number(
    Math.max(
      0,
      Math.min(20, params.gForce ?? 1 + Math.sqrt(beta ** 2 + gamma ** 2) / 55 + (params.severity === 'critical' ? 1.8 : 0))
    ).toFixed(2)
  );

  // 1. Trigger OS/ServiceWorker Notification for critical & warning anomalies
  let fcmStatus: FcmDeliveryStatus = 'logged_only';
  if (params.severity === 'critical' || params.severity === 'warning') {
    fcmStatus = await showCriticalSwNotification({
      alertId,
      title: `🚨 ${params.title}`,
      body: params.description,
      severity: params.severity
    });
  }

  // 2. Broadcast in real time across tabs + SSE server stream
  const nowLabel = new Date().toLocaleTimeString('es-AR', { hour12: false });
  realtimeStore.broadcastAcrossTabs({
    id: alertId,
    timestamp: nowLabel,
    isoTimestamp: new Date().toISOString(),
    severity: params.severity,
    title: params.title,
    description: params.description,
    anomalyType: params.anomalyType,
    telemetry: { alpha, beta, gamma },
    gForce,
    fcmStatus,
    operatorName: params.operatorName,
    source: 'broadcast'
  });

  // Notify server SSE endpoint so all connected operators see the anomaly instantaneously
  fetch(apiUrl('/api/realtime/centinela-alert'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(params.authToken ? { Authorization: `Bearer ${params.authToken}` } : {})
    },
    body: JSON.stringify({
      id: alertId,
      severity: params.severity,
      title: params.title,
      description: params.description,
      anomalyType: params.anomalyType,
      telemetry: { alpha, beta, gamma },
      gForce,
      fcmStatus,
      operatorName: params.operatorName
    })
  }).catch(() => {
    // Non-blocking if offline
  });

  // Integración con Firestore deshabilitada; solo despacho local, SSE y FCM
  return { alertId, persistedInFirestore: false, fcmStatus };
}
