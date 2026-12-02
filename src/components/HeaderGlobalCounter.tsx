import React, { useEffect, useRef, useState } from 'react';
import { Scan } from 'lucide-react';
import { useRealtimeStream } from '../hooks/useRealtimeStream';

interface HeaderGlobalCounterProps {
  className?: string;
  compact?: boolean;
}

export function HeaderGlobalCounter({ className = '', compact = false }: HeaderGlobalCounterProps) {
  const { telemetry, connectionState } = useRealtimeStream();
  const totalScans = telemetry.totalProcessedAnimals;
  const [hasNewIncrement, setHasNewIncrement] = useState<boolean>(false);
  const prevCountRef = useRef<number | null>(null);

  useEffect(() => {
    if (prevCountRef.current !== null && totalScans > prevCountRef.current) {
      setHasNewIncrement(true);
      const timer = setTimeout(() => setHasNewIncrement(false), 1800);
      prevCountRef.current = totalScans;
      return () => clearTimeout(timer);
    }
    prevCountRef.current = totalScans;
  }, [totalScans]);

  if (compact) {
    return (
      <div
        id="header-global-counter-mobile"
        className={`flex items-center gap-1.5 text-xs font-mono tabular-nums select-none whitespace-nowrap shrink-0 transition-colors duration-300 ${
          hasNewIncrement ? 'text-emerald-400' : 'text-slate-300'
        } ${className}`}
        title={
          connectionState === 'live'
            ? 'Escaneos biométricos sincronizados en tiempo real'
            : 'Reconectando stream en tiempo real'
        }
      >
        <Scan className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span className="font-semibold text-white">{totalScans.toLocaleString()}</span>
      </div>
    );
  }

  return (
    <div
      id="header-global-counter"
      className={`flex items-center gap-2 px-2.5 py-1.5 text-xs font-mono tabular-nums select-none whitespace-nowrap shrink-0 transition-colors duration-300 ${className}`}
      title="Escaneos biométricos sincronizados en tiempo real en la red ApacheID"
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          connectionState === 'live' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-ping'
        }`}
      />
      <Scan className={`w-3.5 h-3.5 shrink-0 ${hasNewIncrement ? 'text-emerald-300' : 'text-emerald-400'}`} />
      <span className="text-[11px] text-slate-400 uppercase tracking-wider">Escaneos</span>
      <span className={`font-semibold text-sm ${hasNewIncrement ? 'text-emerald-400' : 'text-white'}`}>
        {totalScans.toLocaleString()}
      </span>
    </div>
  );
}
