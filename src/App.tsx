import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Zap, Sparkles, User as UserIcon, LogOut, ShieldCheck, LogIn } from 'lucide-react';
import CentinelaView from './components/CentinelaView';
import VisionView from './components/VisionView';
import RecommendationsView from './components/RecommendationsView';
import AuthModal from './components/AuthModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ActiveTab } from './types';

function AppContent() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('2bits');
  const { user, logout, openAuthModal } = useAuth();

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
                  V1.0
                </span>
              </h1>
              <p className="text-[10px] text-white/40 uppercase tracking-[0.2em] font-medium">
                Agente Inteligente de Actuación Proactiva
              </p>
            </div>
          </div>

          {/* Mobile Auth and Install Buttons */}
          <div className="md:hidden flex items-center gap-2">
            <PWAInstallButton />
            {user ? (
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

        {/* Navigation Switch Tabs */}
        <nav className="flex bg-white/5 rounded-full p-1 border border-white/10 shadow-inner">
          <button
            id="tab-2bits"
            onClick={() => setActiveTab('2bits')}
            className={`px-4 sm:px-5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              activeTab === '2bits'
                ? 'bg-emerald-500 text-black font-bold shadow-lg shadow-emerald-500/30'
                : 'text-white/60 hover:text-white'
            }`}
          >
            2BITS
          </button>
          <button
            id="tab-apacheid"
            onClick={() => setActiveTab('apacheid')}
            className={`px-4 sm:px-5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
              activeTab === 'apacheid'
                ? 'bg-emerald-500 text-black font-bold shadow-lg shadow-emerald-500/30'
                : 'text-white/60 hover:text-white'
            }`}
          >
            ApacheID
          </button>
          <button
            id="tab-recommendations"
            onClick={() => setActiveTab('recommendations')}
            className={`px-4 sm:px-5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'recommendations'
                ? 'bg-emerald-500 text-black font-bold shadow-lg shadow-emerald-500/30'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Sugerencias</span>
          </button>
        </nav>

        {/* Desktop User Status & Auth Section */}
        <div className="hidden md:flex items-center gap-3">
          <PWAInstallButton />
          {user ? (
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-full pl-3 pr-1.5 py-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <div className="text-left">
                  <div className="text-xs font-bold text-white flex items-center gap-1 leading-tight">
                    <ShieldCheck className="w-3 h-3 text-emerald-400" />
                    <span>{user.name || user.email.split('@')[0]}</span>
                  </div>
                  <div className="text-[9px] text-white/40 font-mono leading-tight">
                    {user.email}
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
            <VisionView key="apacheid" />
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
      <footer className="fixed bottom-0 left-0 right-0 p-4 border-t border-white/10 bg-black/80 backdrop-blur-sm pointer-events-none z-40">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2 text-[10px] uppercase tracking-widest font-mono text-white/40">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]" />
              NEXUS ONLINE
            </span>
            <span className="hidden sm:inline text-white/20">|</span>
            <span>SECURE ENCRYPTION ACTIVE</span>
            {user && (
              <>
                <span className="hidden sm:inline text-white/20">|</span>
                <span className="text-emerald-400/80">OPERADOR AUTENTICADO: {user.email}</span>
              </>
            )}
          </div>
          <div>HOLDING SECOND BIT © {new Date().getFullYear()}</div>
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
