import { useEffect, useState } from 'react';
import { CentinelaEvent, OrientationData } from '../types';
import { apiUrl } from '../config/api';

export interface RealtimeRegion {
  name: string;
  count: number;
  scansCount?: number;
  isPrimary?: boolean;
}

export interface RealtimeTelemetryState {
  connectedUsers: number;
  totalProcessedAnimals: number;
  activeProcessingNow: number;
  peakToday: number;
  regions: RealtimeRegion[];
  topScanningCountry: {
    name: string;
    code: string;
    totalScans: number;
    percentage: number;
    region: string;
  };
  timestamp: string;
}

export interface RealtimeAlertBroadcast {
  id: string;
  timestamp: string;
  isoTimestamp: string;
  severity: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  anomalyType?: string;
  telemetry?: OrientationData;
  gForce?: number;
  fcmStatus?: string;
  operatorName?: string;
  source?: 'sse' | 'broadcast' | 'firestore' | 'fcm';
}

const DEFAULT_TELEMETRY: RealtimeTelemetryState = {
  connectedUsers: 0,
  totalProcessedAnimals: 0,
  activeProcessingNow: 0,
  peakToday: 0,
  regions: [
    { name: 'Nodo Cono Sur (AR/CL/UY)', count: 0, scansCount: 0, isPrimary: true },
    { name: 'Nodo Andino (CO/PE)', count: 0, scansCount: 0 },
    { name: 'Nodo Internacional (MX/ES/US)', count: 0, scansCount: 0 }
  ],
  topScanningCountry: {
    name: 'Sin datos',
    code: '--',
    totalScans: 0,
    percentage: 0,
    region: 'Nodo Cono Sur'
  },
  timestamp: new Date().toISOString()
};

const CLIENT_ID_KEY = 'apacheid_realtime_client_id';
const CHANNEL_NAME = 'apacheid_realtime_sync';

function getClientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const created = `cli_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(CLIENT_ID_KEY, created);
    return created;
  } catch {
    return `cli_${Math.random().toString(36).slice(2, 10)}`;
  }
}

type Subscriber = () => void;

class RealtimeStore {
  private telemetry: RealtimeTelemetryState = DEFAULT_TELEMETRY;
  private liveAlerts: RealtimeAlertBroadcast[] = [];
  private connectionState: 'connecting' | 'live' | 'reconnecting' = 'connecting';
  private subscribers = new Set<Subscriber>();
  private eventSource: EventSource | null = null;
  private broadcastChannel: BroadcastChannel | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private retryCount = 0;
  private initialized = false;

  subscribe(listener: Subscriber): () => void {
    this.subscribers.add(listener);
    if (!this.initialized && typeof window !== 'undefined') {
      this.init();
    }
    return () => {
      this.subscribers.delete(listener);
    };
  }

  private notify() {
    for (const cb of this.subscribers) {
      cb();
    }
  }

  getSnapshot() {
    return {
      telemetry: this.telemetry,
      liveAlerts: this.liveAlerts,
      connectionState: this.connectionState
    };
  }

  private init() {
    this.initialized = true;
    this.initBroadcastChannel();
    this.connectSSE();

    // Reconnect immediately if network comes back or tab regains focus,
    // and pause idle SSE connections when tab is hidden to avoid proxy timeouts.
    window.addEventListener('online', () => {
      this.retryCount = 0;
      if (
        document.visibilityState === 'visible' &&
        (!this.eventSource || this.eventSource.readyState === EventSource.CLOSED)
      ) {
        this.connectSSE();
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.retryCount = 0;
        if (!this.eventSource || this.eventSource.readyState === EventSource.CLOSED) {
          this.connectSSE();
        }
      } else {
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
        if (this.eventSource) {
          this.eventSource.close();
          this.eventSource = null;
        }
      }
    });
  }

  private initBroadcastChannel() {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
      this.broadcastChannel.onmessage = (event) => {
        const msg = event.data;
        if (!msg || typeof msg !== 'object') return;
        if (msg.type === 'CENTINELA_ALERT' && msg.alert) {
          this.pushAlert(msg.alert);
        } else if (msg.type === 'TELEMETRY_UPDATE' && msg.telemetry) {
          this.updateTelemetry(msg.telemetry);
        }
      };
    } catch {
      // Ignore BroadcastChannel restriction
    }
  }

  private connectSSE() {
    if (typeof EventSource === 'undefined') return;

    if (this.eventSource) {
      this.eventSource.close();
      this.eventSource = null;
    }

    const clientId = getClientId();
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const url = apiUrl(`/api/realtime/stream?clientId=${encodeURIComponent(clientId)}&tz=${encodeURIComponent(tz)}`);

    try {
      const es = new EventSource(url);
      this.eventSource = es;

      es.onopen = () => {
        this.retryCount = 0;
        this.connectionState = 'live';
        this.notify();
      };

      es.addEventListener('telemetry', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          this.updateTelemetry(data);
        } catch {
          // Ignore malformed frame
        }
      });

      es.addEventListener('scan-completed', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          this.updateTelemetry(data);
          window.dispatchEvent(new CustomEvent('biometric-scan-completed'));
        } catch {
          // Ignore malformed frame
        }
      });

      es.addEventListener('centinela-alert', (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data);
          if (data.alert) {
            this.pushAlert({ ...data.alert, source: 'sse' });
          }
          if (data.telemetry) {
            this.updateTelemetry(data.telemetry);
          }
        } catch {
          // Ignore malformed frame
        }
      });

      es.onerror = () => {
        es.close();
        this.eventSource = null;
        if (document.visibilityState === 'hidden') {
          this.connectionState = 'reconnecting';
          this.notify();
          return;
        }
        this.connectionState = 'reconnecting';
        this.notify();
        if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
        const delayMs = Math.min(10000, Math.round(1500 * Math.pow(1.5, this.retryCount)));
        this.retryCount += 1;
        this.reconnectTimer = setTimeout(() => {
          this.connectSSE();
        }, delayMs);
      };
    } catch {
      this.connectionState = 'reconnecting';
      this.notify();
    }
  }

  updateTelemetry(partial: Partial<RealtimeTelemetryState>) {
    this.telemetry = {
      ...this.telemetry,
      ...partial,
      regions: Array.isArray(partial.regions) ? partial.regions : this.telemetry.regions,
      topScanningCountry: partial.topScanningCountry || this.telemetry.topScanningCountry
    };
    this.connectionState = 'live';
    this.notify();
  }

  pushAlert(alert: RealtimeAlertBroadcast) {
    const exists = this.liveAlerts.some((a) => a.id === alert.id);
    if (exists) {
      this.liveAlerts = this.liveAlerts.map((a) => (a.id === alert.id ? { ...a, ...alert } : a));
    } else {
      this.liveAlerts = [alert, ...this.liveAlerts].slice(0, 50);
    }
    this.notify();
  }

  broadcastAcrossTabs(alert: RealtimeAlertBroadcast) {
    this.pushAlert(alert);
    try {
      this.broadcastChannel?.postMessage({ type: 'CENTINELA_ALERT', alert });
    } catch {
      // Ignore
    }
  }

  clearAlerts() {
    this.liveAlerts = [];
    this.notify();
  }
}

export const realtimeStore = new RealtimeStore();

export function useRealtimeStream() {
  const [snapshot, setSnapshot] = useState(() => realtimeStore.getSnapshot());

  useEffect(() => {
    setSnapshot(realtimeStore.getSnapshot());
    return realtimeStore.subscribe(() => {
      setSnapshot(realtimeStore.getSnapshot());
    });
  }, []);

  return {
    telemetry: snapshot.telemetry,
    liveAlerts: snapshot.liveAlerts,
    connectionState: snapshot.connectionState,
    broadcastAlertLocally: (alert: RealtimeAlertBroadcast) => realtimeStore.broadcastAcrossTabs(alert),
    clearLiveAlerts: () => realtimeStore.clearAlerts()
  };
}

export function mapAlertBroadcastToEvent(alert: RealtimeAlertBroadcast): CentinelaEvent {
  return {
    id: alert.id,
    timestamp: alert.timestamp,
    severity: alert.severity,
    title: alert.title,
    description: alert.description,
    telemetry: alert.telemetry
  };
}
