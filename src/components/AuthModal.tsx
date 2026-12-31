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
  Copy,
  Check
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

  // Handles Real Google OAuth Login (Firebase signInWithPopup + verified ID Token)
  const handleGoogleLogin = async () => {
    setIsSubmittingGoogle(true);
    await loginWithGoogle();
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
      <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-slate-900/50 backdrop-blur-sm">
        {/* Backdrop click */}
        <div className="absolute inset-0" onClick={closeAuthModal} />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18 }}
          className="relative w-full max-w-lg bg-white border border-slate-200 rounded-3xl shadow-xl overflow-hidden z-10 max-h-[92vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 leading-tight">
                  Iniciá sesión
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Guardá tus mascotas en la nube y generá sus fichas
                </p>
              </div>
            </div>
            <button
              id="btn-close-auth-modal"
              type="button"
              onClick={closeAuthModal}
              aria-label="Cerrar"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Authentication Mode Selector (Google / Phone / Email) */}
          <div className="px-6 pt-5">
            <div className="grid grid-cols-3 p-1 bg-slate-100 border border-slate-200 rounded-2xl gap-1">
              <button
                id="btn-tab-auth-google"
                type="button"
                onClick={() => {
                  setAuthMode('google');
                  clearError();
                }}
                className={`min-h-[40px] py-2 px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'google'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GoogleIcon className="w-4 h-4" />
                <span>Google</span>
              </button>

              <button
                id="btn-tab-auth-phone"
                type="button"
                onClick={() => {
                  setAuthMode('phone');
                  clearError();
                }}
                className={`min-h-[40px] py-2 px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'phone'
                    ? 'bg-white text-emerald-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-4 h-4" />
                <span>Teléfono</span>
              </button>

              <button
                id="btn-tab-auth-password"
                type="button"
                onClick={() => {
                  setAuthMode('password');
                  clearError();
                }}
                className={`min-h-[40px] py-2 px-2 text-xs font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  authMode === 'password'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Correo</span>
              </button>
            </div>
          </div>

          {/* Body Content by Mode */}
          <div className="p-6">
            {error && (
              <div className="mb-4 p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-700 text-xs flex items-start gap-2">
                <span className="font-semibold shrink-0">Error:</span>
                <span>{error}</span>
              </div>
            )}

            {/* ================= MODE: GOOGLE ================= */}
            {authMode === 'google' && (
              <div className="space-y-4">
                <div className="text-center pb-1">
                  <h3 className="text-sm font-bold text-slate-900">
                    Entrá con tu cuenta de Google
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Rápido y seguro. Tus mascotas quedan guardadas a tu nombre.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center shadow-sm shrink-0">
                      <GoogleIcon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900">Cuenta de Google</div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        Elegí tu cuenta Gmail o Workspace desde la ventana oficial de Google.
                      </p>
                    </div>
                  </div>

                  <button
                    id="btn-login-google-primary"
                    type="button"
                    disabled={isSubmittingGoogle}
                    onClick={handleGoogleLogin}
                    className="w-full min-h-[46px] py-3 bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 font-semibold rounded-xl text-sm flex items-center justify-center gap-2.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {isSubmittingGoogle ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                        <span>Conectando con Google...</span>
                      </>
                    ) : (
                      <>
                        <GoogleIcon className="w-4 h-4" />
                        <span>Continuar con Google</span>
                      </>
                    )}
                  </button>
                </div>

                <p className="text-[11px] text-slate-500 text-center flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Podés editar o borrar tus mascotas en cualquier momento.</span>
                </p>
              </div>
            )}

            {/* ================= MODE: PHONE (SMS OTP) ================= */}
            {authMode === 'phone' && (
              <div className="space-y-4">
                {phoneStep === 'request' ? (
                  <form onSubmit={handleRequestPhoneCode} className="space-y-4">
                    <div className="text-center pb-1">
                      <h3 className="text-sm font-bold text-slate-900">
                        Ingresar con tu teléfono
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Te enviamos un código SMS de 6 dígitos para verificar tu cuenta
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700 block">
                        Número de celular
                      </label>
                      <div className="flex gap-2">
                        <div className="relative shrink-0">
                          <select
                            id="select-phone-country"
                            value={selectedCountry.code}
                            onChange={(e) => {
                              const found = COUNTRY_CODES.find((c) => c.code === e.target.value);
                              if (found) setSelectedCountry(found);
                            }}
                            className="min-h-[44px] bg-white border border-slate-300 focus:border-emerald-600 rounded-xl px-3 py-2 text-xs text-slate-900 outline-none cursor-pointer appearance-none pr-7 font-medium"
                          >
                            {COUNTRY_CODES.map((c) => (
                              <option key={c.code} value={c.code}>
                                {c.flag} {c.code}
                              </option>
                            ))}
                          </select>
                          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-[10px]">
                            ▼
                          </div>
                        </div>

                        <div className="relative flex-1">
                          <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="input-phone-number"
                            type="tel"
                            required
                            value={rawPhoneNumber}
                            onChange={(e) => setRawPhoneNumber(e.target.value)}
                            placeholder="Ej. 11 4567 8901"
                            className="w-full min-h-[44px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors"
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        País seleccionado: <strong className="text-slate-700">{selectedCountry.country} ({selectedCountry.code})</strong>
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700 block">
                        Tu nombre (opcional)
                      </label>
                      <div className="relative">
                        <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          id="input-phone-owner-name"
                          type="text"
                          value={phoneUserName}
                          onChange={(e) => setPhoneUserName(e.target.value)}
                          placeholder="Ej. Martín López"
                          className="w-full min-h-[44px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <button
                      id="btn-send-sms-code"
                      type="submit"
                      disabled={isSendingPhone || !rawPhoneNumber}
                      className="w-full min-h-[46px] py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {isSendingPhone ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Enviando código...</span>
                        </>
                      ) : (
                        <>
                          <MessageSquare className="w-4 h-4" />
                          <span>Enviar código SMS</span>
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="text-center pb-1">
                      <span className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold">
                        Verificación por SMS
                      </span>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        Ingresá el código de 6 dígitos
                      </h3>
                      <p className="text-xs text-slate-500 mt-1">
                        Enviado al <strong className="text-slate-800">{activeFullPhone}</strong>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setPhoneStep('request');
                          setOtpDigits(['', '', '', '', '', '']);
                        }}
                        className="text-xs text-emerald-700 hover:underline mt-1 font-medium cursor-pointer"
                      >
                        Cambiar número
                      </button>
                    </div>

                    {simulatedSmsCode && (
                      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                            <MessageSquare className="w-4 h-4 shrink-0" />
                            <span>SMS de prueba recibido</span>
                          </div>
                          <span className="text-[10px] text-emerald-700">Ahora</span>
                        </div>
                        <p className="text-xs text-emerald-900">
                          Tu código de acceso es <strong className="text-sm font-bold tracking-widest tabular-nums">{simulatedSmsCode}</strong>.
                        </p>
                        <button
                          type="button"
                          onClick={autofillSmsCode}
                          className="w-full min-h-[38px] py-1.5 bg-white hover:bg-emerald-100/60 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {copiedOtp ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Código aplicado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Autocompletar {simulatedSmsCode}</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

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
                          className="w-11 h-12 text-center text-lg font-bold tabular-nums bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl text-slate-900 outline-none transition-colors"
                        />
                      ))}
                    </div>

                    <button
                      id="btn-verify-otp-submit"
                      type="button"
                      disabled={isVerifyingPhone || otpDigits.join('').length !== 6}
                      onClick={() => handleVerifyOtp()}
                      className="w-full min-h-[46px] py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {isVerifyingPhone ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Verificando...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Verificar y entrar</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ================= MODE: EMAIL / PASSWORD ================= */}
            {authMode === 'password' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setPwdTab('login');
                      clearError();
                    }}
                    className={`min-h-[36px] py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      pwdTab === 'login'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Iniciar sesión
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPwdTab('signup');
                      clearError();
                    }}
                    className={`min-h-[36px] py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      pwdTab === 'signup'
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Crear cuenta
                  </button>
                </div>

                <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                  {pwdTab === 'signup' ? (
                    <>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-700 block">
                          Nombre y apellido <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-signup-name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ej. Lucas Costa"
                            className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-700 block">
                            Fecha de nacimiento <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="pwd-signup-birthdate"
                            type="date"
                            required
                            value={birthDate}
                            onChange={(e) => setBirthDate(e.target.value)}
                            className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3 py-2 text-xs text-slate-900 outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-medium text-slate-700 block">
                            DNI / Documento <span className="text-rose-500">*</span>
                          </label>
                          <input
                            id="pwd-signup-dni"
                            type="text"
                            required
                            value={identificationNumber}
                            onChange={(e) => setIdentificationNumber(e.target.value)}
                            placeholder="Ej. 38450123"
                            className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-700 block">
                          Correo electrónico
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="tu@correo.com"
                            className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-700 block">
                          Contraseña
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Mostrar u ocultar contraseña"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-700 block">
                          Correo electrónico
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-login-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="tu@correo.com"
                            className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-700 block">
                          Contraseña
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="pwd-login-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl pl-9 pr-9 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Mostrar u ocultar contraseña"
                          >
                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <button
                    id="btn-pwd-submit"
                    type="submit"
                    disabled={isSubmittingPwd}
                    className="w-full min-h-[46px] py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {isSubmittingPwd ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Ingresando...</span>
                      </>
                    ) : pwdTab === 'login' ? (
                      <>
                        <span>Entrar a mi cuenta</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <span>Crear mi cuenta</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>¿Solo querés probar?</span>
                  <button
                    type="button"
                    onClick={fillDemoCredentials}
                    className="text-emerald-700 hover:text-emerald-800 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Usar cuenta de prueba</span>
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
