import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Lock, Mail, User as UserIcon, Eye, EyeOff, ShieldCheck, ArrowRight, Loader2, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, login, signup, error, clearError } = useAuth();
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (tab === 'login') {
      await login(email, password);
    } else {
      await signup(email, password, name);
    }
    setIsSubmitting(false);
  };

  const fillDemoCredentials = () => {
    setTab('login');
    setEmail('operador@secondbit.io');
    setPassword('nexus2026');
    clearError();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        {/* Backdrop click */}
        <div className="absolute inset-0" onClick={closeAuthModal} />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-md bg-[#111111] border border-white/15 rounded-2xl shadow-2xl overflow-hidden z-10"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wide">
                  AUTENTICACIÓN DE OPERADOR
                </h2>
                <p className="text-[11px] text-white/50 font-mono">
                  Acceso Seguro • Red Nexus Second Bit
                </p>
              </div>
            </div>
            <button
              id="btn-close-auth-modal"
              onClick={closeAuthModal}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Tab Switcher */}
          <div className="px-6 pt-5">
            <div className="grid grid-cols-2 p-1 bg-white/5 border border-white/10 rounded-xl">
              <button
                id="tab-auth-login"
                type="button"
                onClick={() => {
                  setTab('login');
                  clearError();
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  tab === 'login'
                    ? 'bg-emerald-500 text-black shadow-md'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                id="tab-auth-signup"
                type="button"
                onClick={() => {
                  setTab('signup');
                  clearError();
                }}
                className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                  tab === 'signup'
                    ? 'bg-emerald-500 text-black shadow-md'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                Registrarse
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-start gap-2">
                <span className="font-bold">Error:</span>
                <span>{error}</span>
              </div>
            )}

            {tab === 'signup' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-white/70 block">
                  Nombre de Operador
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="signup-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Operador Marcus"
                    className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-10 py-2.5 text-sm text-white placeholder:text-white/20 outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70 block">
                Correo Electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operador@secondbit.io"
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-10 py-2.5 text-sm text-white placeholder:text-white/20 outline-none transition-colors font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/70 block">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-10 pr-10 py-2.5 text-sm text-white placeholder:text-white/20 outline-none transition-colors font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/80 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {tab === 'signup' && (
                <p className="text-[11px] text-white/40">
                  Mínimo 6 caracteres para encriptación de credenciales.
                </p>
              )}
            </div>

            <button
              id="btn-auth-submit"
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-2 py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <span>{tab === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta de Operador'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Fill */}
          <div className="p-4 bg-white/[0.02] border-t border-white/10 flex items-center justify-between text-xs text-white/50">
            <span>¿Acceso rápido para evaluación?</span>
            <button
              id="btn-quick-demo-login"
              type="button"
              onClick={fillDemoCredentials}
              className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1.5 cursor-pointer underline-offset-2 hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Cargar demo
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
