import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Zap, Sparkles, User as UserIcon, LogOut, ShieldCheck, LogIn, Smartphone } from 'lucide-react';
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

const HeaderGoogleIcon = () => (
  <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24">
    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.33 24 12 24z" />
    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.15 0 9.92 0 12s.45 3.85 1.24 5.42l4.04-3.15z" />
    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
  </svg>
);

function AppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('apacheid');
  const { user, isAuthenticated, logout, openAuthModal, registeredAnimals } = useAuth();

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-[#e0e0e0] font-sans selection:bg-emerald-500/30 flex flex-col">
      {/* Header Bar */}
      <header className="border-b border-white/10 px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 bg-black/50 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center shadow-lg shadow-emerald-500/20 shrink-0">
              <Zap className="text-black w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tighter text-white flex items-center gap-1.5">
                SECOND BIT
                <span className="text-emerald-500 text-xs font-mono bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                  APACHEID
                </span>
                <span className="text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-1.5 py-0.5 rounded shadow-sm">
                  v2.0
                </span>
              </h1>
              <p className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-medium">
                Identificación Biométrica de Animales y Cruzas
              </p>
            </div>
          </div>

          {/* Mobile Auth, Install and Global Counter Buttons */}
          <div className="md:hidden flex items-center gap-2">
            <HeaderGlobalCounter compact />
            <ShareButton />
            <PWAInstallButton />
            {isAuthenticated ? (
              <button
                id="btn-mobile-logout"
                onClick={logout}
                className="p-2 rounded-lg bg-white/5 border border-white/10 text-white/60 hover:text-white"
                title="Cerrar sesión"
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                id="btn-mobile-login"
                onClick={openAuthModal}
                className="p-2 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-400"
                title="Iniciar sesión"
              >
                <LogIn className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Simplified Navigation Switch Tabs (ApacheID & Mis Animales) */}
        <nav className="flex bg-white/5 rounded-full p-1 border border-white/10 shadow-inner">
          <button
            id="tab-apacheid"
            onClick={() => setActiveTab('apacheid')}
            className={`px-5 py-2 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'apacheid'
                ? 'bg-emerald-500 text-black font-bold shadow-lg shadow-emerald-500/30'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>ApacheID Escáner</span>
          </button>

          <button
            id="tab-my-animals"
            onClick={() => setActiveTab('my-animals')}
            className={`px-4 sm:px-5 py-2 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'my-animals'
                ? 'bg-emerald-500 text-black font-bold shadow-lg shadow-emerald-500/30'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Mis Animales</span>
            {registeredAnimals.length > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                  activeTab === 'my-animals'
                    ? 'bg-black text-emerald-400'
                    : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {registeredAnimals.length}
              </span>
            )}
          </button>
        </nav>

        {/* Desktop User Status & Auth Section */}
        <div className="hidden md:flex items-center gap-3">
          <HeaderGlobalCounter />
          <ShareButton />
          <PWAInstallButton />
          {isAuthenticated ? (
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-full pl-3 pr-1.5 py-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <div className="text-left max-w-[170px]">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5 leading-tight truncate">
                    {user.authProvider === 'google' || user.googleEmail ? (
                      <HeaderGoogleIcon />
                    ) : user.phoneNumber ? (
                      <Smartphone className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <ShieldCheck className="w-3 h-3 text-emerald-400 shrink-0" />
                    )}
                    <span className="truncate">{user.name || user.email.split('@')[0]}</span>
                  </div>
                  <div className="text-[9px] text-white/40 font-mono leading-tight truncate">
                    {user.phoneNumber || user.googleEmail || user.email}
                  </div>
                </div>
              </div>
              <button
                id="btn-logout"
                onClick={logout}
                className="p-1.5 rounded-full bg-white/5 hover:bg-red-500/20 text-white/50 hover:text-red-400 border border-white/5 transition-colors cursor-pointer"
                title="Cerrar Sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              id="btn-open-auth"
              onClick={openAuthModal}
              className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-medium transition-all flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <UserIcon className="w-3.5 h-3.5 text-emerald-400" />
              <span>Acceso Operador</span>
            </button>
          )}
        </div>
      </header>

      {/* Offline Status Indicator */}
      <OfflineIndicator />

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto p-6 pb-24 w-full flex-1">
        <AnimatePresence mode="wait">
          {activeTab === '2bits' ? (
            <CentinelaView key="2bits" />
          ) : activeTab === 'apacheid' ? (
            <VisionView
              key="apacheid"
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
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
      </main>

      {/* Auth Modal */}
      <AuthModal />

      {/* Futuristic Telemetry Footer */}
      <footer className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 border-t border-white/10 bg-black/90 backdrop-blur-md z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-2 text-[10px] uppercase tracking-widest font-mono text-white/50">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-4 pointer-events-none">
            <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]" />
              NEXUS ONLINE
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span className="text-white/60">Propiedad intelectual HUAPI Rodríguez</span>
            <span className="hidden sm:inline text-white/20">|</span>
            <a
              href="https://instagram.com/huapirodriguez"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-emerald-300 pointer-events-auto transition-colors font-bold underline-offset-2 hover:underline"
            >
              @huapirodriguez (fundador SecondBit)
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-center">
            <span className="text-cyan-300 font-bold tracking-wider">
              (EL LÍMITE ES SOLO TU MENTE)
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span className="text-emerald-400 font-bold">VER. 2.0 PRO</span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span className="text-white/40">HOLDING SECOND BIT © {new Date().getFullYear()}</span>
          </div>
        </div>
      </footer>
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
