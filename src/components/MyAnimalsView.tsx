import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldCheck,
  Key,
  Copy,
  Check,
  RefreshCw,
  Plus,
  FileDown,
  Trash2,
  ExternalLink,
  Info,
  Camera,
  GitMerge,
  Award,
  Sparkles,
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
    linkGoogleAccount,
    unlinkGoogleAccount
  } = useAuth();

  const [showApiKey, setShowApiKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [copiedHashId, setCopiedHashId] = useState<string | null>(null);
  const [isRegeneratingKey, setIsRegeneratingKey] = useState(false);
  const [selectedAnimalForCert, setSelectedAnimalForCert] = useState<RegisteredAnimal | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);

  // Google Account Linking State
  const [isLinkGoogleModalOpen, setIsLinkGoogleModalOpen] = useState(false);
  const [customLinkGoogleEmail, setCustomLinkGoogleEmail] = useState('');
  const [customLinkGoogleName, setCustomLinkGoogleName] = useState('');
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
    if (!window.confirm('¿Deseas regenerar tu API Key personal? La clave anterior dejará de ser válida para nuevas solicitudes.')) {
      return;
    }
    setIsRegeneratingKey(true);
    await regenerateApiKey();
    setIsRegeneratingKey(false);
  };

  const handleDelete = async (animal: RegisteredAnimal) => {
    if (!window.confirm(`¿Estás seguro de que deseas eliminar el registro de titularidad de "${animal.name}"? Esta acción desvinculará tu hash de propiedad.`)) {
      return;
    }
    setDeletingId(animal.id);
    await deleteRegisteredAnimal(animal.id);
    setDeletingId(null);
  };

  // Generador de Certificado PDF de Titularidad Oficial
  const downloadOwnershipCertificate = (animal: RegisteredAnimal) => {
    setDownloadingPdfId(animal.id);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Fondo oscuro elegante de alta seguridad
      doc.setFillColor(10, 15, 20);
      doc.rect(0, 0, 210, 297, 'F');

      // Borde exterior cibernético esmeralda
      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(1.8);
      doc.rect(12, 12, 186, 273);

      doc.setDrawColor(30, 41, 59);
      doc.setLineWidth(0.5);
      doc.rect(15, 15, 180, 267);

      // Calcular número de certificado si no viene persistido: DNI/Indice o DNI/Nombre
      const personId = (user?.identificationNumber || animal.ownerId.replace('usr_', '')).trim();
      const animalIndex = registeredAnimals.findIndex((a) => a.id === animal.id) + 1 || 1;
      const safePetName = animal.name.trim().toUpperCase().replace(/\s+/g, '_');
      const certNumber = animal.certificateNumber || `${personId}/${animalIndex}/${safePetName}`;

      // Cabecera institucional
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

      // Línea divisoria
      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(0.8);
      doc.line(22, 46, 188, 46);

      // Declaración de Propiedad destacada
      doc.setFillColor(18, 24, 32);
      doc.roundedRect(22, 50, 166, 27, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(10.5);
      doc.text('DECLARACIÓN OFICIAL DE DOMINIO Y PROPIEDAD DIGITAL:', 27, 58);
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(10);
      doc.text(
        `Se certifica que el animal "${animal.name.toUpperCase()}" (${animal.breed})`,
        27,
        64
      );
      doc.setTextColor(200, 210, 220);
      doc.setFontSize(8.5);
      const ownerDniText = user?.identificationNumber ? ` • DNI: ${user.identificationNumber}` : '';
      doc.text(
        `es propiedad exclusiva y acreditada de ${animal.ownerName}${ownerDniText} (${animal.ownerEmail}).`,
        27,
        71
      );

      // Fotograma y Ficha del Animal
      doc.setFillColor(18, 24, 32);
      doc.roundedRect(22, 80, 166, 75, 2, 2, 'F');

      // Intentar agregar imagen del animal si es válida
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
      } catch {
        // En caso de que el formato de imagen local difiera
      }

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

      // Desglose de Linaje o Cruza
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

      // Bloque de Firma Criptográfica y API Key del Usuario
      doc.setFillColor(16, 185, 129);
      doc.roundedRect(22, 206, 166, 32, 2, 2, 'F');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(8.5);
      doc.text('HASH CRIPTOGRÁFICO ÚNICO E INMUTABLE DE TITULARIDAD:', 28, 214);
      doc.setFontSize(11);
      doc.text(animal.customOwnershipHash, 28, 222);

      doc.setFontSize(7.5);
      doc.text(`Firma Digital HMAC emitida con API Key de Usuario: ${animal.signature || 'FIRMADO_OK'}`, 28, 229);
      doc.text(`ID Titular: ${animal.ownerId} • N° Identificación (DNI): ${personId} • Email: ${animal.ownerEmail}`, 28, 234);

      // Pie de Certificado
      doc.setTextColor(120, 130, 140);
      doc.setFontSize(7.5);
      doc.text('Certificado digital expedido conforme a las medidas de seguridad y verificación biométrica ApacheID de Second Bit.', 22, 258);
      doc.text(`Identificador de Archivo Oficial: ${certNumber} • Validable en la Red Nexus de ApacheID.`, 22, 263);
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(7);
      doc.text('Propiedad intelectual HUAPI Rodríguez • @huapirodriguez (fundador SecondBit) • (EL LÍMITE ES SOLO TU MENTE)', 22, 269);

      // Nombre de archivo con el mismo número de identificación de la persona / 1 o nombre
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
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="max-w-6xl mx-auto space-y-8"
    >
      {/* HEADER & SECURITY MEASURE EXPLANATION */}
      <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-md relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 pb-6 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold">
                MEDIDAS DE SEGURIDAD & TITULARIDAD BIOMÉTRICA
              </span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              Mis Animales Registrados
            </h2>
            <p className="text-sm text-white/60 mt-1 max-w-2xl leading-relaxed">
              Sistema de acreditación de propiedad por ADN visual. Cada propietario posee una cuenta protegida y una{' '}
              <strong className="text-emerald-400 font-bold">API Key única</strong> que firma digitalmente a su animal con un{' '}
              <strong className="text-white font-bold">Hash propio e inviolable</strong> con el nombre que elija.
            </p>
          </div>

          <button
            onClick={onNavigateToScanner}
            className="bg-emerald-500 hover:bg-emerald-400 text-black px-5 py-3 rounded-2xl font-bold text-xs uppercase tracking-wider flex items-center gap-2.5 shadow-lg shadow-emerald-500/20 cursor-pointer transition-all hover:scale-[1.02] shrink-0"
          >
            <Camera className="w-4 h-4" />
            <span>Escanear y Registrar Animal</span>
          </button>
        </div>

        {/* USER API KEY & IDENTITY BADGE */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* API Key Box */}
          <div className="md:col-span-2 bg-black/60 border border-emerald-500/30 rounded-2xl p-4 shadow-inner">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-mono text-white/90 font-bold uppercase tracking-wider">
                  Tu API Key Criptográfica Personal
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="text-[11px] font-mono text-white/50 hover:text-white px-2 py-0.5 rounded bg-white/5 transition-colors cursor-pointer"
                >
                  {showApiKey ? 'Ocultar' : 'Mostrar'}
                </button>
                {isAuthenticated && (
                  <button
                    onClick={handleRegenerateKey}
                    disabled={isRegeneratingKey}
                    className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors cursor-pointer"
                    title="Regenerar clave"
                  >
                    <RefreshCw className={`w-3 h-3 ${isRegeneratingKey ? 'animate-spin' : ''}`} />
                    <span>Regenerar</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 font-mono text-xs">
              <span className="text-emerald-400 truncate select-all">
                {showApiKey
                  ? user.apiKey || 'No generada'
                  : user.apiKey
                  ? user.apiKey.slice(0, 10) + '••••••••••••••••••••••••••••••••'
                  : 'Inicia sesión para obtener tu API'}
              </span>
              <button
                onClick={copyApiKey}
                className="text-white/40 hover:text-white transition-colors cursor-pointer flex items-center gap-1 shrink-0 text-[11px]"
                title="Copiar API Key"
              >
                {copiedKey ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-400 font-bold">Copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-[10px] text-white/40 font-mono mt-2">
              Esta clave firma digitalmente cada registro en la red. Úsala en tus peticiones REST con la cabecera:{' '}
              <code className="text-emerald-400/90 font-bold">X-API-Key: {user.apiKey ? user.apiKey.slice(0, 12) + '...' : 'clave'}</code>
            </p>
          </div>

          {/* Owner Status Box */}
          <div className="bg-black/60 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono uppercase text-white/40">Titular Certificado</span>
                {user.authProvider === 'google' || user.googleEmail ? (
                  <span className="text-[9px] font-mono bg-white/10 text-white border border-white/20 px-1.5 py-0.2 rounded-full flex items-center gap-1">
                    <GoogleIcon className="w-2.5 h-2.5" />
                    <span>Google</span>
                  </span>
                ) : user.phoneNumber ? (
                  <span className="text-[9px] font-mono bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded-full flex items-center gap-1">
                    <Smartphone className="w-2.5 h-2.5" />
                    <span>Móvil</span>
                  </span>
                ) : null}
              </div>

              <div className="font-bold text-white text-sm flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="truncate">{user.name || user.email}</span>
              </div>

              {/* Show DNI / Personal Identification */}
              {user.identificationNumber && (
                <div className="text-[11px] text-cyan-300 font-mono truncate flex items-center gap-1 mt-0.5">
                  <span className="text-white/40">DNI / Identificación:</span>
                  <span className="font-bold text-white">{user.identificationNumber}</span>
                </div>
              )}

              {/* Show Birth Date if available */}
              {user.birthDate && (
                <div className="text-[10px] text-white/50 font-mono truncate flex items-center gap-1">
                  <span>Nacimiento:</span>
                  <span>{user.birthDate}</span>
                </div>
              )}

              {/* Show Google status */}
              {user.googleEmail || user.authProvider === 'google' ? (
                <div className="text-[11px] text-white/70 font-mono truncate flex items-center gap-1 mt-1">
                  <GoogleIcon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{user.googleEmail || user.email}</span>
                  <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                </div>
              ) : null}

              {/* Show Phone status */}
              {user.phoneNumber && (
                <div className="text-[11px] text-emerald-400/90 font-mono truncate flex items-center gap-1 mt-0.5">
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>{user.phoneNumber}</span>
                </div>
              )}

              {/* Link Google button if not yet linked */}
              {isAuthenticated && !user.googleEmail && user.authProvider !== 'google' && (
                <button
                  id="btn-open-link-google"
                  onClick={() => {
                    setLinkFeedbackMsg(null);
                    setIsLinkGoogleModalOpen(true);
                  }}
                  className="mt-2 text-[11px] font-mono bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded-lg border border-white/15 flex items-center gap-1.5 cursor-pointer transition-colors w-full justify-center"
                >
                  <GoogleIcon className="w-3 h-3" />
                  <span>Asociar Cuenta Google</span>
                </button>
              )}
            </div>

            <div className="pt-2 border-t border-white/5 flex items-center justify-between text-xs font-mono mt-2">
              <span className="text-white/40">Animales Activos:</span>
              <span className="text-emerald-400 font-bold">{registeredAnimals.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* NON-AUTHENTICATED NOTICE */}
      {!isAuthenticated && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-white">¿Quieres registrar a tu propio animal con tu API?</h4>
              <p className="text-xs text-white/60">
                Inicia sesión o crea una cuenta gratis para obtener tu clave criptográfica y asignarle un hash único a tu mascota.
              </p>
            </div>
          </div>
          <button
            onClick={openAuthModal}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 text-black font-bold text-xs uppercase tracking-wider hover:bg-emerald-400 transition-colors shrink-0 cursor-pointer shadow"
          >
            Iniciar Sesión / Registro
          </button>
        </div>
      )}

      {/* REGISTERED ANIMALS SECTION */}
      <div>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-400" />
            <h3 className="text-lg font-bold text-white tracking-wide">
              Animales Declarados bajo tu Titularidad ({registeredAnimals.length})
            </h3>
          </div>
          <span className="text-xs font-mono text-white/40">
            {registeredAnimals.length === 1 ? '1 ejemplar verificado' : `${registeredAnimals.length} ejemplares verificados`}
          </span>
        </div>

        {registeredAnimals.length === 0 ? (
          /* Empty State */
          <div className="bg-white/5 border border-dashed border-white/10 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400 shadow-inner">
              <Camera className="w-8 h-8 opacity-80" />
            </div>
            <div className="max-w-md">
              <h4 className="text-base font-bold text-white mb-1">Aún no has registrado ningún animal</h4>
              <p className="text-xs text-white/50 leading-relaxed">
                Tómale una fotografía o escanea a tu perro con el motor biométrico ApacheID. El sistema emitirá su ADN
                visual, le asignará el nombre que tú le pongas y creará un Hash Propio e Inviolable que certifica que el animal te pertenece.
              </p>
            </div>
            <button
              onClick={onNavigateToScanner}
              className="bg-emerald-500 hover:bg-emerald-400 text-black px-6 py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer transition-transform hover:scale-105"
            >
              <Camera className="w-4 h-4" />
              <span>Escanear y Registrar a mi Mascota</span>
            </button>
          </div>
        ) : (
          /* Grid of Animals */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {registeredAnimals.map((animal) => (
              <motion.div
                key={animal.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white/5 border border-white/10 hover:border-emerald-500/40 rounded-3xl overflow-hidden shadow-xl transition-all group flex flex-col justify-between"
              >
                <div>
                  {/* Animal Image & Overlays */}
                  <div className="relative aspect-video w-full bg-black overflow-hidden border-b border-white/10">
                    <img
                      src={animal.photoUrl}
                      alt={animal.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                    {/* Cybernetic HUD Targets */}
                    <div className="absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 border-emerald-400 pointer-events-none" />
                    <div className="absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 border-emerald-400 pointer-events-none" />
                    <div className="absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 border-emerald-400 pointer-events-none" />
                    <div className="absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 border-emerald-400 pointer-events-none" />

                    {/* Breed & Mixed Badges */}
                    <div className="absolute top-3 left-3.5 flex items-center gap-2">
                      {animal.isMixedBreed ? (
                        <span className="bg-amber-500/30 border border-amber-500/50 text-amber-300 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold flex items-center gap-1 shadow">
                          <GitMerge className="w-3 h-3 text-amber-400" />
                          Cruza / Mestizo
                        </span>
                      ) : (
                        <span className="bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 backdrop-blur-md px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold flex items-center gap-1 shadow">
                          <Check className="w-3 h-3 text-emerald-400" />
                          Raza Definida
                        </span>
                      )}
                    </div>

                    {/* Owner Badge */}
                    <div className="absolute top-3 right-3.5 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/15 text-[10px] font-mono text-white/90 flex items-center gap-1.5">
                      <ShieldCheck className="w-3 h-3 text-emerald-400" />
                      <span>{animal.ownerName || 'Titular'}</span>
                    </div>

                    {/* Pet Name Banner */}
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                      <div>
                        <h4 className="text-2xl font-black text-white tracking-tight drop-shadow-md">
                          {animal.name}
                        </h4>
                        <p className="text-xs text-emerald-400 font-mono font-bold drop-shadow">
                          {animal.breed}
                        </p>
                      </div>

                      {animal.microchipId && (
                        <span className="text-[10px] font-mono bg-white/10 backdrop-blur-md text-white/80 border border-white/20 px-2 py-0.5 rounded-md">
                          CHIP: {animal.microchipId}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-4">
                    {/* Unique Ownership Hash Box */}
                    <div className="bg-black/50 border border-emerald-500/30 rounded-2xl p-3.5">
                      <div className="flex items-center justify-between text-[10px] font-mono uppercase text-emerald-400 mb-1.5">
                        <span className="font-bold flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-emerald-400" />
                          Hash Propio y Único de Titularidad
                        </span>
                        <span className="text-white/40">SHA-256</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-xl text-xs font-mono text-emerald-300">
                        <span className="truncate select-all font-bold">{animal.customOwnershipHash}</span>
                        <button
                          onClick={() => copyHash(animal.customOwnershipHash, animal.id)}
                          className="text-white/60 hover:text-white transition-colors cursor-pointer flex items-center gap-1 shrink-0 text-[11px]"
                          title="Copiar Hash"
                        >
                          {copiedHashId === animal.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400 font-bold">Copiado</span>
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

                    {/* Lineage or Mixed Traits if available with Parent Photos */}
                    {animal.lineageBreakdown && animal.lineageBreakdown.length > 0 && (
                      <div className="bg-black/40 border border-white/10 rounded-2xl p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold flex items-center gap-1.5">
                            <GitMerge className="w-3.5 h-3.5 text-emerald-400" />
                            Composición de Cruza / Linaje
                          </span>
                          <span className="text-[9px] font-mono text-white/50 bg-white/5 px-2 py-0.5 rounded">
                            {animal.lineageBreakdown.length} razas parentales
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {animal.lineageBreakdown.map((item, idx) => {
                            const ref = getBreedReference(item.breed);
                            const photo = item.photoUrl || ref.photoUrl;

                            return (
                              <div
                                key={idx}
                                className="flex items-center gap-2.5 p-2 bg-white/5 border border-white/5 rounded-xl hover:border-emerald-500/30 transition-colors"
                              >
                                <img
                                  src={photo}
                                  alt={item.breed}
                                  className="w-10 h-10 rounded-lg object-cover border border-white/10 shrink-0"
                                  crossOrigin="anonymous"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11px] font-bold text-white truncate leading-tight">
                                    {item.breed}
                                  </div>
                                  <div className="text-xs font-mono font-bold text-emerald-400 mt-0.5">
                                    {item.percentage}%
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Notes if present */}
                    {animal.notes && (
                      <p className="text-xs text-white/60 italic bg-white/[0.02] border-l-2 border-emerald-500/50 pl-3 py-1 font-sans">
                        "{animal.notes}"
                      </p>
                    )}

                    {/* Official Certificate Number Badge */}
                    <div className="bg-black/70 border border-cyan-500/30 rounded-xl p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[9px] font-mono uppercase text-cyan-400 font-bold block">
                          N° Oficial Certificado de Propiedad
                        </span>
                        <div className="font-mono text-xs font-bold text-white truncate">
                          {animal.certificateNumber ||
                            `${(user?.identificationNumber || animal.ownerId.replace('usr_', '')).trim()}/${
                              registeredAnimals.findIndex((a) => a.id === animal.id) + 1 || 1
                            }/${animal.name.toUpperCase().replace(/\s+/g, '_')}`}
                        </div>
                      </div>
                      <span className="text-[9px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded font-bold shrink-0">
                        DNI / ID
                      </span>
                    </div>

                    {/* Registration metadata */}
                    <div className="flex items-center justify-between text-[10px] font-mono text-white/40 pt-2 border-t border-white/5">
                      <span>Registrado: {new Date(animal.registeredAt).toLocaleDateString()}</span>
                      <span className="truncate max-w-[180px]">ADN: {animal.visualDnaHash.slice(0, 10)}...</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-5 pt-0 flex items-center justify-between gap-3 border-t border-white/5 pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => downloadOwnershipCertificate(animal)}
                      disabled={downloadingPdfId === animal.id}
                      className="bg-white/10 hover:bg-white/20 text-white px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{downloadingPdfId === animal.id ? 'Generando...' : 'Certificado PDF'}</span>
                    </button>

                    <button
                      onClick={() => setSelectedAnimalForCert(animal)}
                      className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Ver Carnet Digital"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Carnet Digital</span>
                    </button>
                  </div>

                  <button
                    onClick={() => handleDelete(animal)}
                    disabled={deletingId === animal.id}
                    className="p-2 rounded-xl text-white/30 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    title="Eliminar Registro"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* DIGITAL CARNET / BADGE MODAL */}
      <AnimatePresence>
        {selectedAnimalForCert && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="absolute inset-0" onClick={() => setSelectedAnimalForCert(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#111] border border-emerald-500/40 rounded-3xl p-6 shadow-2xl z-10 space-y-6"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-bold font-mono tracking-wider text-white uppercase">
                    Carnet Digital de Titularidad
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedAnimalForCert(null)}
                  className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Carnet Card */}
              <div className="bg-gradient-to-br from-black via-zinc-900 to-black border-2 border-emerald-500/50 rounded-2xl p-5 relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

                <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
                  <div className="text-xs font-mono font-bold text-emerald-400">APACHEID • SECOND BIT</div>
                  <span className="text-[10px] font-mono text-white/50">TITULARIDAD OFICIAL</span>
                </div>

                <div className="flex gap-4 items-center">
                  <div className="w-24 h-24 rounded-xl overflow-hidden border border-emerald-500/40 shrink-0">
                    <img
                      src={selectedAnimalForCert.photoUrl}
                      alt={selectedAnimalForCert.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="min-w-0">
                    <h4 className="text-xl font-black text-white truncate">{selectedAnimalForCert.name}</h4>
                    <p className="text-xs text-emerald-400 font-mono truncate">{selectedAnimalForCert.breed}</p>
                    <p className="text-[11px] text-white/70 mt-1">
                      Propietario: <strong className="text-white">{selectedAnimalForCert.ownerName}</strong>
                    </p>
                    <p className="text-[10px] text-white/40 font-mono truncate">{selectedAnimalForCert.ownerEmail}</p>
                  </div>
                </div>

                {/* Hash block */}
                <div className="mt-4 pt-3 border-t border-white/10">
                  <div className="text-[9px] font-mono uppercase text-emerald-400 font-bold mb-1">
                    Hash Propio e Inviolable
                  </div>
                  <div className="bg-emerald-500/10 border border-emerald-500/30 p-2 rounded-lg font-mono text-xs text-emerald-300 font-bold select-all">
                    {selectedAnimalForCert.customOwnershipHash}
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    downloadOwnershipCertificate(selectedAnimalForCert);
                  }}
                  className="w-full bg-emerald-500 hover:bg-emerald-400 text-black py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Descargar Certificado Oficial en PDF</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* GOOGLE ACCOUNT LINKING MODAL */}
      <AnimatePresence>
        {isLinkGoogleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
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
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-md bg-[#111] border border-white/20 rounded-3xl p-6 shadow-2xl z-10 space-y-4 overflow-hidden"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow">
                    <GoogleIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Asociar Cuenta de Google
                    </h3>
                    <p className="text-[11px] text-white/50">
                      Vincula tu identidad Google a tu API Key actual
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsLinkGoogleModalOpen(false);
                    setLinkFeedbackMsg(null);
                  }}
                  className="p-1 rounded-lg text-white/40 hover:text-white transition-colors cursor-pointer"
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
                    <span className="font-bold">Error:</span>
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  <span>{linkFeedbackMsg.text}</span>
                </div>
              )}

              {/* Detected Google Account 1-Click Card */}
              <div className="bg-white/5 border border-white/10 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">
                    Cuenta Detectada
                  </span>
                  <span className="text-[10px] text-white/40 font-mono">Recomendada</span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow shrink-0">
                    <GoogleIcon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white">Nahuel Costa</div>
                    <div className="text-[11px] text-white/60 font-mono truncate">
                      nahuelrcosta@gmail.com
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isLinkingGoogle}
                  onClick={async () => {
                    setIsLinkingGoogle(true);
                    setLinkFeedbackMsg(null);
                    const ok = await linkGoogleAccount('nahuelrcosta@gmail.com', 'Nahuel Costa');
                    setIsLinkingGoogle(false);
                    if (ok) {
                      setLinkFeedbackMsg({ text: '¡Cuenta Google vinculada exitosamente con tu perfil!' });
                      setTimeout(() => {
                        setIsLinkGoogleModalOpen(false);
                      }, 1500);
                    } else {
                      setLinkFeedbackMsg({ text: 'No se pudo vincular la cuenta Google.', error: true });
                    }
                  }}
                  className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-900 font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow disabled:opacity-40"
                >
                  {isLinkingGoogle ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Vinculando...</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Vincular con Nahuel Costa</span>
                    </>
                  )}
                </button>
              </div>

              {/* Or custom Google account */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!customLinkGoogleEmail) return;
                  setIsLinkingGoogle(true);
                  setLinkFeedbackMsg(null);
                  const ok = await linkGoogleAccount(
                    customLinkGoogleEmail,
                    customLinkGoogleName || undefined
                  );
                  setIsLinkingGoogle(false);
                  if (ok) {
                    setLinkFeedbackMsg({ text: '¡Cuenta Google vinculada exitosamente!' });
                    setTimeout(() => {
                      setIsLinkGoogleModalOpen(false);
                    }, 1500);
                  } else {
                    setLinkFeedbackMsg({ text: 'Error al asociar cuenta de Google.', error: true });
                  }
                }}
                className="space-y-3 pt-1"
              >
                <div>
                  <label className="text-[11px] font-medium text-white/70 block mb-1">
                    O ingresar otra cuenta de Google
                  </label>
                  <input
                    type="email"
                    required
                    value={customLinkGoogleEmail}
                    onChange={(e) => setCustomLinkGoogleEmail(e.target.value)}
                    placeholder="otro-correo@gmail.com"
                    className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/20 outline-none font-mono"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsLinkGoogleModalOpen(false);
                      setLinkFeedbackMsg(null);
                    }}
                    className="w-1/3 py-2 bg-white/5 hover:bg-white/10 text-white/70 text-xs rounded-xl transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isLinkingGoogle || !customLinkGoogleEmail}
                    className="w-2/3 py-2 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    {isLinkingGoogle ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Link2 className="w-3.5 h-3.5" />
                    )}
                    <span>Asociar esta Cuenta</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
