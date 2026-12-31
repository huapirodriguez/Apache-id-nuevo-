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
          hasNewIncrement ? 'text-emerald-700' : 'text-slate-600'
        } ${className}`}
        title={
          connectionState === 'live'
            ? 'Escaneos realizados en la comunidad'
            : 'Reconectando...'
        }
      >
        <Scan className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span className="font-semibold text-slate-900">{totalScans.toLocaleString()}</span>
      </div>
    );
  }

  return (
    <div
      id="header-global-counter"
      className={`flex items-center gap-1.5 px-2 py-1 text-xs tabular-nums select-none whitespace-nowrap shrink-0 transition-colors duration-300 ${className}`}
      title="Total de escaneos realizados en ApacheID"
    >
      <Scan className={`w-3.5 h-3.5 shrink-0 ${hasNewIncrement ? 'text-emerald-700' : 'text-emerald-600'}`} />
      <span className="text-slate-500">Escaneos</span>
      <span className={`font-semibold font-mono ${hasNewIncrement ? 'text-emerald-700' : 'text-slate-900'}`}>
        {totalScans.toLocaleString()}
      </span>
    </div>
  );
}
