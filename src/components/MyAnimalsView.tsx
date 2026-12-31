import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  PawPrint,
  FileDown,
  Trash2,
  Camera,
  Pencil,
  Megaphone,
  X,
  Upload,
  Check,
  Syringe,
  Scale,
  Calendar,
  Phone,
  MapPin,
  Loader2,
  LogIn
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuth } from '../context/AuthContext';
import { RegisteredAnimal } from '../types';
import shepadoodleImg from '../assets/images/shepadoodle_dog_1790366061065.jpg';

interface MyAnimalsViewProps {
  onNavigateToScanner: () => void;
}

async function compressPetPhoto(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const maxDim = 640;
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function loadImageDataUrlForPdf(src: string): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:image/jpeg') || src.startsWith('data:image/png')) return src;

  return await new Promise<string | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxDim = 700;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export default function MyAnimalsView({ onNavigateToScanner }: MyAnimalsViewProps) {
  const {
    user,
    isAuthenticated,
    registeredAnimals,
    updateRegisteredAnimal,
    deleteRegisteredAnimal,
    openAuthModal
  } = useAuth();

  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);

  // Edit pet modal state
  const [editingAnimal, setEditingAnimal] = useState<RegisteredAnimal | null>(null);
  const [editName, setEditName] = useState('');
  const [editPhoto, setEditPhoto] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editVaccines, setEditVaccines] = useState('');
  const [editMicrochip, setEditMicrochip] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Lost pet poster modal state
  const [posterAnimal, setPosterAnimal] = useState<RegisteredAnimal | null>(null);
  const [posterPhone, setPosterPhone] = useState('');
  const [posterZone, setPosterZone] = useState('');
  const [posterMessage, setPosterMessage] = useState('');
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);

  const showToast = (msg: string) => {
    setSavedToast(msg);
    setTimeout(() => setSavedToast(null), 2600);
  };

  const openEditModal = (animal: RegisteredAnimal) => {
    setEditingAnimal(animal);
    setEditName(animal.name);
    setEditPhoto(animal.photoUrl || shepadoodleImg);
    setEditAge(animal.age || '');
    setEditWeight(animal.weight || '');
    setEditVaccines(animal.vaccines || '');
    setEditMicrochip(animal.microchipId || '');
    setEditNotes(animal.notes || '');
    setEditError(null);
  };

  const handleEditPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressPetPhoto(file);
      setEditPhoto(compressed);
    } catch {
      setEditError('No pudimos cargar esa foto. Probá con otra imagen.');
    }
    e.target.value = '';
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnimal) return;
    if (!editName.trim()) {
      setEditError('Escribí el nombre de tu mascota.');
      return;
    }
    setIsSavingEdit(true);
    setEditError(null);
    try {
      await updateRegisteredAnimal(editingAnimal.id, {
        name: editName.trim(),
        photoUrl: editPhoto,
        age: editAge,
        weight: editWeight,
        vaccines: editVaccines,
        microchipId: editMicrochip,
        notes: editNotes
      });
      setEditingAnimal(null);
      showToast(`Guardamos los datos de ${editName.trim()}.`);
    } catch (err: any) {
      setEditError(err?.message || 'No se pudieron guardar los cambios.');
    } finally {
      setIsSavingEdit(false);
    }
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
    showToast(`${animal.name} se eliminó de tu lista.`);
  };

  const openPosterModal = (animal: RegisteredAnimal) => {
    setPosterAnimal(animal);
    setPosterPhone(user?.phoneNumber || '');
    setPosterZone('');
    setPosterMessage('Es muy amigable. Si lo ves, por favor llamanos o escribinos por WhatsApp.');
  };

  const generateLostPetPosterPdf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!posterAnimal) return;
    setIsGeneratingPoster(true);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;

      // Top urgent banner
      doc.setFillColor(220, 38, 38);
      doc.rect(0, 0, pageW, 38, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(34);
      doc.text('¡MASCOTA PERDIDA!', pageW / 2, 22, { align: 'center' });
      doc.setFontSize(13);
      doc.setFont('helvetica', 'normal');
      doc.text('Ayudanos a que vuelva a casa', pageW / 2, 31, { align: 'center' });

      // Pet name
      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(30);
      doc.text(posterAnimal.name.toUpperCase(), pageW / 2, 54, { align: 'center' });

      doc.setFontSize(13);
      doc.setTextColor(71, 85, 105);
      doc.setFont('helvetica', 'normal');
      doc.text(posterAnimal.breed || 'Mascota', pageW / 2, 62, { align: 'center' });

      // Photo frame
      const imgData = await loadImageDataUrlForPdf(posterAnimal.photoUrl || shepadoodleImg);
      if (imgData) {
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(35, 70, 140, 105, 4, 4, 'F');
        const fmt = imgData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(imgData, fmt, 38, 73, 134, 99, undefined, 'FAST');
      }

      // Key info rows
      let y = 188;
      doc.setTextColor(15, 23, 42);
      const details: string[] = [];
      if (posterAnimal.age) details.push(`Edad: ${posterAnimal.age}`);
      if (posterAnimal.weight) details.push(`Peso: ${posterAnimal.weight}`);
      if (posterAnimal.microchipId) details.push(`Chapita / Chip: ${posterAnimal.microchipId}`);
      if (details.length > 0) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text(details.join('   ·   '), pageW / 2, y, { align: 'center' });
        y += 10;
      }

      if (posterAnimal.uniqueMarks && posterAnimal.uniqueMarks.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(51, 65, 85);
        const marksText = `Señas particulares: ${posterAnimal.uniqueMarks.slice(0, 3).join(', ')}`;
        const wrappedMarks = doc.splitTextToSize(marksText, 165);
        doc.text(wrappedMarks, pageW / 2, y, { align: 'center' });
        y += wrappedMarks.length * 6 + 4;
      }

      if (posterZone.trim()) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(180, 83, 9);
        doc.text(`Visto por última vez: ${posterZone.trim()}`, pageW / 2, y, { align: 'center' });
        y += 10;
      }

      if (posterMessage.trim()) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(12);
        doc.setTextColor(51, 65, 85);
        const wrappedMsg = doc.splitTextToSize(posterMessage.trim(), 165);
        doc.text(wrappedMsg, pageW / 2, y, { align: 'center' });
        y += wrappedMsg.length * 6 + 6;
      }

      // Contact box
      const boxY = Math.max(y, 232);
      doc.setFillColor(16, 185, 129);
      doc.roundedRect(20, boxY, 170, 36, 4, 4, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('SI LO VISTE, LLAMÁ O ESCRIBÍ A:', pageW / 2, boxY + 11, { align: 'center' });
      doc.setFontSize(26);
      doc.text(posterPhone.trim() || user?.email || 'Contacto del dueño', pageW / 2, boxY + 26, {
        align: 'center'
      });

      // Subtle footer
      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.setFont('helvetica', 'normal');
      doc.text(
        `Cartel generado con ApacheID · ${new Date().toLocaleDateString('es-AR')}`,
        pageW / 2,
        286,
        { align: 'center' }
      );

      const safeName = posterAnimal.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      doc.save(`cartel_perdida_${safeName || 'mascota'}.pdf`);
      setPosterAnimal(null);
      showToast(`Cartel PDF de ${posterAnimal.name} descargado.`);
    } catch {
      showToast('No pudimos generar el cartel PDF. Intentá nuevamente.');
    } finally {
      setIsGeneratingPoster(false);
    }
  };

  const downloadPetSheetPdf = async (animal: RegisteredAnimal) => {
    setDownloadingPdfId(animal.id);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = 210;

      doc.setFillColor(5, 150, 105);
      doc.rect(0, 0, pageW, 28, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text(`Ficha de ${animal.name}`, 18, 18);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('ApacheID · Cuaderno de mascota', pageW - 18, 18, { align: 'right' });

      const imgData = await loadImageDataUrlForPdf(animal.photoUrl || shepadoodleImg);
      if (imgData) {
        const fmt = imgData.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(imgData, fmt, 18, 38, 60, 48, undefined, 'FAST');
      }

      doc.setTextColor(15, 23, 42);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.text(animal.name, 86, 46);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(71, 85, 105);
      doc.text(`Raza / Cruza: ${animal.breed || 'Sin especificar'}`, 86, 54);
      doc.text(`Dueño/a: ${animal.ownerName || user?.name || 'Sin especificar'}`, 86, 62);
      if (animal.age) doc.text(`Edad: ${animal.age}`, 86, 70);
      if (animal.weight) doc.text(`Peso: ${animal.weight}`, 86, 78);

      let y = 100;
      const writeSection = (title: string, body: string) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(5, 150, 105);
        doc.text(title, 18, y);
        y += 6;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(11);
        doc.setTextColor(30, 41, 59);
        const lines = doc.splitTextToSize(body, 174);
        doc.text(lines, 18, y);
        y += lines.length * 6 + 8;
      };

      writeSection('Vacunas y salud', animal.vaccines || 'Sin vacunas cargadas todavía.');
      if (animal.microchipId) writeSection('Chip o chapita', animal.microchipId);
      if (animal.uniqueMarks && animal.uniqueMarks.length > 0) {
        writeSection('Señas particulares', animal.uniqueMarks.join(' · '));
      }
      if (animal.notes) writeSection('Notas y cuidados', animal.notes);

      doc.setFontSize(9);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `Fecha de emisión: ${new Date().toLocaleDateString('es-AR')} · ApacheID`,
        pageW / 2,
        285,
        { align: 'center' }
      );

      const safeName = animal.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
      doc.save(`ficha_${safeName || 'mascota'}.pdf`);
      showToast(`Ficha PDF de ${animal.name} descargada.`);
    } finally {
      setDownloadingPdfId(null);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="space-y-6"
    >
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Mis mascotas
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Guardá la foto, edad, peso y vacunas de cada mascota, o armá un cartel si se pierde.
          </p>
        </div>

        <button
          id="btn-my-animals-scan"
          type="button"
          onClick={onNavigateToScanner}
          className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-sm"
        >
          <Camera className="w-4 h-4" />
          <span>Escanear mascota</span>
        </button>
      </div>

      {/* Friendly save confirmation */}
      <AnimatePresence>
        {savedToast && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-medium"
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{savedToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gentle login prompt if browsing as guest */}
      {!isAuthenticated && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-slate-900">
              Iniciá sesión para no perder tus fichas
            </div>
            <p className="text-xs text-slate-600">
              Con tu cuenta podés guardar tus mascotas y acceder desde cualquier dispositivo.
            </p>
          </div>
          <button
            type="button"
            onClick={openAuthModal}
            className="min-h-[42px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogIn className="w-4 h-4" />
            <span>Iniciar sesión</span>
          </button>
        </div>
      )}

      {/* Empty state */}
      {registeredAnimals.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <PawPrint className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            Todavía no guardaste ninguna mascota
          </h3>
          <p className="text-sm text-slate-600 mt-1.5 max-w-md mx-auto">
            Sacale una foto o subí una imagen en el escáner y después tocá{' '}
            <strong>Guardar en Mis mascotas</strong>.
          </p>
          <button
            type="button"
            onClick={onNavigateToScanner}
            className="mt-5 min-h-[44px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <Camera className="w-4 h-4" />
            <span>Ir al escáner</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {registeredAnimals.map((animal) => (
            <div
              key={animal.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
            >
              {/* Pet photo */}
              <div className="aspect-[4/3] w-full bg-slate-100 relative overflow-hidden">
                <img
                  src={animal.photoUrl || shepadoodleImg}
                  alt={animal.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = shepadoodleImg;
                  }}
                />
              </div>

              {/* Card body */}
              <div className="p-5 flex-1 flex flex-col gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-snug truncate">
                    {animal.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                    {animal.breed || 'Mascota'}
                  </p>
                </div>

                {/* Health / Care Summary */}
                <div className="space-y-2 text-xs text-slate-700 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {animal.age || 'Sin edad'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Scale className="w-3.5 h-3.5 text-slate-400" />
                      {animal.weight || 'Sin peso'}
                    </span>
                  </div>

                  <div className="flex items-start gap-1.5">
                    <Syringe className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span className={animal.vaccines ? 'text-slate-700 line-clamp-2' : 'text-slate-400'}>
                      {animal.vaccines || 'Agregá sus vacunas desde Editar'}
                    </span>
                  </div>

                  {animal.notes && (
                    <p className="text-xs text-slate-500 line-clamp-2 pt-0.5">
                      {animal.notes}
                    </p>
                  )}
                </div>

                {/* Primary actions */}
                <div className="mt-auto pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openEditModal(animal)}
                    className="min-h-[40px] px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Editar</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openPosterModal(animal)}
                    className="min-h-[40px] px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Se perdió</span>
                  </button>

                  <button
                    type="button"
                    disabled={downloadingPdfId === animal.id}
                    onClick={() => downloadPetSheetPdf(animal)}
                    className="min-h-[40px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    <span>{downloadingPdfId === animal.id ? 'Generando...' : 'Ficha PDF'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === animal.id}
                    onClick={() => handleDelete(animal)}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      confirmDeleteId === animal.id
                        ? 'bg-rose-600 text-white'
                        : 'bg-white hover:bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {deletingId === animal.id
                        ? 'Borrando...'
                        : confirmDeleteId === animal.id
                        ? 'Confirmar'
                        : 'Eliminar'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Pet Modal */}
      <AnimatePresence>
        {editingAnimal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-slate-900/50 backdrop-blur-sm">
            <div className="absolute inset-0" onClick={() => !isSavingEdit && setEditingAnimal(null)} />
            <motion.form
              onSubmit={handleSaveEdit}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Editar ficha</h3>
                  <p className="text-xs text-slate-500">Actualizá la foto y los datos de cuidado</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingAnimal(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {editError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                    {editError}
                  </div>
                )}

                {/* Photo changer */}
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    <img
                      src={editPhoto || shepadoodleImg}
                      alt="Vista previa"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleEditPhotoSelect}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="min-h-[40px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Cambiar foto</span>
                    </button>
                    <p className="text-[11px] text-slate-500">Elegí una foto clara desde tu galería o cámara.</p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre
                  </label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Ej: Luna, Rocky, Milo"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Edad
                    </label>
                    <input
                      type="text"
                      value={editAge}
                      onChange={(e) => setEditAge(e.target.value)}
                      placeholder="Ej: 3 años"
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Peso
                    </label>
                    <input
                      type="text"
                      value={editWeight}
                      onChange={(e) => setEditWeight(e.target.value)}
                      placeholder="Ej: 18 kg"
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Vacunas y desparasitación
                  </label>
                  <textarea
                    rows={2}
                    value={editVaccines}
                    onChange={(e) => setEditVaccines(e.target.value)}
                    placeholder="Ej: Antirrábica (mayo 2026), Séxtuple al día, próxima pipeta en enero."
                    className="w-full p-3 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Chapita o microchip (opcional)
                  </label>
                  <input
                    type="text"
                    value={editMicrochip}
                    onChange={(e) => setEditMicrochip(e.target.value)}
                    placeholder="Ej: 982000412891"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Notas (alergias, veterinario, carácter)
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder="Ej: Veterinaria San Martín · Alérgico al pollo."
                    className="w-full p-3 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900 resize-none"
                  />
                </div>
              </div>

              <div className="p-5 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setEditingAnimal(null)}
                  className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="min-h-[42px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSavingEdit && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Guardar cambios</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Lost Pet Poster Modal */}
      <AnimatePresence>
        {posterAnimal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-slate-900/50 backdrop-blur-sm">
            <div className="absolute inset-0" onClick={() => !isGeneratingPoster && setPosterAnimal(null)} />
            <motion.form
              onSubmit={generateLostPetPosterPdf}
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative z-10 w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Cartel de mascota perdida
                  </h3>
                  <p className="text-xs text-slate-500">
                    Se genera un PDF listo para imprimir o compartir por WhatsApp
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPosterAnimal(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {/* Mini preview */}
                <div className="rounded-xl border border-rose-200 overflow-hidden bg-white">
                  <div className="bg-rose-600 text-white text-center py-2 px-3">
                    <div className="text-sm font-bold tracking-wide">¡MASCOTA PERDIDA!</div>
                  </div>
                  <div className="p-3 flex items-center gap-3">
                    <img
                      src={posterAnimal.photoUrl || shepadoodleImg}
                      alt={posterAnimal.name}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-lg object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-base font-bold text-slate-900 truncate">
                        {posterAnimal.name}
                      </div>
                      <div className="text-xs text-slate-600 truncate">
                        {posterAnimal.breed}
                      </div>
                      <div className="text-xs font-semibold text-emerald-700 mt-1 truncate">
                        {posterPhone || 'Tu teléfono aparecerá aquí'}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono o WhatsApp de contacto
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={posterPhone}
                      onChange={(e) => setPosterPhone(e.target.value)}
                      placeholder="Ej: +54 9 11 5555-1234"
                      className="w-full min-h-[42px] pl-9 pr-3.5 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Zona o barrio visto por última vez
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={posterZone}
                      onChange={(e) => setPosterZone(e.target.value)}
                      placeholder="Ej: Plaza San Martín, Palermo"
                      className="w-full min-h-[42px] pl-9 pr-3.5 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mensaje adicional
                  </label>
                  <textarea
                    rows={2}
                    value={posterMessage}
                    onChange={(e) => setPosterMessage(e.target.value)}
                    placeholder="Ej: Lleva collar rojo. Se ofrece recompensa."
                    className="w-full p-3 rounded-xl bg-white border border-slate-300 focus:border-emerald-600 focus:outline-none text-sm text-slate-900 resize-none"
                  />
                </div>
              </div>

              <div className="p-5 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setPosterAnimal(null)}
                  className="min-h-[42px] px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isGeneratingPoster}
                  className="min-h-[42px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isGeneratingPoster ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" />
                  )}
                  <span>{isGeneratingPoster ? 'Creando PDF...' : 'Descargar cartel PDF'}</span>
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
