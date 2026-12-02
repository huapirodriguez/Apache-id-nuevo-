import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Shield,
  TriangleAlert,
  Activity,
  RotateCcw,
  Volume2,
  VolumeX,
  Radio,
  Users,
  Bell,
  BellRing,
  CheckCircle2,
  Cloud,
  CloudOff
} from 'lucide-react';
import { OrientationData, CentinelaEvent } from '../types';
import { useAuth } from '../context/AuthContext';
import { auth, onAuthStateChanged } from '../firebase';
import {
  acknowledgeFirestoreAlert,
  CentinelaAlertRecord,
  dispatchAndLogCentinelaAlert,
  enableFcmAlerts,
  FcmStatusSnapshot,
  getFcmCapabilities,
  subscribeToFirestoreCentinelaAlerts
} from '../services/fcmService';
import { mapAlertBroadcastToEvent, useRealtimeStream } from '../hooks/useRealtimeStream';
import DashboardTelemetry from './DashboardTelemetry';
import EventLog from './EventLog';

interface MetricCardProps {
  label: string;
  value: string;
  unit: string;
}

function MetricCard({ label, value, unit }: MetricCardProps) {
  return (
    <div className="bg-[#07090E] border border-slate-800 p-4 rounded-xl">
      <div className="text-[10px] text-slate-400 font-mono mb-1">{label}</div>
      <div className="text-xl font-bold flex items-baseline gap-0.5 text-white tabular-nums">
        {value}
        <span className="text-[10px] text-emerald-400/70 font-normal">{unit}</span>
      </div>
    </div>
  );
}

interface ProtocolItemProps {
  active: boolean;
  title: string;
  desc: string;
  icon: React.ReactNode;
}

function ProtocolItem({ active, title, desc, icon }: ProtocolItemProps) {
  return (
    <div
      className={`flex gap-4 p-3 rounded-xl transition-all ${
        active
          ? 'bg-emerald-500/10 border border-emerald-500/30'
          : 'bg-transparent opacity-50 border border-transparent'
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
          active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
        }`}
      >
        {icon}
      </div>
      <div>
        <div className="text-sm font-bold text-white">{title}</div>
        <div className="text-xs text-slate-400">{desc}</div>
      </div>
    </div>
  );
}

export default function CentinelaView() {
  const { trackInteraction, user, token, openAuthModal } = useAuth();
  const { telemetry: liveTelemetry, liveAlerts, connectionState, clearLiveAlerts } = useRealtimeStream();
  const liveUsersCount = liveTelemetry.connectedUsers;

  const [orientation, setOrientation] = useState<OrientationData>({ alpha: 0, beta: 0, gamma: 0 });
  const [impactActive, setImpactActive] = useState(false);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanSnapshot, setLastScanSnapshot] = useState<string | null>(null);

  // Firebase Auth & Real-Time Firestore / FCM State
  const [firebaseUid, setFirebaseUid] = useState<string | null>(() =>
    auth.currentUser?.emailVerified ? auth.currentUser.uid : null
  );
  const [firestoreAlerts, setFirestoreAlerts] = useState<CentinelaAlertRecord[]>([]);
  const [fcmStatus, setFcmStatus] = useState<FcmStatusSnapshot>({
    supported: true,
    permission: typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported',
    token: null,
    hasVapidKey: false,
    swActive: false,
    lastError: null
  });
  const [isEnablingFcm, setIsEnablingFcm] = useState(false);
  const [fcmFeedback, setFcmFeedback] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastImpactSentAtRef = useRef<number>(0);

  // Local baseline events (merged with Firestore real-time & SSE events)
  const [localEvents, setLocalEvents] = useState<CentinelaEvent[]>([
    {
      id: 'evt-init-01',
      timestamp: new Date().toLocaleTimeString('es-AR', { hour12: false }),
      severity: 'info',
      title: 'Centinela 2Bits Inicializado',
      description: 'Módulo de telemetría inercial, SSE en tiempo real y mensajería crítica FCM conectado.',
      telemetry: { alpha: 0, beta: 0, gamma: 0 }
    }
  ]);

  // Monitor Firebase Auth state for real-time Firestore alert subscription
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser && fbUser.emailVerified) {
        setFirebaseUid(fbUser.uid);
      } else {
        setFirebaseUid(null);
        setFirestoreAlerts([]);
      }
    });
    return () => unsubAuth();
  }, []);

  // Load initial FCM capabilities
  useEffect(() => {
    getFcmCapabilities()
      .then((cap) => setFcmStatus(cap))
      .catch(() => {});
  }, []);

  // Subscribe to Firestore centinela_alerts in REAL TIME (onSnapshot)
  useEffect(() => {
    if (!firebaseUid) return;
    const unsubAlerts = subscribeToFirestoreCentinelaAlerts(firebaseUid, (items) => {
      setFirestoreAlerts(items);
    });
    return () => unsubAlerts();
  }, [firebaseUid]);

  // Merge Firestore alerts, SSE liveAlerts, and local events without duplicates
  const mergedEvents = useMemo<CentinelaEvent[]>(() => {
    const map = new Map<string, CentinelaEvent>();

    for (const item of firestoreAlerts) {
      map.set(item.id, {
        id: item.id,
        timestamp: item.createdAtLabel,
        severity: item.severity,
        title: item.title,
        description: `${item.description}${item.acknowledged ? ' (Confirmada)' : ''}`,
        telemetry: { alpha: item.alpha, beta: item.beta, gamma: item.gamma }
      });
    }

    for (const sseAlert of liveAlerts) {
      if (!map.has(sseAlert.id)) {
        map.set(sseAlert.id, mapAlertBroadcastToEvent(sseAlert));
      }
    }

    for (const localEvt of localEvents) {
      if (!map.has(localEvt.id)) {
        map.set(localEvt.id, localEvt);
      }
    }

    return Array.from(map.values()).slice(0, 60);
  }, [firestoreAlerts, liveAlerts, localEvents]);

  const unacknowledgedCriticalAlerts = useMemo(
    () => firestoreAlerts.filter((a) => a.severity === 'critical' && !a.acknowledged),
    [firestoreAlerts]
  );

  const addLocalEvent = (
    severity: 'critical' | 'warning' | 'info' | 'success',
    title: string,
    description: string,
    telemetryData?: OrientationData
  ) => {
    const newEvent: CentinelaEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: new Date().toLocaleTimeString('es-AR', { hour12: false }),
      severity,
      title,
      description,
      telemetry: telemetryData ? { ...telemetryData } : undefined
    };
    setLocalEvents((prev) => [newEvent, ...prev.slice(0, 49)]);
  };

  const triggerAlarmSound = () => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch {
      // Audio feedback blocked
    }
  };

  const handleEnableFcm = async () => {
    setIsEnablingFcm(true);
    setFcmFeedback(null);
    try {
      const nextStatus = await enableFcmAlerts();
      setFcmStatus(nextStatus);
      if (nextStatus.permission === 'granted') {
        setFcmFeedback(
          nextStatus.token
            ? 'Alertas críticas FCM activadas y registradas en Firebase.'
            : nextStatus.lastError || 'Notificaciones del sistema activadas en tiempo real.'
        );
      } else {
        setFcmFeedback(nextStatus.lastError || 'Permiso de notificaciones no concedido.');
      }
    } catch (err: any) {
      setFcmFeedback(err?.message || 'Error al inicializar mensajería FCM.');
    } finally {
      setIsEnablingFcm(false);
    }
  };

  const triggerImpact = (
    customOrientation?: OrientationData,
    anomalyType: 'gravitational_impact' | 'tilt_threshold' | 'manual_simulation' = 'gravitational_impact'
  ) => {
    const now = Date.now();
    // Prevent duplicate flood alerts within 3.5 seconds from rapid sensor ticks
    if (now - lastImpactSentAtRef.current < 3500) {
      return;
    }
    lastImpactSentAtRef.current = now;

    const currentOri = customOrientation || orientation;
    setImpactActive(true);
    setCountdown(10);
    triggerAlarmSound();
    trackInteraction('alert_triggered');

    const title = 'Anomalía Gravitacional Crítica (Impacto)';
    const description = `Inclinación extrema detectada (Beta: ${currentOri.beta.toFixed(
      1
    )}°, Gamma: ${currentOri.gamma.toFixed(1)}°). Alerta FCM enviada y protocolo de auxilio 10s activo.`;

    dispatchAndLogCentinelaAlert({
      severity: 'critical',
      title,
      description,
      anomalyType,
      orientation: currentOri,
      operatorName: user?.name,
      authToken: token
    })
      .then((result) => {
        if (result.persistedInFirestore) {
          setFcmFeedback(`Alerta crítica #${result.alertId.slice(-6)} guardada en Firebase y notificada.`);
        } else {
          setFcmFeedback('Alerta crítica enviada en tiempo real (inicia sesión con Google para respaldo en Firebase).');
        }
      })
      .catch((err) => {
        console.warn('Centinela alert dispatch warning:', err);
      });

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setImpactActive(false);

          dispatchAndLogCentinelaAlert({
            severity: 'warning',
            title: 'Transmisión Telemétrica de Emergencia',
            description:
              'Concluyó la ventana de confirmación de 10s sin restablecimiento manual. Paquete de auxilio despachado en tiempo real.',
            anomalyType: 'emergency_dispatch',
            orientation: currentOri,
            operatorName: user?.name,
            authToken: token
          }).catch(() => {});

          return null;
        }
        triggerAlarmSound();
        return prev - 1;
      });
    }, 1000);
  };

  const handleOrientation = (event: DeviceOrientationEvent) => {
    const { alpha, beta, gamma } = event;
    const a = alpha || 0;
    const b = beta || 0;
    const g = gamma || 0;

    setOrientation({ alpha: a, beta: b, gamma: g });

    if (Math.abs(b) > 70 || Math.abs(g) > 70) {
      triggerImpact({ alpha: a, beta: b, gamma: g }, 'tilt_threshold');
    }
  };

  const handleScanTelemetry = () => {
    setIsScanning(true);
    trackInteraction('telemetry_scan');
    const timeStr = new Date().toLocaleTimeString('es-AR', { hour12: false });
    setLastScanSnapshot(timeStr);

    addLocalEvent(
      'info',
      'Muestreo Telemétrico 2BITS Registrado',
      `Vector espacial capturado: Alpha ${orientation.alpha.toFixed(1)}°, Beta ${orientation.beta.toFixed(
        1
      )}°, Gamma ${orientation.gamma.toFixed(1)}°.`,
      orientation
    );

    setTimeout(() => {
      setIsScanning(false);
    }, 450);
  };

  const requestSensors = async () => {
    try {
      const deviceOrientation = DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };

      if (typeof deviceOrientation?.requestPermission === 'function') {
        const res = await deviceOrientation.requestPermission();
        if (res === 'granted') {
          setPermissionState('granted');
          window.addEventListener('deviceorientation', handleOrientation);
          trackInteraction('telemetry_scan');
          addLocalEvent(
            'info',
            'Sensores Inerciales Vinculados',
            'Giroscopio y acelerómetro autorizados por el operador.',
            orientation
          );
        } else {
          setPermissionState('denied');
        }
      } else {
        setPermissionState('granted');
        window.addEventListener('deviceorientation', handleOrientation);
        trackInteraction('telemetry_scan');
      }
    } catch {
      setPermissionState('denied');
    }
  };

  useEffect(() => {
    const deviceOrientation = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof deviceOrientation?.requestPermission === 'function') {
      setPermissionState('prompt');
    } else {
      setPermissionState('granted');
      window.addEventListener('deviceorientation', handleOrientation);
    }

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const simulateImpact = () => {
    lastImpactSentAtRef.current = 0; // Allow immediate manual simulation test
    const simulatedOri = { alpha: 12.5, beta: 78.4, gamma: -32.1 };
    setOrientation(simulatedOri);
    triggerImpact(simulatedOri, 'manual_simulation');
  };

  const resetOrientation = () => {
    const neutralOri = { alpha: 0, beta: 0, gamma: 0 };
    setOrientation(neutralOri);
    setImpactActive(false);
    setCountdown(null);
    if (timerRef.current) clearInterval(timerRef.current);
    addLocalEvent(
      'success',
      'Restablecimiento Vectorial Manual',
      'Posición inercial estabilizada a coordenadas neutras (0.0°, 0.0°, 0.0°). Alarma desactivada.',
      neutralOri
    );
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      await acknowledgeFirestoreAlert(alertId);
      setFcmFeedback('Alerta crítica marcada como atendida en Firebase.');
    } catch (err) {
      console.warn('No se pudo confirmar alerta en Firestore:', err);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="space-y-6"
      id="centinela-container"
    >
      {/* FCM & Real-Time Firebase Synchronization Control Bar */}
      <div className="bg-[#0F141D] border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
              fcmStatus.permission === 'granted'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
            }`}
          >
            {fcmStatus.permission === 'granted' ? (
              <BellRing className="w-5 h-5" />
            ) : (
              <Bell className="w-5 h-5" />
            )}
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-white">Servicio de Alertas Críticas FCM</h3>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded-md border ${
                  connectionState === 'live'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                }`}
              >
                {connectionState === 'live' ? 'STREAM EN TIEMPO REAL ACTIVO' : 'RECONECTANDO...'}
              </span>
              {firebaseUid ? (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 flex items-center gap-1">
                  <Cloud className="w-3 h-3" />
                  Firebase Firestore Sync
                </span>
              ) : (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-slate-300 flex items-center gap-1">
                  <CloudOff className="w-3 h-3" />
                  Solo sesión local (conecta Google para Firebase)
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              {fcmFeedback ||
                (fcmStatus.permission === 'granted'
                  ? 'Las anomalías críticas generan notificaciones push instantáneas y se registran automáticamente en Firebase.'
                  : 'Activa las notificaciones push (FCM) para recibir alertas inmediatas cuando Centinela detecte impactos.')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!firebaseUid && (
            <button
              type="button"
              onClick={openAuthModal}
              className="min-h-[38px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Conectar Google / Firebase
            </button>
          )}

          <button
            id="btn-enable-fcm"
            type="button"
            onClick={handleEnableFcm}
            disabled={isEnablingFcm}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              fcmStatus.permission === 'granted'
                ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/25'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            <BellRing className="w-3.5 h-3.5" />
            <span>
              {isEnablingFcm
                ? 'Activando...'
                : fcmStatus.permission === 'granted'
                ? 'FCM Activo (Actualizar Token)'
                : 'Activar Alertas FCM'}
            </span>
          </button>

          <button
            id="btn-test-fcm-alert"
            type="button"
            onClick={simulateImpact}
            className="min-h-[38px] px-3.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <TriangleAlert className="w-3.5 h-3.5" />
            <span>Probar Alerta Crítica</span>
          </button>
        </div>
      </div>

      {/* Unacknowledged Firestore Critical Alerts Banner */}
      {unacknowledgedCriticalAlerts.length > 0 && (
        <div className="bg-red-500/10 border border-red-500/40 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-red-400 flex items-center gap-2">
              <TriangleAlert className="w-4 h-4 animate-pulse" />
              {unacknowledgedCriticalAlerts.length} Alerta(s) Crítica(s) Registrada(s) en Firebase sin confirmar
            </span>
          </div>
          <div className="space-y-2">
            {unacknowledgedCriticalAlerts.slice(0, 3).map((alert) => (
              <div
                key={alert.id}
                className="bg-[#07090E]/90 border border-red-500/30 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <span>{alert.title}</span>
                    <span className="text-[10px] font-mono text-slate-400">{alert.createdAtLabel}</span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">{alert.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAcknowledgeAlert(alert.id)}
                  className="min-h-[34px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Confirmar recepción</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Left Column: Metrics & Protocols */}
        <div className="space-y-6">
          <div className="bg-[#0F141D] border border-slate-800 p-6 sm:p-8 rounded-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 flex items-center gap-2">
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="text-slate-400 hover:text-white transition-colors p-2 rounded-lg bg-slate-800/70 cursor-pointer"
                title={soundEnabled ? 'Silenciar alarma' : 'Activar sonido'}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <Shield
                className={`w-10 h-10 transition-all duration-300 ${
                  impactActive ? 'text-red-500 animate-pulse' : 'text-emerald-500'
                }`}
              />
            </div>

            <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-mono text-emerald-400 mb-3">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <Users className="w-3.5 h-3.5" />
              <span>
                <strong className="text-white font-bold tabular-nums">{liveUsersCount}</strong> conectados en tiempo real
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold mb-2 tracking-tight text-white">
              2BITS <span className="text-slate-400 text-base sm:text-lg font-normal">Agente Centinela</span>
            </h2>
            <p className="text-slate-400 text-sm mb-6 max-w-sm leading-relaxed">
              Sistema de prevención y telemetría proactiva. Monitoreo inercial continuo con despacho de alertas críticas FCM.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              {permissionState === 'prompt' && (
                <button
                  id="btn-activate-sensors"
                  onClick={requestSensors}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-5 py-2.5 rounded-xl font-bold text-xs tracking-tight transition-all cursor-pointer"
                >
                  ACTIVAR SENSORES
                </button>
              )}

              <button
                id="btn-scan-telemetry"
                onClick={handleScanTelemetry}
                disabled={isScanning}
                className={`px-4 py-2.5 rounded-xl font-mono text-xs flex items-center gap-2 transition-all cursor-pointer ${
                  isScanning
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400'
                }`}
              >
                <Activity className={`w-4 h-4 ${isScanning ? 'animate-spin' : 'text-emerald-400'}`} />
                <span>{isScanning ? 'CAPTURANDO...' : 'ESCANEAR TELEMETRÍA'}</span>
              </button>

              <button
                id="btn-simulate-impact"
                onClick={simulateImpact}
                className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-2.5 rounded-xl font-mono text-xs flex items-center gap-2 transition-all cursor-pointer"
              >
                <TriangleAlert className="w-4 h-4 text-red-400" />
                SIMULAR IMPACTO
              </button>

              {(orientation.alpha !== 0 || orientation.beta !== 0 || orientation.gamma !== 0) && (
                <button
                  onClick={resetOrientation}
                  className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 px-3 py-2.5 rounded-xl font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>

            {permissionState === 'denied' && (
              <div className="mt-4 flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                <TriangleAlert className="text-red-500 w-5 h-5 shrink-0" />
                <p className="text-xs text-red-400">
                  Permiso denegado. Por favor activa el Giroscopio en la configuración de tu navegador.
                </p>
              </div>
            )}

            <div className="mt-8 grid grid-cols-3 gap-4">
              <MetricCard label="ALPHA (Z)" value={orientation.alpha.toFixed(1)} unit="°" />
              <MetricCard label="BETA (X)" value={orientation.beta.toFixed(1)} unit="°" />
              <MetricCard label="GAMMA (Y)" value={orientation.gamma.toFixed(1)} unit="°" />
            </div>

            <AnimatePresence>
              {impactActive && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-6 p-4 rounded-xl bg-red-500/15 border border-red-500/40 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
                    <div>
                      <div className="text-red-400 font-bold text-xs uppercase tracking-wider">
                        ANOMALÍA GRAVITACIONAL DETECTADA
                      </div>
                      <div className="text-[11px] text-red-300/80">
                        Inclinación crítica superó los 70°. Alerta FCM y protocolo de auxilio en curso.
                      </div>
                    </div>
                  </div>
                  {countdown !== null && (
                    <div className="bg-red-500 text-slate-950 px-3 py-1 rounded-lg font-mono font-bold text-sm tabular-nums">
                      {countdown}s
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="bg-[#0F141D] border border-slate-800 p-6 rounded-2xl">
            <h3 className="text-xs font-mono text-slate-400 mb-4 flex items-center gap-2 tracking-widest uppercase">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              PROTOCOLO DE RESPUESTA
            </h3>
            <div className="space-y-3">
              <ProtocolItem
                active={true}
                icon={<Shield className="w-4 h-4" />}
                title="Escaneo Telemetría"
                desc={
                  lastScanSnapshot
                    ? `Última sincronización: ${lastScanSnapshot} • Tiempo real activo`
                    : 'Capturando datos de inercia y gravedad en tiempo real.'
                }
              />
              <ProtocolItem
                active={impactActive}
                icon={<TriangleAlert className="w-4 h-4 text-red-400" />}
                title="Detección de Impacto & FCM"
                desc="Despacho inmediato a Firebase Firestore y notificación crítica FCM."
              />
              <ProtocolItem
                active={impactActive}
                icon={<Radio className="w-4 h-4 text-amber-400" />}
                title="Emergencias"
                desc="Canal de broadcast SSE en espera de confirmación."
              />
            </div>
          </div>
        </div>

        {/* Right Column: 3D Spatial Gyroscope Visualization */}
        <div className="bg-[#0F141D] border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[460px] relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-500/25 via-transparent to-transparent" />
          </div>

          <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

          <div className="absolute top-4 left-4 flex items-center gap-2 font-mono text-[10px] text-slate-400 uppercase tracking-widest">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            VISUALIZADOR INERCIAL 3D
          </div>

          <div className="relative group my-auto perspective-1000">
            <motion.div
              animate={{
                rotateX: orientation.beta,
                rotateY: orientation.gamma,
                rotateZ: orientation.alpha
              }}
              transition={{ type: 'spring', damping: 20, stiffness: 100 }}
              className={`w-52 h-52 border-2 rounded-3xl flex items-center justify-center transition-colors duration-300 relative ${
                impactActive
                  ? 'border-red-500/80 shadow-[0_0_50px_-12px_rgba(239,68,68,0.8)] bg-red-500/10'
                  : 'border-emerald-500/50 shadow-[0_0_50px_-12px_rgba(16,185,129,0.5)] bg-emerald-500/5'
              }`}
            >
              <div
                className={`w-28 h-28 border rounded-2xl flex items-center justify-center transition-colors ${
                  impactActive ? 'border-red-500/50 bg-red-500/5' : 'border-emerald-500/30 bg-emerald-500/10'
                }`}
              >
                <Shield className={`w-10 h-10 ${impactActive ? 'text-red-500' : 'text-emerald-500'}`} />
              </div>

              <div className="absolute top-2 left-2 w-3 h-3 border-t border-l border-emerald-400/60" />
              <div className="absolute top-2 right-2 w-3 h-3 border-t border-r border-emerald-400/60" />
              <div className="absolute bottom-2 left-2 w-3 h-3 border-b border-l border-emerald-400/60" />
              <div className="absolute bottom-2 right-2 w-3 h-3 border-b border-r border-emerald-400/60" />
            </motion.div>

            <AnimatePresence>
              {impactActive && (
                <motion.div
                  initial={{ scale: 0, y: 10 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0, y: 10 }}
                  className="absolute -top-10 -right-10 bg-red-500 text-slate-950 px-4 py-2 rounded-full font-bold text-xs flex items-center gap-2 shadow-2xl shadow-red-500/50 z-20"
                >
                  <TriangleAlert className="w-4 h-4 text-slate-950" />
                  IMPACTO DETECTADO
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="w-full mt-6 pt-4 border-t border-slate-800 grid grid-cols-3 gap-3 text-center">
            <div>
              <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">Rotación X (Beta)</label>
              <input
                type="range"
                min="-90"
                max="90"
                value={orientation.beta}
                onChange={(e) => {
                  const b = parseFloat(e.target.value);
                  setOrientation((prev) => ({ ...prev, beta: b }));
                  if (Math.abs(b) > 70) triggerImpact({ ...orientation, beta: b }, 'tilt_threshold');
                }}
                className="w-full accent-emerald-500 h-1 bg-slate-800 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">Rotación Y (Gamma)</label>
              <input
                type="range"
                min="-90"
                max="90"
                value={orientation.gamma}
                onChange={(e) => {
                  const g = parseFloat(e.target.value);
                  setOrientation((prev) => ({ ...prev, gamma: g }));
                  if (Math.abs(g) > 70) triggerImpact({ ...orientation, gamma: g }, 'tilt_threshold');
                }}
                className="w-full accent-emerald-500 h-1 bg-slate-800 rounded cursor-pointer"
              />
            </div>
            <div>
              <label className="text-[9px] font-mono text-slate-400 uppercase block mb-1">Rotación Z (Alpha)</label>
              <input
                type="range"
                min="0"
                max="360"
                value={orientation.alpha}
                onChange={(e) => {
                  const a = parseFloat(e.target.value);
                  setOrientation((prev) => ({ ...prev, alpha: a }));
                }}
                className="w-full accent-emerald-500 h-1 bg-slate-800 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      <DashboardTelemetry orientation={orientation} impactActive={impactActive} countdown={countdown} />

      <EventLog
        events={mergedEvents}
        onClear={() => {
          setLocalEvents([]);
          clearLiveAlerts();
        }}
      />
    </motion.div>
  );
}
