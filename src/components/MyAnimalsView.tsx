import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Key,
  Copy,
  Check,
  RefreshCw,
  FileDown,
  Trash2,
  Camera,
  GitMerge,
  Award,
  Lock,
  QrCode,
  X,
  Smartphone,
  Link2,
  CheckCircle2
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuth } from '../context/AuthContext';
import { RegisteredAnimal } from '../types';
import { getBreedReference } from '../utils/breedImages';
import shepadoodleImg from '../assets/images/shepadoodle_dog_1790366061065.jpg';

const GoogleIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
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

interface MyAnimalsViewProps {
  onNavigateToScanner: () => void;
}

export default function MyAnimalsView({ onNavigateToScanner }: MyAnimalsViewProps) {
  const {
    user,
    isAuthenticated,
    registeredAnimals,
    deleteRegisteredAnimal,
    regenerateApiKey,
    openAuthModal,
    linkGoogleAccount
  } = useAuth();

  const [showApiKey, setShowApiKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedHashId, setCopiedHashId] = useState<string | null>(null);
  const [isRegeneratingKey, setIsRegeneratingKey] = useState(false);
  const [selectedAnimalForCert, setSelectedAnimalForCert] = useState<RegisteredAnimal | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  // Google Account Linking State
  const [isLinkGoogleModalOpen, setIsLinkGoogleModalOpen] = useState(false);
  const [isLinkingGoogle, setIsLinkingGoogle] = useState(false);
  const [linkFeedbackMsg, setLinkFeedbackMsg] = useState<{ text: string; error?: boolean } | null>(null);

  const copyApiKey = () => {
    if (!user.apiKey) return;
    navigator.clipboard.writeText(user.apiKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  const copyHash = (hash: string, id: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHashId(id);
    setTimeout(() => setCopiedHashId(null), 2000);
  };

  const handleRegenerateKey = async () => {
    if (!confirmRegenerate) {
      setConfirmRegenerate(true);
      setTimeout(() => setConfirmRegenerate(false), 4000);
      return;
    }
    setConfirmRegenerate(false);
    setIsRegeneratingKey(true);
    await regenerateApiKey();
    setIsRegeneratingKey(false);
  };

  const handleDelete = async (animal: RegisteredAnimal) => {
    if (confirmDeleteId !== animal.id) {
      setConfirmDeleteId(animal.id);
      setTimeout(() => {
        setConfirmDeleteId((prev) => (prev === animal.id ? null : prev));
      }, 4000);
      return;
    }
    setConfirmDeleteId(null);
    setDeletingId(animal.id);
    await deleteRegisteredAnimal(animal.id);
    setDeletingId(null);
  };

  const downloadOwnershipCertificate = (animal: RegisteredAnimal) => {
    setDownloadingPdfId(animal.id);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      doc.setFillColor(10, 15, 20);
      doc.rect(0, 0, 210, 297, 'F');

      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(1.8);
      doc.rect(12, 12, 186, 273);

      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.5);
      doc.rect(15, 15, 180, 267);

      const personId = (user?.identificationNumber || animal.ownerId.replace('usr_', '')).trim();
      const animalIndex = registeredAnimals.findIndex((a) => a.id === animal.id) + 1 || 1;
      const safePetName = animal.name.trim().toUpperCase().replace(/\s+/g, '_');
      const certNumber = animal.certificateNumber || `${personId}/${animalIndex}/${safePetName}`;

      doc.setTextColor(16, 185, 129);
      doc.setFontSize(18);
      doc.text('CERTIFICADO OFICIAL DE TITULARIDAD', 22, 27);

      doc.setTextColor(200, 200, 200);
      doc.setFontSize(8.5);
      doc.text('RED DE SEGURIDAD BIOMÉTRICA & PROTECCIÓN ANIMAL • SECOND BIT NEXUS', 22, 33);
      doc.setTextColor(56, 189, 248);
      doc.setFontSize(9.5);
      doc.text(`N° OFICIAL DE CERTIFICADO: ${certNumber}`, 22, 38);
      doc.setTextColor(160, 175, 190);
      doc.setFontSize(7.5);
      doc.text(`HASH DE PROPIEDAD: ${animal.customOwnershipHash}`, 22, 43);

      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(0.8);
      doc.line(22, 46, 188, 46);

      doc.setFillColor(18, 24, 32);
      doc.roundedRect(22, 50, 166, 27, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10.5);
      doc.text('DECLARACIÓN OFICIAL DE DOMINIO Y PROPIEDAD DIGITAL:', 27, 58);
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(10);
      doc.text(`Se certifica que el animal "${animal.name.toUpperCase()}" (${animal.breed})`, 27, 64);
      doc.setTextColor(200, 210, 220);
      doc.setFontSize(8.5);
      const ownerDniText = user?.identificationNumber ? ` • DNI: ${user.identificationNumber}` : '';
      doc.text(
        `es propiedad exclusiva y acreditada de ${animal.ownerName}${ownerDniText} (${animal.ownerEmail}).`,
        27,
        71
      );

      doc.setFillColor(18, 24, 32);
      doc.roundedRect(22, 80, 166, 75, 2, 2, 'F');

      try {
        if (animal.photoUrl && (animal.photoUrl.startsWith('data:image') || animal.photoUrl.startsWith('/'))) {
          doc.addImage(animal.photoUrl, 'JPEG', 132, 83, 50, 50);
          doc.setDrawColor(16, 185, 129);
          doc.setLineWidth(0.6);
          doc.rect(132, 83, 50, 50);
          doc.setTextColor(16, 185, 129);
          doc.setFontSize(6.5);
          doc.text('FOTOGRAMA REGISTRADO', 134, 137);
        }
      } catch {}

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.text(animal.name, 28, 88);

      doc.setTextColor(16, 185, 129);
      doc.setFontSize(9);
      doc.text(`Raza / Clasificación: ${animal.breed}`, 28, 95);
      doc.text(`Tipo: ${animal.isMixedBreed ? 'Ejemplar Cruza / Mestizo' : 'Raza Pura Definida'}`, 28, 101);

      doc.setTextColor(180, 190, 200);
      doc.setFontSize(8.5);
      if (animal.microchipId) {
        doc.text(`Microchip ID: ${animal.microchipId}`, 28, 107);
      }
      doc.text(`Fecha y Hora de Registro: ${new Date(animal.registeredAt).toLocaleString()}`, 28, 113);
      doc.text(`ADN Visual Hash: ${animal.visualDnaHash || '0xREGISTRADO'}`, 28, 119);
      if (animal.notes) {
        doc.text(`Notas del Dueño: ${animal.notes.slice(0, 45)}`, 28, 125);
      }

      if (animal.lineageBreakdown && animal.lineageBreakdown.length > 0) {
        doc.setFillColor(18, 24, 32);
        doc.roundedRect(22, 158, 166, 42, 2, 2, 'F');
        doc.setTextColor(16, 185, 129);
        doc.setFontSize(10);
        doc.text('COMPOSICIÓN DE LINAJE & CRUZA VERIFICADA (IA):', 28, 167);

        let lineY = 174;
        animal.lineageBreakdown.slice(0, 3).forEach((item) => {
          doc.setTextColor(255, 255, 255);
          doc.setFontSize(8.5);
          doc.text(`• ${item.breed}: ${item.percentage}%`, 28, lineY);
          lineY += 6;
        });
      }

      doc.setFillColor(16, 185, 129);
      doc.roundedRect(22, 206, 166, 32, 2, 2, 'F');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(8.5);
      doc.text('HASH CRIPTOGRÁFICO ÚNICO E INMUTABLE DE TITULARIDAD:', 28, 214);
      doc.setFontSize(11);
      doc.text(animal.customOwnershipHash, 28, 222);

      doc.setFontSize(7.5);
      doc.text(`Firma Digital HMAC emitida con API Key de Usuario: ${animal.signature || 'FIRMADO_OK'}`, 28, 229);
      doc.text(
        `ID Titular: ${animal.ownerId} • N° Identificación (DNI): ${personId} • Email: ${animal.ownerEmail}`,
        28,
        234
      );

      doc.setTextColor(120, 130, 140);
      doc.setFontSize(7.5);
      doc.text(
        'Certificado digital expedido conforme a las medidas de seguridad y verificación biométrica ApacheID de Second Bit.',
        22,
        258
      );
      doc.text(
        `Identificador de Archivo Oficial: ${certNumber} • Validable en la Red Nexus de ApacheID.`,
        22,
        263
      );
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(7);
      doc.text(
        'Propiedad intelectual HUAPI Rodríguez • @huapirodriguez (fundador SecondBit)',
        22,
        269
      );

      const cleanFileName = certNumber.replace(/[\/\\?%*:|"<>]/g, '_');
      doc.save(`Certificado_${cleanFileName}.pdf`);
    } catch (e) {
      console.error('Error generando certificado PDF:', e);
    } finally {
      setDownloadingPdfId(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="max-w-7xl mx-auto space-y-6"
    >
      {/* Header & Credentials Section */}
      <div className="bg-[#0F141D] border border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b border-slate-800">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400 font-semibold mb-1">
              Titularidad Biométrica y Credenciales
            </div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Mis Animales Registrados
            </h2>
            <p className="text-sm text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Cada ejemplar registrado recibe un hash propio e inviolable firmado digitalmente con tu API Key personal.
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateToScanner}
            className="min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors shrink-0"
          >
            <Camera className="w-4 h-4" />
            <span>Escanear y Registrar</span>
          </button>
        </div>

        {/* User API Key & Owner Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 bg-[#07090E] border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xs font-mono text-white font-semibold uppercase tracking-wider">
                  API Key Criptográfica Personal
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="min-h-[30px] text-[11px] font-mono text-slate-300 hover:text-white px-2.5 py-1 rounded-md bg-[#0F141D] border border-slate-800 transition-colors cursor-pointer"
                >
                  {showApiKey ? 'Ocultar' : 'Mostrar'}
                </button>
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={handleRegenerateKey}
                    disabled={isRegeneratingKey}
                    className={`min-h-[30px] text-[11px] font-mono px-2.5 py-1 rounded-md border flex items-center gap-1 transition-colors cursor-pointer ${
                      confirmRegenerate
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                        : 'bg-[#0F141D] border-slate-800 text-emerald-400 hover:text-emerald-300'
                    }`}
                  >
                    <RefreshCw className={`w-3 h-3 ${isRegeneratingKey ? 'animate-spin' : ''}`} />
                    <span>{confirmRegenerate ? 'Confirmar' : 'Regenerar'}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 bg-[#0F141D] border border-slate-800 rounded-lg px-3.5 py-2.5 font-mono text-xs">
              <span className="text-emerald-400 truncate select-all">
                {showApiKey
                  ? user.apiKey || 'No generada'
                  : user.apiKey
                  ? user.apiKey.slice(0, 10) + '••••••••••••••••••••••••••••'
                  : 'Inicia sesión para obtener tu clave'}
              </span>
              <button
                type="button"
                onClick={copyApiKey}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1 shrink-0 text-[11px]"
                title="Copiar API Key"
              >
                {copiedKey ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-semibold">Copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[11px] text-slate-400 font-mono">
              Cabecera REST:{' '}
              <code className="text-emerald-400">
                X-API-Key: {user.apiKey ? user.apiKey.slice(0, 12) + '...' : 'clave'}
              </code>
            </p>
          </div>

          <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-slate-400">Titular</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {user.authProvider === 'google' || user.googleEmail
                    ? 'Google'
                    : user.phoneNumber
                    ? 'Móvil'
                    : 'Operador'}
                </span>
              </div>

              <div className="font-semibold text-white text-sm flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">{user.name || user.email}</span>
              </div>

              {user.identificationNumber && (
                <div className="text-[11px] text-slate-300 font-mono truncate tabular-nums">
                  DNI: <span className="text-white font-semibold">{user.identificationNumber}</span>
                </div>
              )}

              {(user.googleEmail || user.authProvider === 'google') && (
                <div className="text-[11px] text-slate-400 font-mono truncate flex items-center gap-1.5 pt-0.5">
                  <GoogleIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{user.googleEmail || user.email}</span>
                </div>
              )}

              {user.phoneNumber && (
                <div className="text-[11px] text-emerald-400 font-mono truncate flex items-center gap-1.5">
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>{user.phoneNumber}</span>
                </div>
              )}

              {isAuthenticated && !user.googleEmail && user.authProvider !== 'google' && (
                <button
                  id="btn-open-link-google"
                  type="button"
                  onClick={() => {
                    setLinkFeedbackMsg(null);
                    setIsLinkGoogleModalOpen(true);
                  }}
                  className="mt-2 min-h-[36px] text-[11px] font-mono bg-[#0F141D] hover:bg-slate-800 text-white px-2.5 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors w-full justify-center"
                >
                  <GoogleIcon className="w-3.5 h-3.5" />
                  <span>Asociar Google</span>
                </button>
              )}
            </div>

            <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-slate-400">Activos</span>
              <span className="text-emerald-400 font-semibold">{registeredAnimals.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Non-authenticated Notice */}
      {!isAuthenticated && (
        <div className="bg-[#0F141D] border border-emerald-500/30 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-white">
                Inicia sesión para registrar animales con tu API Key
              </h4>
              <p className="text-xs text-slate-400">
                Obtén tu clave criptográfica y asigna un hash único a cada mascota.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openAuthModal}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors shrink-0 cursor-pointer"
          >
            Iniciar Sesión / Registro
          </button>
        </div>
      )}

      {/* Registered Animals Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-400" />
            <h3 className="text-base font-semibold text-white">
              Ejemplares bajo tu Titularidad ({registeredAnimals.length})
            </h3>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {registeredAnimals.length === 1 ? '1 verificado' : `${registeredAnimals.length} verificados`}
          </span>
        </div>

        {registeredAnimals.length === 0 ? (
          <div className="bg-[#0F141D] border border-dashed border-slate-800 rounded-2xl p-10 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-14 h-14 rounded-xl bg-[#07090E] border border-slate-800 flex items-center justify-center text-emerald-400">
              <Camera className="w-7 h-7" />
            </div>
            <div className="max-w-md space-y-1">
              <h4 className="text-base font-semibold text-white">Aún no has registrado ningún animal</h4>
              <p className="text-xs text-slate-400 leading-relaxed">
                Escanea a tu mascota en ApacheID para generar su ADN visual, asignarle un nombre y emitir su hash de titularidad.
              </p>
            </div>
            <button
              type="button"
              onClick={onNavigateToScanner}
              className="min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-5 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Camera className="w-4 h-4" />
              <span>Ir al Escáner</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {registeredAnimals.map((animal) => (
              <motion.div
                key={animal.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="bg-[#0F141D] border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden transition-colors flex flex-col justify-between"
              >
                <div>
                  {/* Animal Photo Header */}
                  <div className="relative aspect-video w-full bg-black overflow-hidden border-b border-slate-800">
                    <img
                      src={animal.photoUrl}
                      alt={animal.name}
                      onError={(e) => {
                        e.currentTarget.src = shepadoodleImg;
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent" />

                    <div className="absolute top-3 left-3.5 text-[11px] font-mono text-white/90 bg-black/75 border border-slate-700 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                      {animal.isMixedBreed ? (
                        <>
                          <GitMerge className="w-3 h-3 text-amber-400" />
                          <span>Cruza / Mestizo</span>
                        </>
                      ) : (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>Raza Definida</span>
                        </>
                      )}
                    </div>

                    <div className="absolute top-3 right-3.5 bg-black/75 px-2.5 py-1 rounded-md border border-slate-700 text-[11px] font-mono text-slate-200 flex items-center gap-1.5">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>{animal.ownerName || 'Titular'}</span>
                    </div>

                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-xl font-bold text-white tracking-tight truncate">
                          {animal.name}
                        </h4>
                        <p className="text-xs text-emerald-400 font-mono truncate">{animal.breed}</p>
                      </div>

                      {animal.microchipId && (
                        <span className="text-[10px] font-mono bg-black/75 text-slate-200 border border-slate-700 px-2 py-0.5 rounded shrink-0 tabular-nums">
                          CHIP {animal.microchipId}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-5 space-y-4">
                    <div className="bg-[#07090E] border border-slate-800 rounded-xl p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase text-slate-400">
                        <span className="text-emerald-400 font-semibold">Hash de Titularidad</span>
                        <span>SHA-256</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-[#0F141D] border border-slate-800 px-3 py-2 rounded-lg text-xs font-mono text-emerald-300">
                        <span className="truncate select-all">{animal.customOwnershipHash}</span>
                        <button
                          type="button"
                          onClick={() => copyHash(animal.customOwnershipHash, animal.id)}
                          className="text-slate-400 hover:text-white transition-colors cursor-pointer flex items-center gap-1 shrink-0 text-[11px]"
                        >
                          {copiedHashId === animal.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copiado</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copiar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {animal.lineageBreakdown && animal.lineageBreakdown.length > 0 && (
                      <div className="bg-[#07090E] border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-emerald-400 uppercase font-semibold flex items-center gap-1.5">
                            <GitMerge className="w-3.5 h-3.5" />
                            Linaje
                          </span>
                          <span className="text-slate-400 tabular-nums">
                            {animal.lineageBreakdown.length} razas
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {animal.lineageBreakdown.map((item, idx) => {
                            const ref = getBreedReference(item.breed);
                            const photo = item.photoUrl || ref.photoUrl;

                            return (
                              <div
                                key={idx}
                                className="flex items-center gap-2.5 p-2 bg-[#0F141D] border border-slate-800 rounded-lg"
                              >
                                <img
                                  src={photo}
                                  alt={item.breed}
                                  onError={(e) => {
                                    e.currentTarget.src = shepadoodleImg;
                                  }}
                                  className="w-10 h-10 rounded-md object-cover border border-slate-700 shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11px] font-semibold text-white truncate">
                                    {item.breed}
                                  </div>
                                  <div className="text-xs font-mono font-semibold text-emerald-400 tabular-nums">
                                    {item.percentage}%
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {animal.notes && (
                      <p className="text-xs text-slate-300 bg-[#07090E] border border-slate-800 rounded-lg px-3 py-2 italic">
                        "{animal.notes}"
                      </p>
                    )}

                    <div className="bg-[#07090E] border border-slate-800 rounded-lg p-3 flex items-center justify-between gap-2 tabular-nums">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono uppercase text-cyan-400 font-semibold block">
                          N° Oficial de Certificado
                        </span>
                        <div className="font-mono text-xs font-semibold text-white truncate">
                          {animal.certificateNumber ||
                            `${(user?.identificationNumber || animal.ownerId.replace('usr_', '')).trim()}/${
                              registeredAnimals.findIndex((a) => a.id === animal.id) + 1 || 1
                            }/${animal.name.toUpperCase().replace(/\s+/g, '_')}`}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">DNI / ID</span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800 tabular-nums">
                      <span>Registrado: {new Date(animal.registeredAt).toLocaleDateString()}</span>
                      <span className="truncate max-w-[180px]">
                        ADN: {animal.visualDnaHash.slice(0, 10)}...
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-5 pt-4 flex items-center justify-between gap-2 border-t border-slate-800">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => downloadOwnershipCertificate(animal)}
                      disabled={downloadingPdfId === animal.id}
                      className="min-h-[40px] bg-[#07090E] hover:bg-slate-800 border border-slate-700 text-white px-3.5 py-2 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{downloadingPdfId === animal.id ? 'Generando...' : 'Certificado PDF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedAnimalForCert(animal)}
                      className="min-h-[40px] bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Carnet Digital</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(animal)}
                    disabled={deletingId === animal.id}
                    className={`min-h-[40px] px-2.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-mono ${
                      confirmDeleteId === animal.id
                        ? 'bg-red-500/20 border border-red-500/40 text-red-300'
                        : 'text-slate-400 hover:text-red-400 hover:bg-red-500/10'
                    }`}
                    title={confirmDeleteId === animal.id ? 'Pulsa de nuevo para eliminar' : 'Eliminar Registro'}
                  >
                    <Trash2 className="w-4 h-4" />
                    {confirmDeleteId === animal.id && <span>Confirmar</span>}
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* DIGITAL CARNET MODAL */}
      <AnimatePresence>
        {selectedAnimalForCert && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-black/80">
            <div className="absolute inset-0" onClick={() => setSelectedAnimalForCert(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="relative w-full max-w-lg bg-[#0F141D] border border-slate-800 rounded-2xl p-6 shadow-2xl z-10 space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-bold font-mono tracking-wider text-white uppercase">
                    Carnet Digital de Titularidad
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAnimalForCert(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-[#07090E] border border-emerald-500/40 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 text-[11px] font-mono">
                  <span className="font-semibold text-emerald-400">APACHEID · SECOND BIT</span>
                  <span className="text-slate-400">TITULARIDAD OFICIAL</span>
                </div>

                <div className="flex gap-4 items-center">
                  <img
                    src={selectedAnimalForCert.photoUrl}
                    alt={selectedAnimalForCert.name}
                    onError={(e) => {
                      e.currentTarget.src = shepadoodleImg;
                    }}
                    className="w-20 h-20 rounded-xl object-cover border border-slate-700 shrink-0"
                  />

                  <div className="min-w-0">
                    <h4 className="text-xl font-bold text-white truncate">{selectedAnimalForCert.name}</h4>
                    <p className="text-xs text-emerald-400 font-mono truncate">{selectedAnimalForCert.breed}</p>
                    <p className="text-xs text-slate-300 mt-1">
                      Titular: <strong className="text-white">{selectedAnimalForCert.ownerName}</strong>
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono truncate">
                      {selectedAnimalForCert.ownerEmail}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 space-y-1">
                  <div className="text-[10px] font-mono uppercase text-emerald-400 font-semibold">
                    Hash Propio e Inviolable
                  </div>
                  <div className="bg-[#0F141D] border border-slate-800 p-2.5 rounded-lg font-mono text-xs text-emerald-300 select-all break-all">
                    {selectedAnimalForCert.customOwnershipHash}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => downloadOwnershipCertificate(selectedAnimalForCert)}
                className="w-full min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <FileDown className="w-4 h-4" />
                <span>Descargar Certificado PDF</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* GOOGLE ACCOUNT LINKING MODAL */}
      <AnimatePresence>
        {isLinkGoogleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-black/80">
            <div
              className="absolute inset-0"
              onClick={() => {
                if (!isLinkingGoogle) {
                  setIsLinkGoogleModalOpen(false);
                  setLinkFeedbackMsg(null);
                }
              }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-md bg-[#0F141D] border border-slate-800 rounded-2xl p-6 shadow-2xl z-10 space-y-4 overflow-hidden"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-white flex items-center justify-center">
                    <GoogleIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Asociar Cuenta de Google</h3>
                    <p className="text-[11px] text-slate-400">
                      Vincula tu identidad Google a tu API Key actual
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsLinkGoogleModalOpen(false);
                    setLinkFeedbackMsg(null);
                  }}
                  className="p-2 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {linkFeedbackMsg && (
                <div
                  className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                    linkFeedbackMsg.error
                      ? 'bg-red-500/10 border border-red-500/30 text-red-400'
                      : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                  }`}
                >
                  {linkFeedbackMsg.error ? (
                    <span className="font-semibold">Error:</span>
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span>{linkFeedbackMsg.text}</span>
                </div>
              )}

              <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="uppercase text-emerald-400 font-semibold">Google OAuth 2.0</span>
                  <span className="text-slate-400">Verificación Segura</span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center shrink-0">
                    <GoogleIcon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">Vincular Cuenta Google</div>
                    <div className="text-[11px] text-slate-400">
                      Selecciona tu cuenta de Google en la ventana emergente.
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isLinkingGoogle}
                  onClick={async () => {
                    setIsLinkingGoogle(true);
                    setLinkFeedbackMsg(null);
                    const ok = await linkGoogleAccount();
                    setIsLinkingGoogle(false);
                    if (ok) {
                      setLinkFeedbackMsg({ text: '¡Cuenta Google vinculada exitosamente con tu perfil!' });
                      setTimeout(() => {
                        setIsLinkGoogleModalOpen(false);
                      }, 1500);
                    } else {
                      setLinkFeedbackMsg({ text: 'No se pudo completar la vinculación con Google.', error: true });
                    }
                  }}
                  className="w-full min-h-[42px] py-2.5 bg-white hover:bg-slate-100 text-slate-900 font-semibold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-40"
                >
                  {isLinkingGoogle ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Vinculando con Google...</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Seleccionar Cuenta de Google</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsLinkGoogleModalOpen(false);
                  setLinkFeedbackMsg(null);
                }}
                className="w-full min-h-[40px] py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded-xl transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
