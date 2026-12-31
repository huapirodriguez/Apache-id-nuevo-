import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      id="pwa-offline-indicator"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-50 text-amber-900 px-3.5 py-2 text-xs font-semibold border border-amber-300 shadow-sm"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
      <span>Sin conexión — Mostrando datos guardados</span>
    </div>
  );
};
