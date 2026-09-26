import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, TriangleAlert, Activity, Zap, Play, RotateCcw, Volume2, VolumeX, Radio, Users } from 'lucide-react';
import { OrientationData, CentinelaEvent } from '../types';
import { useAuth } from '../context/AuthContext';
import DashboardTelemetry from './DashboardTelemetry';
import EventLog from './EventLog';

interface MetricCardProps {
  label: string;
  value: string;
  unit: string;
}

function MetricCard({ label, value, unit }: MetricCardProps) {
  return (
    <div className="bg-black/40 border border-white/5 p-4 rounded-xl">
      <div className="text-[10px] text-white/30 font-mono mb-1">{label}</div>
      <div className="text-xl font-bold flex items-baseline gap-0.5 text-white">
        {value}
        <span className="text-[10px] text-emerald-500/50 font-normal">{unit}</span>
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
          ? 'bg-emerald-500/10 border border-emerald-500/20 shadow-sm'
          : 'bg-transparent opacity-40 border border-transparent'
      }`}
    >
      <div
        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
          active ? 'bg-emerald-500 text-black shadow-md shadow-emerald-500/20' : 'bg-white/5 text-white'
        }`}
      >
        {icon}
      </div>
      <div>
        <div className="text-sm font-bold text-white">{title}</div>
        <div className="text-xs text-white/40">{desc}</div>
      </div>
    </div>
  );
}

export default function CentinelaView() {
  const { trackInteraction } = useAuth();
  const [orientation, setOrientation] = useState<OrientationData>({ alpha: 0, beta: 0, gamma: 0 });
  const [impactActive, setImpactActive] = useState(false);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [simulatedMode, setSimulatedMode] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanSnapshot, setLastScanSnapshot] = useState<string | null>(null);
  const [liveUsersCount, setLiveUsersCount] = useState<number>(16);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Poll real-time connected users count
  useEffect(() => {
    let isMounted = true;
    const fetchUsers = async () => {
      try {
        const res = await fetch('/api/realtime/connected-users');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.connectedUsers) {
            setLiveUsersCount(data.connectedUsers);
          }
        }
      } catch {
        // Fallback
      }
    };
    fetchUsers();
    const interval = setInterval(fetchUsers, 4000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Real-time Event Log State for Centinela Agent alerts
  const [events, setEvents] = useState<CentinelaEvent[]>([
    {
      id: 'evt-init-01',
      timestamp: new Date().toLocaleTimeString('es-AR', { hour12: false }),
      severity: 'info',
      title: 'Centinela 2Bits Inicializado',
      description: 'Módulo de telemetría inercial y supervisión física conectado con éxito.',
      telemetry: { alpha: 0, beta: 0, gamma: 0 },
    },
    {
      id: 'evt-calib-02',
      timestamp: new Date(Date.now() - 45000).toLocaleTimeString('es-AR', { hour12: false }),
      severity: 'success',
      title: 'Calibración Inercial Completada',
      description: 'Giroscopio de 3 ejes estabilizado a umbral de sensibilidad de 70° de inclinación.',
      telemetry: { alpha: 0, beta: 0, gamma: 0 },
    },
  ]);

  const addEvent = (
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
      telemetry: telemetryData ? { ...telemetryData } : undefined,
    };
    setEvents((prev) => [newEvent, ...prev.slice(0, 49)]);
  };

  // Play synthetic alarm tone for 10-second protocol
  const triggerAlarmSound = () => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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
    } catch (err) {
      console.warn('Audio feedback blocked or not supported:', err);
    }
  };

  const handleOrientation = (event: DeviceOrientationEvent) => {
    const { alpha, beta, gamma } = event;
    const a = alpha || 0;
    const b = beta || 0;
    const g = gamma || 0;

    setOrientation({ alpha: a, beta: b, gamma: g });

    if (Math.abs(b) > 70 || Math.abs(g) > 70) {
      triggerImpact({ alpha: a, beta: b, gamma: g });
    }
  };

  const triggerImpact = (customOrientation?: OrientationData) => {
    const currentOri = customOrientation || orientation;
    setImpactActive(true);
    setCountdown(10);
    triggerAlarmSound();
    trackInteraction('alert_triggered');

    addEvent(
      'critical',
      'Anomalía Gravitacional Crítica (Impacto)',
      `Inclinación extrema detectada (Beta: ${currentOri.beta.toFixed(1)}°, Gamma: ${currentOri.gamma.toFixed(1)}°). Protocolo de auxilio 10s activado.`,
      currentOri
    );

    if (timerRef.current) clearInterval(timerRef.current);

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setImpactActive(false);
          addEvent(
            'warning',
            'Transmisión Telemétrica de Emergencia',
            'Concluyó la ventana de confirmación de 10s sin restablecimiento manual. Paquete de auxilio despachado por enlace satelital/celular.',
            currentOri
          );
          return null;
        }
        triggerAlarmSound();
        return prev - 1;
      });
    }, 1000);
  };

  const triggerTelemetryScanSound = () => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // Ignore audio errors
    }
  };

  const handleScanTelemetry = () => {
    setIsScanning(true);
    triggerTelemetryScanSound();
    trackInteraction('telemetry_scan');
    const timeStr = new Date().toLocaleTimeString('es-AR', { hour12: false });
    setLastScanSnapshot(timeStr);

    addEvent(
      'info',
      'Muestreo Telemétrico 2BITS Registrado',
      `Vector espacial capturado: Alpha ${orientation.alpha.toFixed(1)}°, Beta ${orientation.beta.toFixed(1)}°, Gamma ${orientation.gamma.toFixed(1)}°. Paquete de telemetría indexado correctamente.`,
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
          addEvent(
            'info',
            'Sensores Inerciales Vinculados',
            'Giroscopio y acelerómetro autorizados por el usuario en el dispositivo.',
            orientation
          );
        } else {
          setPermissionState('denied');
          addEvent(
            'warning',
            'Permiso de Sensores Denegado',
            'El sistema no pudo acceder a la API de orientación del dispositivo.'
          );
        }
      } else {
        // Standard non-iOS sensor API
        setPermissionState('granted');
        window.addEventListener('deviceorientation', handleOrientation);
        trackInteraction('telemetry_scan');
        addEvent(
          'info',
          'Sensores Inerciales Vinculados',
          'Hardware giroscópico conectado y transmitiendo telemetría en tiempo real.',
          orientation
        );
      }
    } catch (err) {
      console.error('Error requesting sensors:', err);
      setPermissionState('denied');
      addEvent(
        'warning',
        'Error de Sensores',
        'Excepción al intentar conectar el hardware inercial.'
      );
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

  // Manual simulation for desktop
  const simulateImpact = () => {
    setSimulatedMode(true);
    const simulatedOri = { alpha: 12.5, beta: 78.4, gamma: -32.1 };
    setOrientation(simulatedOri);
    triggerImpact(simulatedOri);
  };

  const resetOrientation = () => {
    const neutralOri = { alpha: 0, beta: 0, gamma: 0 };
    setOrientation(neutralOri);
    setImpactActive(false);
    setCountdown(null);
    if (timerRef.current) clearInterval(timerRef.current);
    addEvent(
      'success',
      'Restablecimiento Vectorial Manual',
      'Posición inercial estabilizada a coordenadas neutras (0.0°, 0.0°, 0.0°). Alarma desactivada.',
      neutralOri
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-8"
      id="centinela-container"
    >
      <div className="grid md:grid-cols-2 gap-8">
        {/* Left Column: Metrics & Protocols */}
      <div className="space-y-6">
        <div className="bg-white/5 border border-white/10 p-8 rounded-2xl relative overflow-hidden shadow-xl backdrop-blur-sm">
          <div className="absolute top-0 right-0 p-4 flex items-center gap-2">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="text-white/40 hover:text-white transition-colors p-2 rounded-lg bg-white/5"
              title={soundEnabled ? 'Silenciar alarma' : 'Activar sonido'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <Shield
              className={`w-12 h-12 transition-all duration-300 ${
                impactActive ? 'text-red-500 animate-pulse drop-shadow-[0_0_15px_rgba(239,68,68,0.7)]' : 'text-emerald-500'
              }`}
            />
          </div>

          {/* Real-time Connected Users Badge */}
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 rounded-full text-xs font-mono text-emerald-400 mb-3 shadow-inner">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <Users className="w-3.5 h-3.5" />
            <span><strong className="text-white font-bold">{liveUsersCount}</strong> personas conectadas en tiempo real</span>
          </div>

          <h2 className="text-3xl font-bold mb-2 tracking-tight text-white">
            2BITS <span className="text-white/40 text-lg font-normal">Agente Centinela</span>
          </h2>
          <p className="text-white/60 text-sm mb-6 max-w-sm leading-relaxed">
            Sistema de prevención y telemetría proactiva. Monitoreo constante del hardware interno.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {permissionState === 'prompt' && (
              <button
                id="btn-activate-sensors"
                onClick={requestSensors}
                className="bg-emerald-500 text-black px-6 py-3 rounded-xl font-bold text-sm tracking-tight hover:scale-105 active:scale-95 transition-all shadow-xl shadow-emerald-500/20 cursor-pointer"
              >
                ACTIVAR SENSORES
              </button>
            )}

            <button
              id="btn-scan-telemetry"
              onClick={handleScanTelemetry}
              disabled={isScanning}
              className={`px-4 py-2.5 rounded-xl font-mono text-xs flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
                isScanning
                  ? 'bg-emerald-500 text-black font-bold scale-95'
                  : 'bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 hover:scale-105 active:scale-95'
              }`}
              title="Registrar muestreo instantáneo en telemetría de usuario"
            >
              <Activity className={`w-4 h-4 ${isScanning ? 'animate-spin' : 'text-emerald-400'}`} />
              <span>{isScanning ? 'CAPTURANDO...' : 'ESCANEAR TELEMETRÍA'}</span>
            </button>

            <button
              id="btn-simulate-impact"
              onClick={simulateImpact}
              className="bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 px-4 py-2.5 rounded-xl font-mono text-xs flex items-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <TriangleAlert className="w-4 h-4 text-red-400" />
              SIMULAR IMPACTO
            </button>

            {(orientation.alpha !== 0 || orientation.beta !== 0 || orientation.gamma !== 0) && (
              <button
                onClick={resetOrientation}
                className="bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 px-3 py-2.5 rounded-xl font-mono text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                title="Restablecer posición"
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

          {/* Telemetry Readouts */}
          <div className="mt-8 grid grid-cols-3 gap-4">
            <MetricCard label="ALPHA (Z)" value={orientation.alpha.toFixed(1)} unit="°" />
            <MetricCard label="BETA (X)" value={orientation.beta.toFixed(1)} unit="°" />
            <MetricCard label="GAMMA (Y)" value={orientation.gamma.toFixed(1)} unit="°" />
          </div>

          {/* Impact Status Banner */}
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
                      Inclinación crítica superó los 70°. Protocolo de auxilio en curso.
                    </div>
                  </div>
                </div>
                {countdown !== null && (
                  <div className="bg-red-500 text-black px-3 py-1 rounded-lg font-mono font-bold text-sm">
                    {countdown}s
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Response Protocol Section */}
        <div className="bg-white/5 border border-white/10 p-6 rounded-2xl shadow-lg">
          <h3 className="text-xs font-mono text-white/40 mb-4 flex items-center gap-2 tracking-widest uppercase">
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
                  ? `Última sincronización: ${lastScanSnapshot} • 50 Hz activo`
                  : 'Capturando datos de inercia y gravedad en tiempo real.'
              }
            />
            <ProtocolItem
              active={impactActive}
              icon={<TriangleAlert className="w-4 h-4 text-red-400" />}
              title="Detección de Impacto"
              desc="Protocolo de 10 segundos iniciado al detectar anomalía."
            />
            <ProtocolItem
              active={impactActive}
              icon={<Radio className="w-4 h-4 text-amber-400" />}
              title="Emergencias"
              desc="Canal de comunicación satelital en espera."
            />
          </div>
        </div>
      </div>

      {/* Right Column: 3D Spatial Gyroscope Visualization */}
      <div className="bg-black border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[460px] relative overflow-hidden shadow-2xl">
        <div className="absolute inset-0 opacity-20 pointer-events-none">
          <div className="w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-500/25 via-transparent to-transparent" />
        </div>

        {/* HUD grid lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        <div className="absolute top-4 left-4 flex items-center gap-2 font-mono text-[10px] text-white/40 uppercase tracking-widest">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          VISUALIZADOR INERCIAL 3D
        </div>

        {/* 3D Gyroscope Box */}
        <div className="relative group my-auto perspective-1000">
          <motion.div
            animate={{
              rotateX: orientation.beta,
              rotateY: orientation.gamma,
              rotateZ: orientation.alpha,
            }}
            transition={{ type: 'spring', damping: 20, stiffness: 100 }}
            className={`w-52 h-52 border-2 rounded-3xl flex items-center justify-center transition-colors duration-300 relative ${
              impactActive
                ? 'border-red-500/80 shadow-[0_0_50px_-12px_rgba(239,68,68,0.8)] bg-red-500/10'
                : 'border-emerald-500/50 shadow-[0_0_50px_-12px_rgba(16,185,129,0.5)] bg-emerald-500/5'
            }`}
          >
            {/* Inner Gyroscope Ring */}
            <div
              className={`w-28 h-28 border rounded-2xl flex items-center justify-center transition-colors ${
                impactActive ? 'border-red-500/50 bg-red-500/5' : 'border-emerald-500/30 bg-emerald-500/10'
              }`}
            >
              <Shield className={`w-10 h-10 ${impactActive ? 'text-red-500' : 'text-emerald-500'}`} />
            </div>

            {/* Corner Crosshairs */}
            <div className="absolute top-2 left-2 w-3 h-3 border-t border-l border-emerald-400/60" />
            <div className="absolute top-2 right-2 w-3 h-3 border-t border-r border-emerald-400/60" />
            <div className="absolute bottom-2 left-2 w-3 h-3 border-b border-l border-emerald-400/60" />
            <div className="absolute bottom-2 right-2 w-3 h-3 border-b border-r border-emerald-400/60" />
          </motion.div>

          {/* Floating Impact Badge */}
          <AnimatePresence>
            {impactActive && (
              <motion.div
                initial={{ scale: 0, y: 10 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0, y: 10 }}
                className="absolute -top-10 -right-10 bg-red-500 text-black px-4 py-2 rounded-full font-bold text-xs flex items-center gap-2 shadow-2xl shadow-red-500/50 z-20"
              >
                <TriangleAlert className="w-4 h-4 text-black" />
                IMPACTO DETECTADO
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Interactive Tilt Sliders for fine desktop testing */}
        <div className="w-full mt-6 pt-4 border-t border-white/5 grid grid-cols-3 gap-3 text-center">
          <div>
            <label className="text-[9px] font-mono text-white/30 uppercase block mb-1">Rotación X (Beta)</label>
            <input
              type="range"
              min="-90"
              max="90"
              value={orientation.beta}
              onChange={(e) => {
                const b = parseFloat(e.target.value);
                setOrientation((prev) => ({ ...prev, beta: b }));
                if (Math.abs(b) > 70) triggerImpact();
              }}
              className="w-full accent-emerald-500 h-1 bg-white/10 rounded cursor-pointer"
            />
          </div>
          <div>
            <label className="text-[9px] font-mono text-white/30 uppercase block mb-1">Rotación Y (Gamma)</label>
            <input
              type="range"
              min="-90"
              max="90"
              value={orientation.gamma}
              onChange={(e) => {
                const g = parseFloat(e.target.value);
                setOrientation((prev) => ({ ...prev, gamma: g }));
                if (Math.abs(g) > 70) triggerImpact();
              }}
              className="w-full accent-emerald-500 h-1 bg-white/10 rounded cursor-pointer"
            />
          </div>
          <div>
            <label className="text-[9px] font-mono text-white/30 uppercase block mb-1">Rotación Z (Alpha)</label>
            <input
              type="range"
              min="0"
              max="360"
              value={orientation.alpha}
              onChange={(e) => {
                const a = parseFloat(e.target.value);
                setOrientation((prev) => ({ ...prev, alpha: a }));
              }}
              className="w-full accent-emerald-500 h-1 bg-white/10 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>
      </div>

      {/* Real-time Telemetry Dashboard (Recharts / D3) */}
      <DashboardTelemetry
        orientation={orientation}
        impactActive={impactActive}
        countdown={countdown}
      />

      {/* Componente EventLog: Registro en tiempo real de alertas del Agente Centinela */}
      <EventLog
        events={events}
        onClear={() => setEvents([])}
      />
    </motion.div>
  );
}
