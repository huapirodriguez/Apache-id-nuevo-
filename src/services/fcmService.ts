import {
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
  onMessage,
  Messaging,
  MessagePayload
} from 'firebase/messaging';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Timestamp
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import { app, auth, db, handleFirestoreError, OperationType } from '../firebase';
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

async function createTokenDocId(token: string): Promise<string> {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    const hex = Array.from(new Uint8Array(buf))
      .slice(0, 16)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `fcm_${hex}`;
  } catch {
    return `fcm_${token.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32)}`;
  }
}

export async function ensureOperatorPublicDoc(fbUser: FirebaseUser): Promise<void> {
  if (!fbUser?.uid || !fbUser.emailVerified) return;
  const uid = fbUser.uid.slice(0, 128);
  const publicRef = doc(db, 'users', uid);
  const publicPath = `users/${uid}`;

  try {
    const snap = await getDoc(publicRef);
    if (!snap.exists()) {
      const displayName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Operador').trim().slice(0, 120);
      const payload: Record<string, unknown> = {
        uid,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (fbUser.photoURL) {
        payload.photoURL = fbUser.photoURL.slice(0, 512);
      }
      await setDoc(publicRef, payload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, publicPath);
  }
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

export async function persistFcmTokenToFirestore(
  fbUser: FirebaseUser,
  fcmToken: string,
  permissionStatus: 'granted' | 'default' | 'denied'
): Promise<void> {
  if (!fbUser?.uid || !fbUser.emailVerified) return;
  if (!fcmToken || fcmToken.length < 20) return;

  await ensureOperatorPublicDoc(fbUser);

  const uid = fbUser.uid.slice(0, 128);
  const tokenId = await createTokenDocId(fcmToken);
  const tokenPath = `users/${uid}/fcmTokens/${tokenId}`;
  const tokenRef = doc(db, 'users', uid, 'fcmTokens', tokenId);

  const deviceLabel = (
    typeof navigator !== 'undefined'
      ? `${navigator.platform || 'Web'} · ${navigator.userAgent.includes('Mobile') ? 'Móvil' : 'Escritorio'}`
      : 'Navegador Web'
  ).slice(0, 120);

  const platform = (typeof navigator !== 'undefined' ? navigator.platform || 'web' : 'web').slice(0, 60);

  try {
    const existingSnap = await getDoc(tokenRef);
    if (!existingSnap.exists()) {
      await setDoc(tokenRef, {
        uid,
        token: fcmToken.slice(0, 512),
        deviceLabel,
        permissionStatus,
        platform,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(tokenRef, {
        token: fcmToken.slice(0, 512),
        deviceLabel,
        permissionStatus,
        platform,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, tokenPath);
  }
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
          if (auth.currentUser && auth.currentUser.emailVerified) {
            await persistFcmTokenToFirestore(auth.currentUser, token, 'granted');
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

  // 3. Persist directly in Firebase Firestore when user is verified via Firebase Auth
  let persistedInFirestore = false;
  const fbUser = auth.currentUser;
  if (fbUser && fbUser.emailVerified) {
    await ensureOperatorPublicDoc(fbUser);

    const alertPath = `centinela_alerts/${alertId}`;
    const alertRef = doc(db, 'centinela_alerts', alertId);
    try {
      await setDoc(alertRef, {
        id: alertId,
        ownerUid: fbUser.uid.slice(0, 128),
        severity: params.severity,
        title: params.title.trim().slice(0, 160),
        description: params.description.trim().slice(0, 600),
        anomalyType: params.anomalyType,
        alpha,
        beta,
        gamma,
        gForce,
        acknowledged: false,
        fcmStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      persistedInFirestore = true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, alertPath);
    }
  }

  return { alertId, persistedInFirestore, fcmStatus };
}

export function subscribeToFirestoreCentinelaAlerts(
  uid: string,
  onAlerts: (alerts: CentinelaAlertRecord[]) => void
): () => void {
  const path = 'centinela_alerts';
  const q = query(collection(db, path), where('ownerUid', '==', uid), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: CentinelaAlertRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt as Timestamp | undefined;
        const createdAtMs = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
        return {
          id: String(data.id || d.id),
          ownerUid: String(data.ownerUid || uid),
          severity: data.severity || 'info',
          title: String(data.title || 'Evento Centinela'),
          description: String(data.description || ''),
          anomalyType: data.anomalyType || 'system_notice',
          alpha: Number(data.alpha ?? 0),
          beta: Number(data.beta ?? 0),
          gamma: Number(data.gamma ?? 0),
          gForce: Number(data.gForce ?? 1),
          acknowledged: Boolean(data.acknowledged),
          fcmStatus: (data.fcmStatus as FcmDeliveryStatus) || 'logged_only',
          createdAtMs,
          createdAtLabel: new Date(createdAtMs).toLocaleTimeString('es-AR', { hour12: false })
        };
      });

      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onAlerts(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function acknowledgeFirestoreAlert(alertId: string): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !fbUser.emailVerified) return;

  const cleanId = sanitizeAlertId(alertId);
  const path = `centinela_alerts/${cleanId}`;
  try {
    await updateDoc(doc(db, 'centinela_alerts', cleanId), {
      acknowledged: true,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
