import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Sun,
  Maximize2,
  Smile,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  X,
  Scan,
  Camera,
  Activity,
  Zap,
  ArrowRight
} from 'lucide-react';

export interface ScannerGuideProps {
  isOpen: boolean;
  onClose: () => void;
  onStartBankingScan?: () => void;
  currentStep?: 'lighting' | 'framing' | 'stability' | 'liveness';
  isAutoActive?: boolean;
}

export function ScannerGuide({
  isOpen,
  onClose,
  onStartBankingScan,
  currentStep = 'framing',
  isAutoActive = false
}: ScannerGuideProps) {
  const [activeTipIndex, setActiveTipIndex] = useState(0);

  const TIPS = [
    {
      id: 'oval-framing',
      title: 'Centrado en Óvalo Biométrico (Face ID)',
      badge: 'Paso 1: Encuadre Óptico',
      icon: Maximize2,
      color: 'emerald',
      description:
        'Ubica la cara del animal dentro del óvalo holográfico hasta que el contorno cambie de ámbar a esmeralda radiante.',
      detail: 'Alinea los ojos en la línea superior punteada y la trufa (nariz) en la cruz central.'
    },
    {
      id: 'lighting',
      title: 'Iluminación Frontal Difusa',
      badge: 'Paso 2: Exposición',
      icon: Sun,
      color: 'amber',
      description:
        'Evita contraluces intensos detrás del animal. La luz homogénea permite al sensor captar la pigmentación única de la trufa.',
      detail: 'El motor compensa automáticamente micro-variaciones de brillo mediante calibración adaptativa.'
    },
    {
      id: 'liveness',
      title: 'Prueba de Vida y Calma (Liveness Test)',
      badge: 'Paso 3: Detección Activa',
      icon: Activity,
      color: 'cyan',
      description:
        'Mantén el sensor estable durante 2 segundos. El sistema evalúa micro-movimientos involuntarios para validar autenticidad física.',
      detail: 'El anillo biométrico 3D se completará progresivamente al 100% de manera automática.'
    }
  ];

  // Rotate through tips automatically when open
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setActiveTipIndex((prev) => (prev + 1) % TIPS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [isOpen, TIPS.length]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      >
        <motion.div
          initial={{ scale: 0.92, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.92, y: 20 }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="relative w-full max-w-lg bg-zinc-950 border border-emerald-500/30 rounded-3xl p-6 sm:p-7 shadow-[0_0_50px_rgba(16,185,129,0.2)] overflow-hidden"
        >
          {/* Cybernetic background aesthetic */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full text-white/50 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Cerrar Guía"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Header */}
          <div className="flex items-center gap-3 mb-5">
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-cyan-400 p-0.5 shadow-lg shadow-emerald-500/30">
                <div className="w-full h-full bg-zinc-950 rounded-[14px] flex items-center justify-center">
                  <Scan className="w-6 h-6 text-emerald-400 animate-pulse" />
                </div>
              </div>
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-400 rounded-full border-2 border-zinc-950 animate-ping" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  ESTÁNDAR BANCARIO PRO
                </span>
                <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded">
                  FACE ID 3D
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-white tracking-tight mt-0.5">
                Guía de Escaneo Biométrico Facial
              </h2>
            </div>
          </div>

          {/* Interactive Visual Hologram Simulator */}
          <div className="relative aspect-[16/9] w-full bg-black/60 rounded-2xl border border-white/10 overflow-hidden mb-6 flex items-center justify-center">
            {/* Background grid */}
            <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px] opacity-15" />

            {/* Banking Face ID Oval Wireframe simulation */}
            <div className="relative w-36 h-48 rounded-[50%] border-2 border-dashed border-emerald-400/60 flex flex-col items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.3)] animate-pulse">
              {/* Eye level guide */}
              <div className="absolute top-14 w-full flex justify-between px-6">
                <div className="w-4 h-4 rounded-full border border-cyan-400/80 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                </div>
                <div className="w-4 h-4 rounded-full border border-cyan-400/80 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                </div>
              </div>

              {/* Nose / Rhinarium reticle */}
              <div className="absolute top-24 w-5 h-5 rounded-full border-2 border-emerald-400/80 flex items-center justify-center">
                <div className="w-1 h-1 rounded-full bg-emerald-400" />
              </div>

              {/* Status pill in simulation */}
              <div className="absolute bottom-4 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-mono px-2 py-0.5 rounded-full">
                Sujeto Identificado • 98.4%
              </div>
            </div>

            {/* Corner cyber ticks */}
            <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-emerald-400" />
            <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-emerald-400" />
            <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-emerald-400" />
            <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-emerald-400" />
          </div>

          {/* Tips Carousel Navigation */}
          <div className="space-y-4 mb-6">
            <div className="flex items-center justify-between text-xs font-mono text-white/50 border-b border-white/10 pb-2">
              <span>REGLAS CRÍTICAS DE PRECISIÓN</span>
              <span>{activeTipIndex + 1} de {TIPS.length}</span>
            </div>

            {/* Active tip card */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 relative overflow-hidden transition-all">
              <div className="flex items-start gap-3.5">
                {(() => {
                  const CurrentIcon = TIPS[activeTipIndex].icon;
                  return (
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                      <CurrentIcon className="w-5 h-5" />
                    </div>
                  );
                })()}

                <div className="space-y-1">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-400">
                    {TIPS[activeTipIndex].badge}
                  </span>
                  <h3 className="text-sm font-bold text-white">
                    {TIPS[activeTipIndex].title}
                  </h3>
                  <p className="text-xs text-white/70 leading-relaxed">
                    {TIPS[activeTipIndex].description}
                  </p>
                  <p className="text-[11px] text-cyan-300/80 font-mono pt-1">
                    💡 {TIPS[activeTipIndex].detail}
                  </p>
                </div>
              </div>
            </div>

            {/* Step Indicators */}
            <div className="flex gap-2">
              {TIPS.map((tip, idx) => (
                <button
                  key={tip.id}
                  onClick={() => setActiveTipIndex(idx)}
                  className={`h-1.5 flex-1 rounded-full transition-all cursor-pointer ${
                    activeTipIndex === idx
                      ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                      : 'bg-white/20 hover:bg-white/30'
                  }`}
                  aria-label={`Ver regla ${idx + 1}`}
                />
              ))}
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => {
                onClose();
                if (onStartBankingScan) onStartBankingScan();
              }}
              className="flex-1 py-3 px-5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-black font-bold text-xs sm:text-sm tracking-tight flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition-transform"
            >
              <Camera className="w-4 h-4" />
              <span>ACTIVAR MODO FACE ID BANCARIO</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onClose}
              className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-mono text-xs border border-white/10 cursor-pointer transition-colors"
            >
              Entendido
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
export default ScannerGuide;
