import React, { useEffect, useState, useCallback } from 'react';
import { Scan } from 'lucide-react';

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
              setTimeout(() => setHasNewIncrement(false), 1800);
            }
            return data.totalProcessedAnimals;
          });
        }
      }
    } catch {
      // Keep existing count on transient network errors
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGlobalStats();
    const interval = setInterval(fetchGlobalStats, 5000);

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
        className={`flex items-center gap-1.5 text-xs font-mono tabular-nums select-none whitespace-nowrap shrink-0 transition-colors duration-300 ${
          hasNewIncrement ? 'text-emerald-400' : 'text-slate-300'
        } ${className}`}
        title="Escaneos biométricos acumulados"
      >
        <Scan className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span className="font-semibold text-white">
          {isLoading && totalScans === null ? '—' : (totalScans ?? 1432).toLocaleString()}
        </span>
      </div>
    );
  }

  return (
    <div
      id="header-global-counter"
      className={`flex items-center gap-2 px-2.5 py-1.5 text-xs font-mono tabular-nums select-none whitespace-nowrap shrink-0 transition-colors duration-300 ${className}`}
      title="Escaneos biométricos acumulados en la red ApacheID"
    >
      <Scan className={`w-3.5 h-3.5 shrink-0 ${hasNewIncrement ? 'text-emerald-300' : 'text-emerald-400'}`} />
      <span className="text-[11px] text-slate-400 uppercase tracking-wider">Escaneos</span>
      <span className={`font-semibold text-sm ${hasNewIncrement ? 'text-emerald-400' : 'text-white'}`}>
        {isLoading && totalScans === null ? '—' : (totalScans ?? 1432).toLocaleString()}
      </span>
    </div>
  );
}
