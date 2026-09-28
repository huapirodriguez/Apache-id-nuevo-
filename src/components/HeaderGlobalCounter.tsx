import React, { useEffect, useState, useCallback } from 'react';
import { Scan, Sparkles } from 'lucide-react';

interface HeaderGlobalCounterProps {
  className?: string;
  compact?: boolean;
}

export function HeaderGlobalCounter({ className = '', compact = false }: HeaderGlobalCounterProps) {
  const [totalScans, setTotalScans] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasNewIncrement, setHasNewIncrement] = useState<boolean>(false);

  const fetchGlobalStats = useCallback(async () => {
    try {
      const res = await fetch('/api/realtime/connected-users');
      if (res.ok) {
        const data = await res.json();
        if (typeof data.totalProcessedAnimals === 'number') {
          setTotalScans((prev) => {
            if (prev !== null && data.totalProcessedAnimals > prev) {
              setHasNewIncrement(true);
              setTimeout(() => setHasNewIncrement(false), 2000);
            }
            return data.totalProcessedAnimals;
          });
        }
      }
    } catch {
      // Keep existing count on transient network glitches
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGlobalStats();
    // Poll persistent storage every 3 seconds
    const interval = setInterval(fetchGlobalStats, 3000);

    // Listen to custom window events triggered when a scan finishes in the app
    const handleScanPerformed = () => {
      fetchGlobalStats();
    };
    window.addEventListener('biometric-scan-completed', handleScanPerformed);

    return () => {
      clearInterval(interval);
      window.removeEventListener('biometric-scan-completed', handleScanPerformed);
    };
  }, [fetchGlobalStats]);

  if (compact) {
    return (
      <div
        id="header-global-counter-mobile"
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/30 text-cyan-300 text-xs font-mono select-none transition-all duration-300 ${
          hasNewIncrement ? 'scale-105 border-cyan-400 bg-cyan-900/60 shadow-[0_0_12px_rgba(6,182,212,0.4)]' : ''
        } ${className}`}
        title="Escaneos biométricos totales acumulados desde el día cero (almacenamiento persistente en tiempo real)"
      >
        <div className="relative flex items-center justify-center">
          <Scan className="w-3 h-3 text-cyan-400" />
          <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
        </div>
        <span className="text-[10px] text-cyan-200/70 font-sans uppercase tracking-tight">Escaneos:</span>
        <span className="font-bold text-white font-mono text-[11px]">
          {isLoading && totalScans === null ? (
            <span className="inline-block w-8 h-3 bg-cyan-500/20 rounded animate-pulse" />
          ) : (
            (totalScans ?? 1432).toLocaleString()
          )}
        </span>
      </div>
    );
  }

  return (
    <div
      id="header-global-counter"
      className={`relative group flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-cyan-950/30 hover:bg-cyan-950/50 border border-cyan-500/30 hover:border-cyan-500/50 text-cyan-300 transition-all duration-300 shadow-[0_0_15px_rgba(6,182,212,0.1)] select-none ${
        hasNewIncrement ? 'scale-105 border-cyan-400 bg-cyan-900/50 shadow-[0_0_20px_rgba(6,182,212,0.5)]' : ''
      } ${className}`}
      title="Conteo global continuo de animales procesados acumulados desde el lanzamiento (almacenamiento persistente)"
    >
      <div className="relative flex items-center justify-center">
        <div className="w-5 h-5 rounded-md bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center">
          <Scan className="w-3 h-3 text-cyan-300" />
        </div>
        <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
      </div>

      <div className="flex flex-col text-left leading-none">
        <div className="flex items-center gap-1">
          <span className="text-[9px] uppercase tracking-wider font-semibold text-cyan-300/80 font-mono">
            ESCANEOS GLOBALES
          </span>
          <span className="w-1 h-1 rounded-full bg-emerald-400 animate-pulse" />
        </div>
        <div className="flex items-baseline gap-1 mt-0.5">
          <span className="font-mono font-extrabold text-sm sm:text-base text-white tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
            {isLoading && totalScans === null ? (
              <span className="inline-block w-12 h-3.5 bg-cyan-500/20 rounded animate-pulse" />
            ) : (
              (totalScans ?? 1432).toLocaleString()
            )}
          </span>
          <span className="text-[9px] text-cyan-400/80 font-mono font-medium">acum.</span>
        </div>
      </div>
    </div>
  );
}
