import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  Zap,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  Smartphone,
  ImageDown,
  X,
  Scan,
  Shield,
  TriangleAlert
} from 'lucide-react';
import CentinelaView from './components/CentinelaView';
import VisionView from './components/VisionView';
import RecommendationsView from './components/RecommendationsView';
import MyAnimalsView from './components/MyAnimalsView';
import AuthModal from './components/AuthModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ShareButton } from './components/ShareButton';
import { HeaderGlobalCounter } from './components/HeaderGlobalCounter';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ActiveTab } from './types';
import { registerFcmServiceWorker, subscribeToForegroundFcm } from './services/fcmService';
import { useRealtimeStream } from './hooks/useRealtimeStream';

const HeaderGoogleIcon = () => (
  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.15z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
    />
  </svg>
);

function AppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === '2bits' || tabParam === 'my-animals' || tabParam === 'apacheid') {
        return tabParam;
      }
    } catch {
      // Fallback
    }
    return 'apacheid';
  });
  const [isPlayStoreModalOpen, setIsPlayStoreModalOpen] = useState(false);
  const { user, isAuthenticated, logout, openAuthModal, registeredAnimals } = useAuth();
  const { liveAlerts } = useRealtimeStream();
  const [dismissedAlertId, setDismissedAlertId] = useState<string | null>(null);
  const [foregroundPushToast, setForegroundPushToast] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    registerFcmServiceWorker().catch(() => {});

    let unsubFcm = () => {};
    subscribeToForegroundFcm((payload) => {
      const title = payload?.notification?.title || payload?.data?.title || 'Alerta Crítica Centinela';
      const body = payload?.notification?.body || payload?.data?.body || 'Anomalía detectada en telemetría.';
      setForegroundPushToast({ title, body });
    }).then((unsub) => {
      unsubFcm = unsub;
    });

    const swNavListener = (event: MessageEvent) => {
      if (event.data?.type === 'NAVIGATE_CENTINELA') {
        setActiveTab('2bits');
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', swNavListener);
    }

    return () => {
      unsubFcm();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', swNavListener);
      }
    };
  }, []);

  const latestCriticalAlert = liveAlerts.find(
    (a) => a.severity === 'critical' && a.id !== dismissedAlertId
  );

  return (
    <div className="min-h-screen bg-[#07090E] text-slate-100 font-sans selection:bg-emerald-500/30 flex flex-col">
      {/* Crisp 3-Zone Top Header */}
      <header className="border-b border-slate-800/90 bg-[#07090E]/95 sticky top-0 z-40 safe-area-header pb-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 bg-emerald-500 rounded-lg flex items-center justify-center shrink-0">
              <Zap className="text-slate-950 w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap leading-tight">
                ApacheID
              </h1>
              <p className="text-[11px] text-slate-400 truncate hidden sm:block leading-tight">
                Biometría Animal · Second Bit
              </p>
            </div>
          </div>

          {/* Zone 2: Desktop Navigation Segmented Switch */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-1 bg-[#0F141D] rounded-lg p-1 border border-slate-800 shrink-0"
          >
            <button
              id="tab-apacheid"
              type="button"
              onClick={() => setActiveTab('apacheid')}
              className={`min-h-[36px] px-4 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'apacheid'
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Scan className="w-3.5 h-3.5 shrink-0" />
              <span>Escáner</span>
            </button>

            <button
              id="tab-centinela"
              type="button"
              onClick={() => setActiveTab('2bits')}
              className={`min-h-[36px] px-4 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                activeTab === '2bits'
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Centinela</span>
              {latestCriticalAlert && (
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              )}
            </button>

            <button
              id="tab-my-animals"
              type="button"
              onClick={() => setActiveTab('my-animals')}
              className={`min-h-[36px] px-4 rounded-md text-xs font-medium transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                activeTab === 'my-animals'
                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>Mis Animales</span>
              {registeredAnimals.length > 0 && (
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    activeTab === 'my-animals' ? 'text-slate-900 font-bold' : 'text-emerald-400'
                  }`}
                >
                  ({registeredAnimals.length})
                </span>
              )}
            </button>
          </nav>

          {/* Zone 3: Compact Actions & Operator Auth */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="md:hidden">
              <HeaderGlobalCounter compact />
            </div>
            <div className="hidden md:block">
              <HeaderGlobalCounter />
            </div>

            <ShareButton />
            <PWAInstallButton />

            {/* Desktop Auth Control */}
            <div className="hidden md:flex items-center">
              {isAuthenticated ? (
                <div className="flex items-center gap-2 bg-[#0F141D] border border-slate-800 rounded-lg pl-3 pr-1.5 py-1 min-h-[40px]">
                  <div className="flex items-center gap-2 max-w-[160px]">
                    {user.authProvider === 'google' || user.googleEmail ? (
                      <HeaderGoogleIcon />
                    ) : user.phoneNumber ? (
                      <Smartphone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <div className="text-left min-w-0">
                      <div className="text-xs font-semibold text-white leading-tight truncate">
                        {user.name || user.email.split('@')[0]}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono leading-tight truncate">
                        {user.phoneNumber || user.googleEmail || user.email}
                      </div>
                    </div>
                  </div>
                  <button
                    id="btn-logout"
                    type="button"
                    onClick={logout}
                    className="p-2 rounded-md hover:bg-red-500/15 text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
                    title="Cerrar sesión"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  id="btn-open-auth"
                  type="button"
                  onClick={openAuthModal}
                  className="min-h-[40px] px-3.5 rounded-lg bg-[#0F141D] hover:bg-slate-800/80 border border-slate-700 text-slate-100 text-xs font-medium transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <UserIcon className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Acceso Operador</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Offline Status Indicator */}
      <OfflineIndicator />

      {/* Real-Time Critical FCM / SSE Alert Toast Banner */}
      {(foregroundPushToast || (latestCriticalAlert && activeTab !== '2bits')) && (
        <div
          id="centinela-global-alert-banner"
          className="fixed top-20 right-4 z-50 max-w-sm w-[calc(100%-2rem)] bg-[#0F141D] border border-red-500/50 rounded-xl p-3.5 shadow-2xl flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-lg bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 shrink-0 mt-0.5">
            <TriangleAlert className="w-4 h-4 animate-pulse" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-white truncate">
              {foregroundPushToast ? foregroundPushToast.title : latestCriticalAlert?.title}
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">
              {foregroundPushToast ? foregroundPushToast.body : latestCriticalAlert?.description}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('2bits');
                  setForegroundPushToast(null);
                  if (latestCriticalAlert) setDismissedAlertId(latestCriticalAlert.id);
                }}
                className="px-2.5 py-1 rounded-md bg-red-500 hover:bg-red-400 text-slate-950 font-semibold text-[11px] cursor-pointer"
              >
                Abrir Centinela
              </button>
              <button
                type="button"
                onClick={() => {
                  setForegroundPushToast(null);
                  if (latestCriticalAlert) setDismissedAlertId(latestCriticalAlert.id);
                }}
                className="px-2 py-1 rounded-md bg-slate-800 text-slate-300 text-[11px] hover:text-white cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto pt-5 safe-area-main w-full flex-1 flex flex-col">
        <div className="flex-1">
          <AnimatePresence mode="wait">
            {activeTab === '2bits' ? (
              <CentinelaView key="2bits" />
            ) : activeTab === 'apacheid' ? (
              <VisionView key="apacheid" onNavigateTab={(tab) => setActiveTab(tab)} />
            ) : activeTab === 'my-animals' ? (
              <MyAnimalsView
                key="my-animals"
                onNavigateToScanner={() => setActiveTab('apacheid')}
              />
            ) : (
              <RecommendationsView
                key="recommendations"
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Quiet Inline Attribution Footer */}
        <footer className="mt-10 pt-5 pb-4 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 font-mono">
          <span>
            ApacheID · Second Bit © {new Date().getFullYear()} · Propiedad intelectual HUAPI Rodríguez
          </span>
          <a
            href="https://instagram.com/huapirodriguez"
            target="_blank"
            rel="noopener noreferrer"
            className="text-slate-400 hover:text-emerald-400 transition-colors"
          >
            @huapirodriguez
          </a>
        </footer>
      </main>

      {/* Mobile Thumb-Zone Bottom Navigation Bar */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#07090E]/95 border-t border-slate-800 safe-area-footer pt-1.5"
      >
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          <button
            id="mobile-tab-apacheid"
            type="button"
            onClick={() => setActiveTab('apacheid')}
            className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
              activeTab === 'apacheid'
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Scan className="w-4 h-4" />
            <span>Escáner</span>
          </button>

          <button
            id="mobile-tab-centinela"
            type="button"
            onClick={() => setActiveTab('2bits')}
            className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer relative ${
              activeTab === '2bits'
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>Centinela</span>
            {latestCriticalAlert && (
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 absolute top-1.5 right-3 animate-ping" />
            )}
          </button>

          <button
            id="mobile-tab-my-animals"
            type="button"
            onClick={() => setActiveTab('my-animals')}
            className={`min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
              activeTab === 'my-animals'
                ? 'text-emerald-400 bg-emerald-500/10'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span className="tabular-nums truncate max-w-full px-1">
              Animales{registeredAnimals.length > 0 ? ` (${registeredAnimals.length})` : ''}
            </span>
          </button>

          {isAuthenticated ? (
            <button
              id="btn-mobile-logout"
              type="button"
              onClick={logout}
              className="min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-400 hover:text-red-400 transition-colors cursor-pointer"
              title="Cerrar sesión"
            >
              <LogOut className="w-4 h-4" />
              <span>Salir</span>
            </button>
          ) : (
            <button
              id="btn-mobile-login"
              type="button"
              onClick={openAuthModal}
              className="min-h-[46px] rounded-lg flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-emerald-400 hover:bg-emerald-500/10 transition-colors cursor-pointer"
              title="Iniciar sesión"
            >
              <UserIcon className="w-4 h-4" />
              <span>Acceso</span>
            </button>
          )}
        </div>
      </nav>

      {/* Auth Modal */}
      <AuthModal />

      {/* Play Store Assets Modal */}
      <AnimatePresence>
        {isPlayStoreModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-black/80">
            <div className="bg-[#0F141D] border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl relative">
              <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-[#07090E]/70">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <ImageDown className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">
                      Recursos Oficiales de Google Play Store
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      ApacheID · Listos para descargar y subir
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPlayStoreModalOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-slate-300">
                  Descarga estos 2 archivos para subirlos a tu ficha de Google Play Console:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="bg-[#07090E] border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">Gráfico de Funciones</span>
                        <span className="text-[10px] font-mono text-emerald-400 tabular-nums">
                          1024×500
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Banner panorámico obligatorio en Google Play.
                      </p>
                      <div className="aspect-[1024/500] w-full rounded-lg overflow-hidden border border-slate-800 bg-black">
                        <img
                          src="/feature-graphic-1024x500.png"
                          alt="Previsualización 1024x500"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <a
                      href="/feature-graphic-1024x500.png"
                      download="feature-graphic-1024x500.png"
                      className="w-full min-h-[40px] py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ImageDown className="w-4 h-4" />
                      <span>Descargar 1024×500</span>
                    </a>
                  </div>

                  <div className="bg-[#07090E] border border-slate-800 rounded-xl p-3.5 flex flex-col justify-between space-y-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-white">Ícono de la App</span>
                        <span className="text-[10px] font-mono text-cyan-400 tabular-nums">
                          512×512
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Ícono cuadrado en alta definición.
                      </p>
                      <div className="aspect-square w-24 mx-auto rounded-xl overflow-hidden border border-slate-800 bg-black">
                        <img
                          src="/pwa-512x512.png"
                          alt="Previsualización 512x512"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                    <a
                      href="/pwa-512x512.png"
                      download="app-icon-512x512.png"
                      className="w-full min-h-[40px] py-2 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ImageDown className="w-4 h-4" />
                      <span>Descargar 512×512</span>
                    </a>
                  </div>
                </div>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setIsPlayStoreModalOpen(false)}
                    className="min-h-[40px] py-2 px-5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer border border-slate-700"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
