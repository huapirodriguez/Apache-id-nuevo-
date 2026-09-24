import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Terminal,
  TriangleAlert,
  Info,
  CheckCircle2,
  Trash2,
  Copy,
  Check,
  Radio,
  Download,
  Filter,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { CentinelaEvent, EventSeverity } from '../types';

interface EventLogProps {
  events: CentinelaEvent[];
  onClear: () => void;
}

export default function EventLog({ events, onClear }: EventLogProps) {
  const [filter, setFilter] = useState<'all' | EventSeverity>('all');
  const [copied, setCopied] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredEvents = events.filter((evt) => {
    if (filter === 'all') return true;
    return evt.severity === filter;
  });

  const criticalCount = events.filter((e) => e.severity === 'critical').length;
  const warningCount = events.filter((e) => e.severity === 'warning').length;

  const handleCopyLogs = async () => {
    try {
      const text = JSON.stringify(events, null, 2);
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownloadLogs = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(events, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `centinela-eventlog-${new Date().toISOString().slice(0, 19)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const getSeverityBadge = (severity: EventSeverity) => {
    switch (severity) {
      case 'critical':
        return {
          bg: 'bg-red-500/15 border-red-500/40 text-red-400',
          icon: <ShieldAlert className="w-3.5 h-3.5 text-red-400 shrink-0" />,
          label: 'CRÍTICO',
        };
      case 'warning':
        return {
          bg: 'bg-amber-500/15 border-amber-500/40 text-amber-400',
          icon: <TriangleAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />,
          label: 'ALERTA',
        };
      case 'success':
        return {
          bg: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />,
          label: 'ESTABLE',
        };
      case 'info':
      default:
        return {
          bg: 'bg-sky-500/15 border-sky-500/40 text-sky-400',
          icon: <Info className="w-3.5 h-3.5 text-sky-400 shrink-0" />,
          label: 'INFO',
        };
    }
  };

  return (
    <div
      id="centinela-event-log"
      className="bg-black/80 border border-white/10 rounded-2xl p-6 shadow-2xl backdrop-blur-md relative overflow-hidden"
    >
      {/* Decorative accent glow */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400 shadow-inner">
            <Terminal className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold font-mono tracking-wider text-white uppercase">
                EventLog • Agente Centinela
              </h3>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                STREAM VIVO
              </div>
            </div>
            <p className="text-xs text-white/50 font-mono mt-0.5">
              Registro auditado de telemetría inercial, detección de caídas e impactos en tiempo real.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {criticalCount > 0 && (
            <span className="px-2 py-1 rounded-lg bg-red-500/20 border border-red-500/30 text-red-400 font-mono text-[11px] flex items-center gap-1">
              <ShieldAlert className="w-3 h-3" />
              {criticalCount} Críticos
            </span>
          )}

          <button
            id="btn-copy-logs"
            onClick={handleCopyLogs}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Copiar eventos en formato JSON"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado' : 'Copiar'}
          </button>

          <button
            id="btn-export-logs"
            onClick={handleDownloadLogs}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Descargar eventos en archivo JSON"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>

          <button
            id="btn-clear-logs"
            onClick={onClear}
            className="px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Limpiar registro de eventos"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Limpiar
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 pt-4 pb-3 border-b border-white/5 overflow-x-auto text-xs font-mono">
        <Filter className="w-3.5 h-3.5 text-white/40 shrink-0 ml-1" />
        <span className="text-white/40 text-[11px] mr-1">Filtrar:</span>

        <button
          id="filter-all"
          onClick={() => setFilter('all')}
          className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
            filter === 'all'
              ? 'bg-white/15 text-white font-bold border border-white/20'
              : 'text-white/40 hover:text-white/70'
          }`}
        >
          Todos ({events.length})
        </button>

        <button
          id="filter-critical"
          onClick={() => setFilter('critical')}
          className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
            filter === 'critical'
              ? 'bg-red-500/20 text-red-400 font-bold border border-red-500/30'
              : 'text-white/40 hover:text-red-400'
          }`}
        >
          Críticos ({criticalCount})
        </button>

        <button
          id="filter-warning"
          onClick={() => setFilter('warning')}
          className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
            filter === 'warning'
              ? 'bg-amber-500/20 text-amber-400 font-bold border border-amber-500/30'
              : 'text-white/40 hover:text-amber-400'
          }`}
        >
          Alertas ({warningCount})
        </button>

        <button
          id="filter-info"
          onClick={() => setFilter('info')}
          className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
            filter === 'info'
              ? 'bg-sky-500/20 text-sky-400 font-bold border border-sky-500/30'
              : 'text-white/40 hover:text-sky-400'
          }`}
        >
          Info ({events.filter((e) => e.severity === 'info').length})
        </button>

        <button
          id="filter-success"
          onClick={() => setFilter('success')}
          className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
            filter === 'success'
              ? 'bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30'
              : 'text-white/40 hover:text-emerald-400'
          }`}
        >
          Estable ({events.filter((e) => e.severity === 'success').length})
        </button>
      </div>

      {/* Events Stream List */}
      <div className="mt-3 max-h-80 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
        {filteredEvents.length === 0 ? (
          <div className="py-12 text-center text-white/30 font-mono text-xs flex flex-col items-center justify-center gap-2">
            <Radio className="w-6 h-6 text-white/20 animate-pulse" />
            No hay eventos registrados en este momento para el filtro seleccionado.
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {filteredEvents.map((evt) => {
              const badge = getSeverityBadge(evt.severity);
              const isExpanded = expandedId === evt.id;

              return (
                <motion.div
                  key={evt.id}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  layout
                  className={`p-3 rounded-xl border transition-colors ${
                    evt.severity === 'critical'
                      ? 'bg-red-500/5 hover:bg-red-500/10 border-red-500/20'
                      : evt.severity === 'warning'
                      ? 'bg-amber-500/5 hover:bg-amber-500/10 border-amber-500/20'
                      : 'bg-white/[0.02] hover:bg-white/[0.05] border-white/5'
                  }`}
                >
                  <div
                    className="flex items-start justify-between gap-3 cursor-pointer select-none"
                    onClick={() => setExpandedId(isExpanded ? null : evt.id)}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 mt-0.5 ${badge.bg}`}
                      >
                        {badge.icon}
                        <span>{badge.label}</span>
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-white font-mono truncate">
                            {evt.title}
                          </span>
                          <span className="text-[11px] text-white/40 font-mono">
                            {evt.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-white/60 font-sans mt-0.5 leading-relaxed">
                          {evt.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-0.5 text-white/30 hover:text-white/60">
                      {evt.telemetry && (
                        <span className="text-[10px] font-mono text-emerald-400/80 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 hidden sm:inline-block">
                          Z:{evt.telemetry.alpha.toFixed(0)}° X:{evt.telemetry.beta.toFixed(0)}° Y:{evt.telemetry.gamma.toFixed(0)}°
                        </span>
                      )}
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </div>
                  </div>

                  {/* Expanded Telemetry Snapshot Details */}
                  {isExpanded && evt.telemetry && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-3 pt-3 border-t border-white/10 grid grid-cols-3 gap-2 font-mono text-center text-xs"
                    >
                      <div className="bg-black/60 p-2 rounded-lg border border-white/5">
                        <span className="text-[10px] text-white/40 block">ALPHA (Z-AXIS)</span>
                        <span className="text-white font-bold">{evt.telemetry.alpha.toFixed(2)}°</span>
                      </div>
                      <div className="bg-black/60 p-2 rounded-lg border border-white/5">
                        <span className="text-[10px] text-white/40 block">BETA (X-AXIS)</span>
                        <span className={`font-bold ${Math.abs(evt.telemetry.beta) > 70 ? 'text-red-400' : 'text-white'}`}>
                          {evt.telemetry.beta.toFixed(2)}°
                        </span>
                      </div>
                      <div className="bg-black/60 p-2 rounded-lg border border-white/5">
                        <span className="text-[10px] text-white/40 block">GAMMA (Y-AXIS)</span>
                        <span className={`font-bold ${Math.abs(evt.telemetry.gamma) > 70 ? 'text-red-400' : 'text-white'}`}>
                          {evt.telemetry.gamma.toFixed(2)}°
                        </span>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Terminal Footer status */}
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] font-mono text-white/40">
        <div className="flex items-center gap-1.5">
          <span className="text-emerald-400">●</span>
          <span>Centinela Engine v2.4 Active</span>
        </div>
        <span>Total registrados: {events.length}</span>
      </div>
    </div>
  );
}
