import React, { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AppUpdateState,
  applyAppUpdate,
  checkServerAppVersion,
  subscribeToAppUpdate
} from '../services/appUpdateService';

export const AppUpdateBanner: React.FC = () => {
  const [updateState, setUpdateState] = useState<AppUpdateState>({
    available: false,
    latestVersion: null,
    title: 'Nueva versión disponible',
    message: 'Actualizá ApacheID para usar el escáner más rápido y la interfaz más simple.',
    isUpdating: false
  });
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeToAppUpdate((next) => {
      setUpdateState(next);
    });

    // Check server version immediately and whenever the user returns to the app
    checkServerAppVersion();
    const interval = window.setInterval(() => {
      checkServerAppVersion();
    }, 60000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkServerAppVersion();
      }
    };
    const handleOnline = () => {
      checkServerAppVersion();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);

    return () => {
      unsub();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const currentKey = updateState.latestVersion || 'sw-update';
  const visible = updateState.available && dismissedKey !== currentKey;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          id="app-update-banner"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md bg-[#0F141D] border border-emerald-500/50 rounded-2xl p-4 shadow-2xl shadow-black/60"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <RefreshCw className={`w-4 h-4 ${updateState.isUpdating ? 'animate-spin' : ''}`} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-bold text-white leading-tight">
                  {updateState.title}
                </h3>
                {!updateState.isUpdating && (
                  <button
                    type="button"
                    aria-label="Cerrar aviso de actualización"
                    onClick={() => setDismissedKey(currentKey)}
                    className="p-1 -m-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {updateState.message}
              </p>

              <div className="mt-3 flex items-center gap-2">
                <button
                  id="btn-app-update-now"
                  type="button"
                  disabled={updateState.isUpdating}
                  onClick={() => {
                    applyAppUpdate();
                  }}
                  className="min-h-[38px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-70 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${updateState.isUpdating ? 'animate-spin' : ''}`} />
                  <span>{updateState.isUpdating ? 'Actualizando...' : 'Actualizar ahora'}</span>
                </button>

                {!updateState.isUpdating && (
                  <button
                    id="btn-app-update-later"
                    type="button"
                    onClick={() => setDismissedKey(currentKey)}
                    className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                  >
                    Más tarde
                  </button>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
