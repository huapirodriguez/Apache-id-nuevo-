import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Sparkles,
  Smartphone,
  CheckCircle2,
  MessageSquare,
  Key,
  Copy,
  Check,
  RefreshCw,
  PhoneCall
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

// Standard Google G icon
const GoogleIcon = ({ className = 'w-5 h-5' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24">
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

const COUNTRY_CODES = [
  { code: '+54', country: 'Argentina', flag: '🇦🇷' },
  { code: '+34', country: 'España', flag: '🇪🇸' },
  { code: '+52', country: 'México', flag: '🇲🇽' },
  { code: '+1', country: 'EE.UU. / Canadá', flag: '🇺🇸' },
  { code: '+57', country: 'Colombia', flag: '🇨🇴' },
  { code: '+56', country: 'Chile', flag: '🇨🇱' },
  { code: '+598', country: 'Uruguay', flag: '🇺🇾' },
  { code: '+51', country: 'Perú', flag: '🇵🇪' },
  { code: '+55', country: 'Brasil', flag: '🇧🇷' }
];

export default function AuthModal() {
  const {
    isAuthModalOpen,
    closeAuthModal,
    login,
    signup,
    loginWithGoogle,
    sendPhoneCode,
    verifyPhoneCode,
    error,
    clearError
  } = useAuth();

  // Mode: 'google' | 'phone' | 'password'
  const [authMode, setAuthMode] = useState<'google' | 'phone' | 'password'>('google');

  // Google state
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');
  const [isSubmittingGoogle, setIsSubmittingGoogle] = useState(false);

  // Phone state
  const [selectedCountry, setSelectedCountry] = useState(COUNTRY_CODES[0]);
  const [rawPhoneNumber, setRawPhoneNumber] = useState('');
  const [phoneUserName, setPhoneUserName] = useState('');
  const [phoneStep, setPhoneStep] = useState<'request' | 'verify'>('request');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [isSendingPhone, setIsSendingPhone] = useState(false);
  const [isVerifyingPhone, setIsVerifyingPhone] = useState(false);
  const [simulatedSmsCode, setSimulatedSmsCode] = useState<string | null>(null);
  const [activeFullPhone, setActiveFullPhone] = useState('');
  const [copiedOtp, setCopiedOtp] = useState(false);

  // Password state
  const [pwdTab, setPwdTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [identificationNumber, setIdentificationNumber] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmittingPwd, setIsSubmittingPwd] = useState(false);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isAuthModalOpen) {
      clearError();
      setPhoneStep('request');
      setOtpDigits(['', '', '', '', '', '']);
      setSimulatedSmsCode(null);
    }
  }, [isAuthModalOpen, clearError]);

  if (!isAuthModalOpen) return null;

  // Handles Google One-Click Login
  const handleGoogleLogin = async (targetEmail: string, targetName?: string) => {
    setIsSubmittingGoogle(true);
    await loginWithGoogle(
      targetEmail,
      targetName || targetEmail.split('@')[0],
      `gid_${Math.random().toString(36).substring(2, 11)}`,
      'https://lh3.googleusercontent.com/a/default-user=s96-c'
    );
    setIsSubmittingGoogle(false);
  };

  // Handles Phone Request Code
  const handleRequestPhoneCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNumber = rawPhoneNumber.replace(/\D/g, '');
    if (!cleanNumber || cleanNumber.length < 6) {
      return;
    }
    const fullNumber = `${selectedCountry.code}${cleanNumber}`;
    setActiveFullPhone(fullNumber);
    setIsSendingPhone(true);

    const res = await sendPhoneCode(fullNumber);
    setIsSendingPhone(false);

    if (res.success) {
      setPhoneStep('verify');
      if (res.code) {
        setSimulatedSmsCode(res.code);
      }
      setTimeout(() => {
        otpInputsRef.current[0]?.focus();
      }, 100);
    }
  };

  // Handles Phone OTP verification
  const handleVerifyOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || otpDigits.join('');
    if (code.length !== 6) return;

    setIsVerifyingPhone(true);
    await verifyPhoneCode(activeFullPhone, code, phoneUserName.trim() || undefined);
    setIsVerifyingPhone(false);
  };

  // Handles OTP digit inputs
  const handleOtpChange = (index: number, value: string) => {
    const char = value.slice(-1);
    if (!/^\d*$/.test(char)) return;

    const newDigits = [...otpDigits];
    newDigits[index] = char;
    setOtpDigits(newDigits);

    if (char && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }

    if (char && index === 5) {
      const fullCode = newDigits.join('');
      if (fullCode.length === 6) {
        handleVerifyOtp(fullCode);
      }
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      const newDigits = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        newDigits[i] = pasted[i] || '';
      }
      setOtpDigits(newDigits);
      if (pasted.length === 6) {
        handleVerifyOtp(pasted);
      } else {
        const nextIdx = Math.min(pasted.length, 5);
        otpInputsRef.current[nextIdx]?.focus();
      }
    }
  };

  const autofillSmsCode = () => {
    if (!simulatedSmsCode) return;
    const digits = simulatedSmsCode.split('').slice(0, 6);
    setOtpDigits(digits);
    setCopiedOtp(true);
    setTimeout(() => setCopiedOtp(false), 2000);
    handleVerifyOtp(simulatedSmsCode);
  };

  // Handles Password Login / Signup
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingPwd(true);
    if (pwdTab === 'login') {
      await login(email, password);
    } else {
      await signup(email, password, name, identificationNumber, birthDate);
    }
    setIsSubmittingPwd(false);
  };

  const fillDemoCredentials = () => {
    setAuthMode('password');
    setPwdTab('login');
    setEmail('operador@secondbit.io');
    setPassword('nexus2026');
    clearError();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md">
        {/* Backdrop click */}
        <div className="absolute inset-0" onClick={closeAuthModal} />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-lg bg-[#111111] border border-white/15 rounded-3xl shadow-2xl overflow-hidden z-10"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-wide">
                  AUTENTICACIÓN DE PROPIETARIO
                </h2>
                <p className="text-[11px] text-white/50 font-mono">
                  Acceso Seguro • API Key Propia • Titularidad Biimétrica
                </p>
              </div>
            </div>
            <button
              id="btn-close-auth-modal"
              onClick={closeAuthModal}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Authentication Mode Selector (Google / Phone / Password) */}
          <div className="px-6 pt-5">
            <div className="grid grid-cols-3 p-1 bg-white/5 border border-white/10 rounded-2xl gap-1">
              {/* Google Button */}
              <button
                id="btn-tab-auth-google"
                type="button"
                onClick={() => {
                  setAuthMode('google');
                  clearError();
                }}
                className={`py-2.5 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'google'
                    ? 'bg-white text-black shadow-lg shadow-white/10'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <GoogleIcon className="w-4 h-4" />
                <span>Google</span>
              </button>

              {/* Phone Button */}
              <button
                id="btn-tab-auth-phone"
                type="button"
                onClick={() => {
                  setAuthMode('phone');
                  clearError();
                }}
                className={`py-2.5 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'phone'
                    ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Teléfono</span>
              </button>

              {/* Password Button */}
              <button
                id="btn-tab-auth-password"
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  clearError();
                }}
                className={`py-2.5 px-2 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'password'
                    ? 'bg-white/20 text-white shadow-lg'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Contraseña</span>
              </button>
            </div>
          </div>

          {/* Body Content by Mode */}
          <div className="p-6">
            {error && (
              <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-xs flex items-start gap-2.5">
                <span className="font-bold shrink-0">Error:</span>
                <span>{error}</span>
              </div>
            )}

            {/* ================= MODE: GOOGLE ================= */}
            {authMode === 'google' && (
              <div className="space-y-4">
                <div className="text-center pb-2">
                  <h3 className="text-sm font-bold text-white">
                    Acceder con tu Cuenta de Google
                  </h3>
                  <p className="text-xs text-white/50 mt-0.5">
                    Conexión directa: se asignará tu API Key propia para certificar animales
                  </p>
                </div>

                {/* Primary Detected Google Account Card */}
                <div className="bg-white/5 border border-emerald-500/30 rounded-2xl p-4 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

                  <div className="flex items-center gap-3.5 mb-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-md shrink-0">
                      <GoogleIcon className="w-7 h-7" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">Nahuel Costa</span>
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.2 rounded-full font-mono">
                          Detectada
                        </span>
                      </div>
                      <div className="text-xs text-white/60 font-mono truncate">
                        nahuelrcosta@gmail.com
                      </div>
                    </div>
                  </div>

                  <button
                    id="btn-login-google-primary"
                    type="button"
                    disabled={isSubmittingGoogle}
                    onClick={() => handleGoogleLogin('nahuelrcosta@gmail.com', 'Nahuel Costa')}
                    className="w-full py-3 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2.5 shadow-lg shadow-white/10 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingGoogle ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-800" />
                        <span>Autenticando con Google...</span>
                      </>
                    ) : (
                      <>
                        <GoogleIcon className="w-4 h-4" />
                        <span>Continuar como Nahuel Costa</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Or enter another Google Account */}
                <div className="relative py-2 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-white/10" />
                  </div>
                  <span className="relative bg-[#111] px-3 text-[11px] font-mono text-white/40 uppercase">
                    O usar otra cuenta de Google
                  </span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (customGoogleEmail) {
                      handleGoogleLogin(customGoogleEmail, customGoogleName);
                    }
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="text-xs font-medium text-white/70 block mb-1">
                      Correo de Google (@gmail.com o Workspace)
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="input-custom-google-email"
                        type="email"
                        required
                        value={customGoogleEmail}
                        onChange={(e) => setCustomGoogleEmail(e.target.value)}
                        placeholder="tu-correo@gmail.com"
                        className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-10 py-2.5 text-xs text-white placeholder:text-white/20 outline-none transition-colors font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-white/70 block mb-1">
                      Nombre de Propietario (Opcional)
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-white/30 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="input-custom-google-name"
                        type="text"
                        value={customGoogleName}
                        onChange={(e) => setCustomGoogleName(e.target.value)}
                        placeholder="Ej. Lucas García"
                        className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-10 py-2.5 text-xs text-white placeholder:text-white/20 outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <button
                    id="btn-login-google-custom"
                    type="submit"
                    disabled={isSubmittingGoogle || !customGoogleEmail}
                    className="w-full py-2.5 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40"
                  >
                    <GoogleIcon className="w-4 h-4" />
                    <span>Iniciar con esta Cuenta de Google</span>
                  </button>
                </form>

                <div className="p-3 bg-white/[0.02] border border-white/5 rounded-xl text-[11px] text-white/50 font-mono flex items-center gap-2">
                  <Key className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Tu cuenta Google recibirá su API Key única (<code className="text-emerald-400">apid_sec_...</code>) automáticamente.</span>
                </div>
              </div>
            )}

            {/* ================= MODE: PHONE (SMS OTP) ================= */}
            {authMode === 'phone' && (
              <div className="space-y-4">
                {phoneStep === 'request' ? (
                  <form onSubmit={handleRequestPhoneCode} className="space-y-4">
                    <div className="text-center pb-2">
                      <h3 className="text-sm font-bold text-white">
                        Acceso por Número de Teléfono
                      </h3>
                      <p className="text-xs text-white/50 mt-0.5">
                        Te enviaremos un código de seguridad SMS de 6 dígitos
                      </p>
                    </div>

                    {/* Country & Phone Input */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-white/70 block">
                        Número de Teléfono Móvil
                      </label>
                      <div className="flex gap-2">
                        {/* Country Selector */}
                        <div className="relative shrink-0">
                          <select
                            id="select-phone-country"
                            value={selectedCountry.code}
                            onChange={(e) => {
                              const found = COUNTRY_CODES.find((c) => c.code === e.target.value);
                              if (found) setSelectedCountry(found);
                            }}
                            className="bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs text-white outline-none cursor-pointer appearance-none pr-7 font-mono"
                          >
                            {COUNTRY_CODES.map((c) => (
                              <option key={c.code} value={c.code} className="bg-[#1a1a1a] text-white">
                                {c.flag} {c.code}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-white/30 text-[10px]">
                            ▼
                          </div>
                        </div>

                        {/* Phone Number Input */}
                        <div className="relative flex-1">
                          <Smartphone className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="input-phone-number"
                            type="tel"
                            required
                            value={rawPhoneNumber}
                            onChange={(e) => setRawPhoneNumber(e.target.value)}
                            placeholder="Ej. 11 4567 8901"
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder:text-white/20 outline-none transition-colors font-mono"
                          />
                        </div>
                      </div>
                      <p className="text-[10px] text-white/40">
                        Código de país seleccionado: <strong className="text-white font-mono">{selectedCountry.country} ({selectedCountry.code})</strong>
                      </p>
                    </div>

                    {/* Optional Name */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-white/70 block">
                        Tu Nombre o Alias de Propietario (Opcional)
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="input-phone-owner-name"
                          type="text"
                          value={phoneUserName}
                          onChange={(e) => setPhoneUserName(e.target.value)}
                          placeholder="Ej. Martín López"
                          className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-white/20 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <button
                      id="btn-send-sms-code"
                      type="submit"
                      disabled={isSendingPhone || !rawPhoneNumber}
                      className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer transition-all disabled:opacity-40"
                    >
                      {isSendingPhone ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Enviando Código SMS...</span>
                        </>
                      ) : (
                        <>
                          <MessageSquare className="w-4 h-4" />
                          <span>Solicitar Código SMS</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  /* Verify OTP Step */
                  <div className="space-y-4">
                    <div className="text-center pb-1">
                      <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                        VERIFICACIÓN EN DOS PASOS
                      </span>
                      <h3 className="text-base font-bold text-white mt-0.5">
                        Ingresa el Código de 6 Dígitos
                      </h3>
                      <p className="text-xs text-white/60 mt-1">
                        Enviado al <strong className="text-white font-mono">{activeFullPhone}</strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setPhoneStep('request');
                          setOtpDigits(['', '', '', '', '', '']);
                        }}
                        className="text-[11px] text-emerald-400 hover:underline mt-1 font-mono cursor-pointer"
                      >
                        Cambiar número de teléfono
                      </button>
                    </div>

                    {/* Live Simulated SMS Alert Banner */}
                    {simulatedSmsCode && (
                      <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 text-emerald-400 font-bold">
                            <MessageSquare className="w-4 h-4 shrink-0" />
                            <span>SMS Recibido (Second Bit Nexus)</span>
                          </div>
                          <span className="text-[10px] font-mono text-white/50">Hace un momento</span>
                        </div>
                        <p className="text-xs text-white/80 font-mono">
                          "Tu código de acceso oficial es <strong className="text-emerald-300 text-sm font-bold tracking-widest">{simulatedSmsCode}</strong>. No lo compartas con nadie."
                        </p>
                        <button
                          type="button"
                          onClick={autofillSmsCode}
                          className="w-full py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 rounded-lg text-xs font-mono font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {copiedOtp ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Código aplicado automáticamente</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Pegar y Autocompletar {simulatedSmsCode}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* 6 Digit Boxes */}
                    <div className="flex justify-center gap-2">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpInputsRef.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          onPaste={handleOtpPaste}
                          className="w-11 h-13 text-center text-xl font-bold font-mono bg-white/5 border border-white/15 focus:border-emerald-500 rounded-xl text-white outline-none transition-colors"
                        />
                      ))}
                    </div>

                    <button
                      id="btn-verify-otp-submit"
                      type="button"
                      disabled={isVerifyingPhone || otpDigits.join('').length !== 6}
                      onClick={() => handleVerifyOtp()}
                      className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer transition-all disabled:opacity-40"
                    >
                      {isVerifyingPhone ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Verificando Identidad...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verificar Código y Acceder</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ================= MODE: PASSWORD ================= */}
            {authMode === 'password' && (
              <div className="space-y-4">
                {/* Tab Login / Signup */}
                <div className="grid grid-cols-2 p-1 bg-white/5 border border-white/10 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setPwdTab('login');
                      clearError();
                    }}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                      pwdTab === 'login'
                        ? 'bg-emerald-500 text-black shadow-md'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Iniciar Sesión
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPwdTab('signup');
                      clearError();
                    }}
                    className={`py-1.5 text-xs font-semibold rounded-lg transition-all ${
                      pwdTab === 'signup'
                        ? 'bg-emerald-500 text-black shadow-md'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    Registrarse
                  </button>
                </div>

                <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                  {pwdTab === 'signup' ? (
                    <>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-white/90 block">
                          Nombre y Apellido <span className="text-emerald-400">*</span>
                        </label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-signup-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ej. Lucas Nahuel Costa"
                            className="w-full bg-white/5 border border-white/15 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/20 outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-white/90 block">
                            Fecha de Nacimiento <span className="text-emerald-400">*</span>
                          </label>
                          <input
                            id="pwd-signup-birthdate"
                            type="date"
                            required
                            value={birthDate}
                            onChange={(e) => setBirthDate(e.target.value)}
                            className="w-full bg-white/5 border border-white/15 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-white/90 block">
                            N° Identificación (DNI) <span className="text-emerald-400">*</span>
                          </label>
                          <input
                            id="pwd-signup-dni"
                            type="text"
                            required
                            value={identificationNumber}
                            onChange={(e) => setIdentificationNumber(e.target.value)}
                            placeholder="Ej. 38450123"
                            className="w-full bg-white/5 border border-white/15 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/20 outline-none font-mono"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-white/70 block">
                          Correo Electrónico (para notificaciones)
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nombre@gmail.com"
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/20 outline-none font-mono"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-white/70 block">
                          Contraseña de Acceso
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl pl-9 pr-9 py-2 text-xs text-white placeholder:text-white/20 outline-none font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-white/70 block">
                          Correo Electrónico
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-login-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="propietario@secondbit.io"
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-white/20 outline-none font-mono"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-white/70 block">
                          Contraseña
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-login-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl pl-9 pr-9 py-2 text-xs text-white placeholder:text-white/20 outline-none font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white cursor-pointer"
                          >
                            {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <button
                    id="btn-pwd-submit"
                    type="submit"
                    disabled={isSubmittingPwd}
                    className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow disabled:opacity-40"
                  >
                    {isSubmittingPwd ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Procesando...</span>
                      </>
                    ) : pwdTab === 'login' ? (
                      <>
                        <span>Entrar a mi Cuenta</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <span>Crear Cuenta de Propietario</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                <div className="p-3 bg-white/[0.02] border-t border-white/10 flex items-center justify-between text-xs text-white/50">
                  <span>Acceso rápido demo:</span>
                  <button
                    type="button"
                    onClick={fillDemoCredentials}
                    className="text-emerald-400 hover:text-emerald-300 font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Cargar operador@secondbit.io
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
