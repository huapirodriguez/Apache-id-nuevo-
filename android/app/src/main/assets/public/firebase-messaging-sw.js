/* eslint-disable no-restricted-globals */
// Dedicated Service Worker for Firebase Cloud Messaging (FCM) & Agente Centinela Critical Alerts
// Registered under /firebase-cloud-messaging-push-scope/ so it coexists cleanly with VitePWA's root SW.

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function buildNotificationOptions(payloadData) {
  const title =
    (payloadData && (payloadData.title || (payloadData.notification && payloadData.notification.title))) ||
    'ALERTA CRÍTICA · Agente Centinela';
  const body =
    (payloadData && (payloadData.body || (payloadData.notification && payloadData.notification.body))) ||
    'Se detectó una anomalía inercial crítica en la telemetría de Centinela 2Bits.';
  const alertId =
    (payloadData && payloadData.data && payloadData.data.alertId) ||
    (payloadData && payloadData.alertId) ||
    '';

  return {
    title,
    options: {
      body,
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: alertId ? `centinela-alert-${alertId}` : 'centinela-critical-alert',
      renotify: true,
      requireInteraction: true,
      vibrate: [250, 100, 250, 100, 400],
      data: {
        url: '/?tab=2bits',
        alertId,
        severity: (payloadData && payloadData.data && payloadData.data.severity) || 'critical',
        timestamp: new Date().toISOString()
      },
      actions: [
        {
          action: 'open-centinela',
          title: 'Ver Telemetría'
        }
      ]
    }
  };
}

// Standard Web Push / FCM Background Push Handler
self.addEventListener('push', (event) => {
  let parsed = {};
  if (event.data) {
    try {
      parsed = event.data.json();
    } catch {
      parsed = { body: event.data.text() };
    }
  }

  const { title, options } = buildNotificationOptions(parsed);
  event.waitUntil(
    self.registration.showNotification(title, options).then(async () => {
      // Notify any open client windows immediately so UI updates in real time
      const allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of allClients) {
        client.postMessage({
          type: 'CENTINELA_FCM_PUSH_RECEIVED',
          payload: parsed
        });
      }
    })
  );
});

// Direct foreground/SSE bridge to show OS notifications from the Service Worker
self.addEventListener('message', (event) => {
  if (!event.data || event.data.type !== 'CENTINELA_CRITICAL_ALERT') return;
  const { title, options } = buildNotificationOptions(event.data.payload || {});
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/?tab=2bits';
  const alertId = (event.notification.data && event.notification.data.alertId) || '';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'NAVIGATE_CENTINELA', alertId });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
