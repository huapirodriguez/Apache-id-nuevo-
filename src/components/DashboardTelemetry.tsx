import React, { useState, useEffect, useMemo, useRef } from 'react';
import { jsPDF } from 'jspdf';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid
} from 'recharts';
import {
  Activity,
  Zap,
  Gauge,
  Sliders,
  History,
  AlertTriangle,
  Radio,
  CheckCircle2,
  RefreshCw,
  Pause,
  Play,
  Layers,
  Download,
  FileSpreadsheet,
  FileText,
  Users
} from 'lucide-react';
import { OrientationData } from '../types';

interface TelemetryPoint {
  id: number;
  time: string;
  beta: number;
  gamma: number;
  alpha: number;
  gForce: number;
  stability: number;
  isAnomaly: boolean;
}

interface DashboardTelemetryProps {
  orientation: OrientationData;
  impactActive: boolean;
  countdown: number | null;
}

// Custom Tooltip component for Recharts
function CustomTooltip({ active, payload, label }: any) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#111111] border border-white/20 p-3 rounded-xl shadow-2xl backdrop-blur-md font-mono text-xs z-50">
        <div className="text-white/40 text-[10px] pb-1 border-b border-white/10 mb-2 flex items-center justify-between gap-4">
          <span>MARCA TEMPORAL</span>
          <span className="text-white/80">{label}</span>
        </div>
        <div className="space-y-1.5">
          {payload.map((entry: any, index: number) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-white/70 text-[11px]">
                <span
                  className="w-2 h-2 rounded-full inline-block"
                  style={{ backgroundColor: entry.color || entry.stroke || entry.fill }}
                />
                {entry.name}:
              </span>
              <span className="font-bold text-white text-[11px]">
                {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}
                {entry.unit || ''}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}

export default function DashboardTelemetry({
  orientation,
  impactActive,
  countdown
}: DashboardTelemetryProps) {
  const [dataStream, setDataStream] = useState<TelemetryPoint[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  const [activeTab, setActiveTab] = useState<'triaxial' | 'gforce' | 'stability'>('triaxial');
  const [anomaliesCount, setAnomaliesCount] = useState(0);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [connectedUsers, setConnectedUsers] = useState<number>(16);
  const [connectedRegions, setConnectedRegions] = useState<Array<{ name: string; count: number }>>([
    { name: 'Cono Sur', count: 7 },
    { name: 'Andino', count: 4 },
    { name: 'Internacional', count: 5 }
  ]);
  const sampleCounterRef = useRef(0);
  const fullSessionLogsRef = useRef<TelemetryPoint[]>([]);

  // Real-time connected users polling
  useEffect(() => {
    let isMounted = true;
    const fetchConnectedUsers = async () => {
      try {
        const res = await fetch('/api/realtime/connected-users');
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.connectedUsers) {
            setConnectedUsers(data.connectedUsers);
            if (data.regions) setConnectedRegions(data.regions);
          }
        }
      } catch {
        // Fallback smooth value
      }
    };

    fetchConnectedUsers();
    const interval = setInterval(fetchConnectedUsers, 4000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Compute instantaneous dynamic metrics
  const vectorMagnitude = useMemo(() => {
    return Math.sqrt(orientation.beta ** 2 + orientation.gamma ** 2);
  }, [orientation.beta, orientation.gamma]);

  const currentGForce = useMemo(() => {
    // 1G baseline plus vector deflection
    const dynamicG = 1.0 + vectorMagnitude / 55 + (impactActive ? 1.8 : 0);
    return Math.min(4.5, Number(dynamicG.toFixed(2)));
  }, [vectorMagnitude, impactActive]);

  const currentStability = useMemo(() => {
    const raw = 100 - Math.min(100, Math.round(vectorMagnitude * 0.75));
    return Math.max(0, raw);
  }, [vectorMagnitude]);

  // Rolling buffer update
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      sampleCounterRef.current += 1;
      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now
        .getMinutes()
        .toString()
        .padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}.${Math.floor(
        now.getMilliseconds() / 100
      )}`;

      // Check if threshold exceeded (> 70 deg in any axis or impact active)
      const isCritical =
        Math.abs(orientation.beta) > 70 ||
        Math.abs(orientation.gamma) > 70 ||
        impactActive;

      if (isCritical) {
        setAnomaliesCount((prev) => prev + 1);
      }

      // Slightly smooth jitter for simulated realism
      const jitter = (Math.random() - 0.5) * 0.4;

      const newPoint: TelemetryPoint = {
        id: sampleCounterRef.current,
        time: timeStr,
        beta: Number((orientation.beta + jitter).toFixed(1)),
        gamma: Number((orientation.gamma + jitter).toFixed(1)),
        alpha: Number((orientation.alpha + jitter).toFixed(1)),
        gForce: currentGForce,
        stability: currentStability,
        isAnomaly: isCritical
      };

      // Accumulate in full session log (up to 500 samples)
      fullSessionLogsRef.current.push(newPoint);
      if (fullSessionLogsRef.current.length > 500) {
        fullSessionLogsRef.current.shift();
      }

      setDataStream((prev) => {
        const next = [...prev, newPoint];
        // Keep sliding window of last 25 samples
        if (next.length > 25) {
          return next.slice(next.length - 25);
        }
        return next;
      });
    }, 400);

    return () => clearInterval(interval);
  }, [orientation, impactActive, currentGForce, currentStability, isPaused]);

  const clearHistory = () => {
    setDataStream([]);
    fullSessionLogsRef.current = [];
    setAnomaliesCount(0);
    sampleCounterRef.current = 0;
  };

  // Summary statistics calculated from current data stream
  const maxGRecorded = useMemo(() => {
    if (dataStream.length === 0) return currentGForce;
    return Math.max(...dataStream.map((d) => d.gForce));
  }, [dataStream, currentGForce]);

  const avgStability = useMemo(() => {
    if (dataStream.length === 0) return currentStability;
    const sum = dataStream.reduce((acc, curr) => acc + curr.stability, 0);
    return Math.round(sum / dataStream.length);
  }, [dataStream, currentStability]);

  // Export to CSV format for Excel, Sheets, Pandas
  const exportCSV = () => {
    const points = fullSessionLogsRef.current.length > 0 ? fullSessionLogsRef.current : dataStream;
    if (points.length === 0) {
      setExportFeedback('No hay datos suficientes para exportar');
      setTimeout(() => setExportFeedback(null), 3000);
      return;
    }

    const headers = [
      'ID_Muestra',
      'Marca_Temporal',
      'Inclinacion_Beta_deg',
      'Rotacion_Gamma_deg',
      'Orientacion_Alpha_deg',
      'Fuerza_G',
      'Estabilidad_Porcentaje',
      'Anomalia_Detectada'
    ];

    const rows = points.map((p) => [
      p.id,
      `"${p.time}"`,
      p.beta,
      p.gamma,
      p.alpha,
      p.gForce,
      p.stability,
      p.isAnomaly ? 'SI' : 'NO'
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    link.setAttribute('href', url);
    link.setAttribute('download', `centinela_telemetria_${timestamp}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportFeedback(`CSV exportado (${points.length} muestras)`);
    setTimeout(() => setExportFeedback(null), 3000);
  };

  // Export to professional formatted PDF report
  const exportPDF = () => {
    const points = fullSessionLogsRef.current.length > 0 ? fullSessionLogsRef.current : dataStream;
    if (points.length === 0) {
      setExportFeedback('No hay datos suficientes para exportar');
      setTimeout(() => setExportFeedback(null), 3000);
      return;
    }

    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      // Dark executive header
      doc.setFillColor(15, 23, 42); // slate-900
      doc.rect(0, 0, 210, 30, 'F');

      // Accent colored line
      doc.setFillColor(16, 185, 129); // emerald-500
      doc.rect(0, 30, 210, 1.5, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text('CENTINELA 2BITS - INFORME OFICIAL DE TELEMETRÍA', 14, 14);

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(203, 213, 225);
      doc.text(`Generado: ${new Date().toLocaleString('es-ES')} | Plataforma ApacheID Second Bit`, 14, 22);

      // KPI Summary Card
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(14, 37, 182, 30, 3, 3, 'FD');

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(9.5);
      doc.setFont('helvetica', 'bold');
      doc.text('RESUMEN EJECUTIVO DE SESIÓN', 20, 44);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      doc.text(`Total de Muestras Auditadas: ${points.length}`, 20, 52);
      doc.text(`Fuerza G Máxima: ${maxGRecorded.toFixed(2)} G`, 80, 52);
      doc.text(`Estabilidad Promedio: ${avgStability}%`, 140, 52);

      doc.text(`Anomalías o Impactos: ${anomaliesCount}`, 20, 60);
      doc.text(`Vector Inercial: ${vectorMagnitude.toFixed(1)}°`, 80, 60);
      doc.text(`Estado del Dispositivo: ${impactActive ? 'ALERTA IMPACTO' : 'NOMINAL'}`, 140, 60);

      // Data Table header
      let y = 74;
      doc.setFillColor(30, 41, 59);
      doc.rect(14, y, 182, 7.5, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.text('ID', 17, y + 5);
      doc.text('HORA', 30, y + 5);
      doc.text('BETA (°)', 58, y + 5);
      doc.text('GAMMA (°)', 84, y + 5);
      doc.text('ALPHA (°)', 110, y + 5);
      doc.text('G-FORCE', 136, y + 5);
      doc.text('ESTAB.', 160, y + 5);
      doc.text('ESTADO', 178, y + 5);

      y += 7.5;
      doc.setFont('helvetica', 'normal');

      // Table records (supports multiple pages)
      points.forEach((p, idx) => {
        if (y > 274) {
          doc.addPage();
          y = 15;
          doc.setFillColor(30, 41, 59);
          doc.rect(14, y, 182, 7.5, 'F');
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(7.5);
          doc.setFont('helvetica', 'bold');
          doc.text('ID', 17, y + 5);
          doc.text('HORA', 30, y + 5);
          doc.text('BETA (°)', 58, y + 5);
          doc.text('GAMMA (°)', 84, y + 5);
          doc.text('ALPHA (°)', 110, y + 5);
          doc.text('G-FORCE', 136, y + 5);
          doc.text('ESTAB.', 160, y + 5);
          doc.text('ESTADO', 178, y + 5);
          y += 7.5;
          doc.setFont('helvetica', 'normal');
        }

        const isEven = idx % 2 === 0;
        if (p.isAnomaly) {
          doc.setFillColor(254, 242, 242);
          doc.rect(14, y, 182, 5.5, 'F');
          doc.setTextColor(185, 28, 28);
        } else {
          if (isEven) {
            doc.setFillColor(248, 250, 252);
            doc.rect(14, y, 182, 5.5, 'F');
          }
          doc.setTextColor(51, 65, 85);
        }

        doc.setFontSize(7);
        doc.text(String(p.id), 17, y + 3.8);
        doc.text(p.time, 30, y + 3.8);
        doc.text(`${p.beta}°`, 58, y + 3.8);
        doc.text(`${p.gamma}°`, 84, y + 3.8);
        doc.text(`${p.alpha}°`, 110, y + 3.8);
        doc.text(`${p.gForce.toFixed(2)} G`, 136, y + 3.8);
        doc.text(`${p.stability}%`, 160, y + 3.8);
        doc.text(p.isAnomaly ? 'ALERTA' : 'NORMAL', 178, y + 3.8);

        y += 5.5;
      });

      // Footer
      doc.setTextColor(148, 163, 184);
      doc.setFontSize(6.5);
      doc.text('Certificación Biométrica y Telemetría Animal ApacheID Second Bit © | Confidencial', 14, 290);

      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      doc.save(`centinela_telemetria_${timestamp}.pdf`);

      setExportFeedback(`PDF exportado (${points.length} muestras)`);
      setTimeout(() => setExportFeedback(null), 3000);
    } catch (err: any) {
      console.error('Error generando PDF:', err);
      setExportFeedback('Error al generar archivo PDF');
      setTimeout(() => setExportFeedback(null), 3000);
    }
  };

  return (
    <div
      id="dashboard-telemetry-container"
      className="bg-[#111111] border border-white/10 rounded-2xl p-6 relative overflow-hidden shadow-2xl space-y-6"
    >
      {/* Background HUD accents */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:20px_20px] pointer-events-none" />

      {/* Header bar */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
              impactActive
                ? 'bg-red-500/20 border-red-500/50 text-red-400 animate-pulse'
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
            }`}
          >
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white tracking-wide">
                TELEMETRÍA CENTINELA 2BITS
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/50">
                RECHARTS ENGINE
              </span>
            </div>
            <p className="text-xs text-white/50 font-mono flex items-center gap-2 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-ping" />
              Muestreo en tiempo real: 2.5 Hz (sliding buffer 25 ticks)
            </p>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex flex-wrap items-center gap-2">
          {exportFeedback && (
            <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 animate-fade-in flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              {exportFeedback}
            </span>
          )}

          {/* Export CSV button */}
          <button
            id="btn-telemetry-export-csv"
            onClick={exportCSV}
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-emerald-500/10 border border-white/10 hover:border-emerald-500/30 text-white/70 hover:text-emerald-300 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
            title="Exportar métricas de telemetría a formato CSV para Excel/Python"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>CSV</span>
          </button>

          {/* Export PDF button */}
          <button
            id="btn-telemetry-export-pdf"
            onClick={exportPDF}
            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 text-white/70 hover:text-cyan-300 text-xs font-mono flex items-center gap-1.5 transition-all cursor-pointer"
            title="Exportar informe formal de telemetría y biometría en formato PDF"
          >
            <FileText className="w-3.5 h-3.5 text-cyan-400" />
            <span>PDF</span>
          </button>

          <div className="h-4 w-[1px] bg-white/10 mx-0.5" />

          <button
            id="btn-telemetry-toggle-pause"
            onClick={() => setIsPaused(!isPaused)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
              isPaused
                ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
            }`}
            title={isPaused ? 'Reanudar flujo' : 'Pausar flujo'}
          >
            {isPaused ? <Play className="w-3.5 h-3.5 text-amber-400" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isPaused ? 'REANUDAR' : 'PAUSAR'}</span>
          </button>

          <button
            id="btn-telemetry-clear"
            onClick={clearHistory}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
            title="Limpiar buffer de telemetría"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Real-time Connected Users Banner */}
      <div
        id="dashboard-connected-users-banner"
        className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden shadow-inner"
      >
        <div className="flex items-center gap-3.5">
          <div className="relative">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5 animate-ping" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                EN VIVO • RED DISTRIBUIDA
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black font-mono text-white tracking-tight">
                {connectedUsers}
              </span>
              <span className="text-xs font-semibold text-emerald-300">
                usuarios / operadores conectados en tiempo real
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-white/60">
          {connectedRegions.map((reg, idx) => (
            <span key={idx} className="bg-black/50 border border-white/10 px-2.5 py-1 rounded-lg">
              {reg.name}: <strong className="text-emerald-400 font-bold">{reg.count}</strong>
            </span>
          ))}
        </div>
      </div>

      {/* Instantaneous KPI Quick Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative z-10">
        <div className="bg-black/50 border border-white/5 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase">G-Force Estimada</div>
          <div className="text-xl font-bold font-mono text-white mt-0.5 flex items-baseline gap-1">
            <span
              className={
                currentGForce > 2.2
                  ? 'text-red-400'
                  : currentGForce > 1.5
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }
            >
              {currentGForce.toFixed(2)}
            </span>
            <span className="text-[10px] text-white/30 font-normal">G (Max: {maxGRecorded.toFixed(2)}G)</span>
          </div>
        </div>

        <div className="bg-black/50 border border-white/5 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase">Índice Estabilidad</div>
          <div className="text-xl font-bold font-mono text-white mt-0.5 flex items-baseline gap-1">
            <span
              className={
                currentStability < 40
                  ? 'text-red-400'
                  : currentStability < 70
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }
            >
              {currentStability}%
            </span>
            <span className="text-[10px] text-white/30 font-normal">(Avg: {avgStability}%)</span>
          </div>
        </div>

        <div className="bg-black/50 border border-white/5 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase">Vector Inercial</div>
          <div className="text-xl font-bold font-mono text-white mt-0.5 flex items-baseline gap-1">
            <span className={vectorMagnitude > 70 ? 'text-red-400' : 'text-white'}>
              {vectorMagnitude.toFixed(1)}°
            </span>
            <span className="text-[10px] text-white/30 font-normal">
              {vectorMagnitude > 70 ? 'Límite Crítico' : 'Nominal'}
            </span>
          </div>
        </div>

        <div className="bg-black/50 border border-white/5 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase">Alertas Registradas</div>
          <div className="text-xl font-bold font-mono text-white mt-0.5 flex items-baseline gap-1">
            <span className={anomaliesCount > 0 ? 'text-red-400' : 'text-emerald-400'}>
              {anomaliesCount}
            </span>
            <span className="text-[10px] text-white/30 font-normal">disparadas</span>
          </div>
        </div>
      </div>

      {/* Chart View Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3 pt-2 relative z-10">
        <div className="flex items-center gap-1.5 p-1 bg-black/60 border border-white/10 rounded-xl">
          <button
            id="tab-chart-triaxial"
            onClick={() => setActiveTab('triaxial')}
            className={`px-3 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeTab === 'triaxial'
                ? 'bg-emerald-500 text-black font-bold'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Inclinación Triaxial (° Beta / Gamma)
          </button>
          <button
            id="tab-chart-gforce"
            onClick={() => setActiveTab('gforce')}
            className={`px-3 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeTab === 'gforce'
                ? 'bg-emerald-500 text-black font-bold'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Vector de Carga Gravitacional (G)
          </button>
          <button
            id="tab-chart-stability"
            onClick={() => setActiveTab('stability')}
            className={`px-3 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
              activeTab === 'stability'
                ? 'bg-emerald-500 text-black font-bold'
                : 'text-white/60 hover:text-white'
            }`}
          >
            Curva de Estabilidad (%)
          </button>
        </div>

        {/* Threshold indicator legend */}
        <div className="flex items-center gap-4 text-[11px] font-mono text-white/50">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-red-500 inline-block" />
            <span>Umbral Crítico (±70°)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-0.5 bg-emerald-400 inline-block" />
            <span>Rango Nominal</span>
          </div>
        </div>
      </div>

      {/* Main Recharts Visualization Canvas */}
      <div className="h-64 sm:h-72 w-full pt-2 relative z-10">
        {dataStream.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-white/40 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin text-emerald-400" />
            <span className="text-xs font-mono">Sincronizando bus inercial...</span>
          </div>
        ) : activeTab === 'triaxial' ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dataStream} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="betaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="gammaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis
                dataKey="time"
                stroke="#ffffff30"
                tick={{ fontSize: 10, fill: '#ffffff50', fontFamily: 'monospace' }}
              />
              <YAxis
                domain={[-90, 90]}
                stroke="#ffffff30"
                tick={{ fontSize: 10, fill: '#ffffff50', fontFamily: 'monospace' }}
                unit="°"
              />
              <Tooltip content={<CustomTooltip />} />
              {/* Critical threshold reference lines */}
              <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="4 4" label={{ value: '+70° ALERTA', fill: '#ef4444', fontSize: 9, position: 'insideTopRight' }} />
              <ReferenceLine y={-70} stroke="#ef4444" strokeDasharray="4 4" label={{ value: '-70° ALERTA', fill: '#ef4444', fontSize: 9, position: 'insideBottomRight' }} />
              <ReferenceLine y={0} stroke="#ffffff20" />
              <Area
                type="monotone"
                dataKey="beta"
                name="Eje X (Beta / Pitch)"
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#betaGradient)"
                unit="°"
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="gamma"
                name="Eje Y (Gamma / Roll)"
                stroke="#3b82f6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#gammaGradient)"
                unit="°"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : activeTab === 'gforce' ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dataStream} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis
                dataKey="time"
                stroke="#ffffff30"
                tick={{ fontSize: 10, fill: '#ffffff50', fontFamily: 'monospace' }}
              />
              <YAxis
                domain={[0, 4.5]}
                stroke="#ffffff30"
                tick={{ fontSize: 10, fill: '#ffffff50', fontFamily: 'monospace' }}
                unit="G"
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={2.0} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: '2.0G IMPACTO', fill: '#f59e0b', fontSize: 9 }} />
              <Bar
                dataKey="gForce"
                name="Aceleración Inercial"
                fill="#10b981"
                unit=" G"
                radius={[4, 4, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dataStream} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
              <XAxis
                dataKey="time"
                stroke="#ffffff30"
                tick={{ fontSize: 10, fill: '#ffffff50', fontFamily: 'monospace' }}
              />
              <YAxis
                domain={[0, 100]}
                stroke="#ffffff30"
                tick={{ fontSize: 10, fill: '#ffffff50', fontFamily: 'monospace' }}
                unit="%"
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={40} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'ESTABILIDAD CRÍTICA', fill: '#ef4444', fontSize: 9 }} />
              <Line
                type="monotone"
                dataKey="stability"
                name="Estabilidad Operativa"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={false}
                unit="%"
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Live Event Stream Ticker */}
      <div className="pt-3 border-t border-white/5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 text-white/50">
          <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>ESTADO DEL BUS:</span>
          <span
            className={`font-bold uppercase ${
              impactActive
                ? 'text-red-400'
                : vectorMagnitude > 45
                ? 'text-amber-400'
                : 'text-emerald-400'
            }`}
          >
            {impactActive
              ? `ALERTA DE IMPACTO (${countdown ?? 10}s)`
              : vectorMagnitude > 45
              ? 'ALTA INCLINACIÓN DETECTADA'
              : 'TRANSMISIÓN INERCIAL NOMINAL'}
          </span>
        </div>

        <div className="text-[11px] text-white/40">
          Muestras procesadas: <span className="text-white font-mono">{sampleCounterRef.current}</span>
        </div>
      </div>
    </div>
  );
}
