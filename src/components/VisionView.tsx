import React, { useRef, useState, useEffect } from 'react';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Upload,
  CheckCircle2,
  TriangleAlert,
  Copy,
  Eye,
  FileDown,
  Layers,
  Crosshair,
  Sliders,
  Check,
  GitMerge,
  ShieldCheck,
  Key,
  Award,
  X,
  Users,
  Scan,
  FileText,
  HelpCircle,
  Zap,
  ChevronDown,
  ChevronUp,
  Sun,
  Focus,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import { AnimalBiometricsResult } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { scanAnimalBiometrics } from '../services/biometricService.ts';
import { PreprocessedImageResult } from '../services/imagePreprocessingService.ts';
import { getBreedReference } from '../utils/breedImages.ts';
import { useRealtimeStream } from '../hooks/useRealtimeStream.ts';
import shepadoodleImg from '../assets/images/shepadoodle_dog_1790366061065.jpg';
import corgiSampleImg from '../assets/images/corgi_pembroke_sample_1795933076506.jpg';
import goldenSampleImg from '../assets/images/golden_retriever_sample_1795933077790.jpg';
import catSampleImg from '../assets/images/tabby_cat_sample_1795933077923.jpg';
import horseSampleImg from '../assets/images/arabian_horse_sample_1795933078099.jpg';

const SAMPLE_SUBJECTS = [
  {
    name: 'Boyero x Caniche',
    url: shepadoodleImg,
    type: 'Cruza',
    isMixed: true,
    description: 'Cruza de Boyero de Berna y Caniche'
  },
  {
    name: 'Corgi',
    url: corgiSampleImg,
    type: 'Raza pura',
    isMixed: false,
    description: 'Welsh Corgi Pembroke'
  },
  {
    name: 'Golden',
    url: goldenSampleImg,
    type: 'Raza pura',
    isMixed: false,
    description: 'Golden Retriever'
  },
  {
    name: 'Gato',
    url: catSampleImg,
    type: 'Felino',
    isMixed: true,
    description: 'Gato atigrado europeo'
  },
  {
    name: 'Caballo',
    url: horseSampleImg,
    type: 'Equino',
    isMixed: false,
    description: 'Caballo Árabe'
  }
];

function getConfidenceLabel(score: number): string {
  if (score >= 0.85) return 'Alta confianza';
  if (score >= 0.7) return 'Buena confianza';
  return 'Confianza moderada';
}

export interface VisionViewProps {
  onNavigateTab?: (tab: '2bits' | 'apacheid' | 'my-animals' | 'recommendations') => void;
}

export default function VisionView({ onNavigateTab }: VisionViewProps) {
  const {
    trackInteraction,
    user,
    isAuthenticated,
    openAuthModal,
    registerAnimalOwnership,
    registeredAnimals
  } = useAuth();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const staticImageRef = useRef<string | null>(shepadoodleImg);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [biometrics, setBiometrics] = useState<AnimalBiometricsResult | null>(null);
  const [preprocessedData, setPreprocessedData] = useState<PreprocessedImageResult | null>(null);
  const [lastScanDurationMs, setLastScanDurationMs] = useState<number | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<string>('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraPermissionDenied, setIsCameraPermissionDenied] = useState(false);
  const [staticImage, setStaticImage] = useState<string | null>(shepadoodleImg);
  const [selectedSampleName, setSelectedSampleName] = useState<string>('Boyero x Caniche');
  const [copiedHash, setCopiedHash] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [isSecurityDocOpen, setIsSecurityDocOpen] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);

  const { telemetry: liveTelemetry } = useRealtimeStream();
  const liveUsersCount = liveTelemetry.connectedUsers;
  const totalProcessedAnimals = liveTelemetry.totalProcessedAnimals;
  const topScanningCountry = liveTelemetry.topScanningCountry;

  // Ownership Registration Modal State
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [petCustomName, setPetCustomName] = useState('');
  const [petNotes, setPetNotes] = useState('');
  const [petMicrochip, setPetMicrochip] = useState('');
  const [isSubmittingOwnership, setIsSubmittingOwnership] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [newlyRegisteredPet, setNewlyRegisteredPet] = useState<any | null>(null);

  const registeredMatch = React.useMemo(() => {
    if (!biometrics || !biometrics.is_animal) return null;
    return registeredAnimals.find((a) => {
      if (biometrics.visual_dna_hash && a.visualDnaHash === biometrics.visual_dna_hash) {
        return true;
      }
      if (
        a.breed &&
        biometrics.breed &&
        a.breed.toLowerCase().includes(biometrics.breed.toLowerCase().slice(0, 14))
      ) {
        return true;
      }
      return false;
    });
  }, [biometrics, registeredAnimals]);

  const handleRegisterOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petCustomName.trim()) {
      setRegisterError('Por favor ingresa un nombre para tu animal.');
      return;
    }
    setRegisterError(null);
    setIsSubmittingOwnership(true);
    try {
      const photoToSave = currentDisplayImage || staticImage || shepadoodleImg;
      const registered = await registerAnimalOwnership({
        name: petCustomName.trim(),
        photoUrl: photoToSave,
        breed: biometrics?.breed || 'Canino',
        isMixedBreed: biometrics?.is_mixed_breed ?? false,
        visualDnaHash: biometrics?.visual_dna_hash,
        lineageSummary: biometrics?.lineage_summary,
        lineageBreakdown: biometrics?.lineage_breakdown,
        uniqueMarks: biometrics?.unique_marks,
        notes: petNotes.trim() || undefined,
        microchipId: petMicrochip.trim() || undefined
      });
      setNewlyRegisteredPet(registered);
    } catch (err: any) {
      setRegisterError(err.message || 'Error al registrar titularidad.');
    } finally {
      setIsSubmittingOwnership(false);
    }
  };

  // View & Preprocessing Toggles
  const [showMesh, setShowMesh] = useState(true);
  const [showEnhancedView, setShowEnhancedView] = useState(false);
  const [autoEnhance, setAutoEnhance] = useState(true);
  const [minConfidence, setMinConfidence] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('apacheid_min_confidence');
      if (saved) {
        const parsed = parseFloat(saved);
        if (!isNaN(parsed) && parsed >= 0.5 && parsed <= 0.95) return parsed;
      }
    } catch {}
    return 0.75;
  });

  const handleMinConfidenceChange = (val: number) => {
    const clamped = Math.max(0.5, Math.min(0.95, Math.round(val * 100) / 100));
    setMinConfidence(clamped);
    try {
      localStorage.setItem('apacheid_min_confidence', String(clamped));
    } catch {}
  };

  const [turboMode, setTurboMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('apacheid_turbo_mode');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const setSpeedMode = (nextTurbo: boolean) => {
    setTurboMode(nextTurbo);
    try {
      localStorage.setItem('apacheid_turbo_mode', String(nextTurbo));
    } catch {}
  };

  const updateStaticImage = (val: string | null) => {
    staticImageRef.current = val;
    setStaticImage(val);
  };

  const stopActiveStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
  };

  const startCamera = async (isManualRequest = false): Promise<boolean> => {
    setCameraError(null);
    setScanError(null);
    setIsCameraPermissionDenied(false);
    setPreprocessedData(null);
    setBiometrics(null);
    setLastScanDurationMs(null);
    stopActiveStream();

    if (!navigator.mediaDevices?.getUserMedia) {
      updateStaticImage(shepadoodleImg);
      setSelectedSampleName('Boyero x Caniche');
      setCameraError('Tu navegador no permite abrir la cámara. Podés subir una foto o probar un ejemplo.');
      return false;
    }

    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
      streamRef.current = mediaStream;
      setStream(mediaStream);
      updateStaticImage(null);
      setIsCameraPermissionDenied(false);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        videoRef.current.play().catch(() => {});
      }
      return true;
    } catch (err: any) {
      console.warn('Camera access could not be acquired:', err);
      const isDenied =
        err?.name === 'NotAllowedError' ||
        err?.name === 'PermissionDeniedError' ||
        err?.message?.toLowerCase().includes('permission') ||
        err?.message?.toLowerCase().includes('denied');

      if (isDenied) {
        setIsCameraPermissionDenied(true);
        setCameraError('El permiso de cámara está bloqueado en este navegador.');
        if (isManualRequest) {
          updateStaticImage(null);
        }
      } else {
        setIsCameraPermissionDenied(false);
        updateStaticImage(shepadoodleImg);
        setSelectedSampleName('Boyero x Caniche');
        setCameraError('No encontramos una cámara activa. Cargamos una foto de ejemplo para que pruebes.');
      }
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;
    let autoScanTimer: ReturnType<typeof setTimeout> | null = null;

    startCamera(false).then((liveCameraStarted) => {
      if (!mounted) return;
      if (!liveCameraStarted && staticImageRef.current) {
        autoScanTimer = setTimeout(() => {
          if (mounted && staticImageRef.current) {
            analyzeBiometrics(staticImageRef.current);
          }
        }, 120);
      }
    });

    return () => {
      mounted = false;
      if (autoScanTimer) clearTimeout(autoScanTimer);
      stopActiveStream();
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        updateStaticImage(result);
        setSelectedSampleName(file.name.replace(/\.[^/.]+$/, ''));
        setBiometrics(null);
        setPreprocessedData(null);
        setLastScanDurationMs(null);
        setScanError(null);
        setCameraError(null);
        stopActiveStream();
        analyzeBiometrics(result);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const selectSample = (sample: (typeof SAMPLE_SUBJECTS)[0]) => {
    updateStaticImage(sample.url);
    setSelectedSampleName(sample.name);
    setBiometrics(null);
    setPreprocessedData(null);
    setLastScanDurationMs(null);
    setScanError(null);
    setCameraError(null);
    stopActiveStream();
    analyzeBiometrics(sample.url);
  };

  const analyzeBiometrics = async (overrideSource?: string, options?: { bypassCache?: boolean }) => {
    setAnalyzing(true);
    setScanError(null);
    setAnalysisStatus('Preparando foto...');

    try {
      let captureSource = typeof overrideSource === 'string' ? overrideSource : staticImageRef.current || '';

      if (!captureSource && videoRef.current) {
        const video = videoRef.current;
        if (video.readyState < 2 || video.videoWidth === 0) {
          await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(new Error('La cámara todavía está enfocando. Esperá un segundo y volvé a tocar Escanear.')),
              1500
            );
            const onReady = () => {
              clearTimeout(timeout);
              resolve();
            };
            video.addEventListener('loadeddata', onReady, { once: true });
          });
        }

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (!vw || !vh) {
          throw new Error('La cámara no entregó una imagen válida todavía.');
        }

        const maxCaptureDim = turboMode ? 384 : 512;
        const scale = Math.min(1, maxCaptureDim / Math.max(vw, vh));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(vw * scale));
        canvas.height = Math.max(1, Math.round(vh * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          captureSource = canvas.toDataURL('image/jpeg', turboMode ? 0.72 : 0.82);
          updateStaticImage(captureSource);
          setSelectedSampleName('Foto tomada con cámara');
          stopActiveStream();
        }
      }

      if (!captureSource) {
        throw new Error('Elegí una foto o abrí la cámara antes de escanear.');
      }

      const { result, preprocessed, durationMs } = await scanAnimalBiometrics(captureSource, {
        enableEnhancement: autoEnhance,
        minConfidence,
        turboMode,
        bypassCache: options?.bypassCache,
        onProgress: (_step, detail) => {
          if (detail) setAnalysisStatus(detail);
        }
      });

      setPreprocessedData(preprocessed);
      setBiometrics(result);
      setLastScanDurationMs(durationMs);
      trackInteraction('biometrics_analysis');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('biometric-scan-completed'));
      }
    } catch (err: any) {
      console.error('Error in ApacheID analysis:', err);
      setScanError(err?.message || 'No pudimos analizar la foto. Probá de nuevo.');
    } finally {
      setAnalyzing(false);
      setAnalysisStatus('');
    }
  };

  const copyDnaHash = (hash?: string) => {
    if (!hash) return;
    navigator.clipboard.writeText(hash);
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const downloadCertificate = () => {
    if (!biometrics || !biometrics.is_animal) return;
    setDownloadingPdf(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      doc.setFillColor(10, 15, 20);
      doc.rect(0, 0, 210, 297, 'F');

      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(1.5);
      doc.line(15, 15, 195, 15);

      doc.setTextColor(16, 185, 129);
      doc.setFontSize(22);
      doc.text('APACHEID • DOSSIER BIOMÉTRICO', 20, 28);

      doc.setTextColor(200, 200, 200);
      doc.setFontSize(10);
      doc.text('SECOND BIT DEFENSE & ANIMAL RECOGNITION NEXUS', 20, 35);
      doc.text(`REGISTRO OFICIAL • ID: ${biometrics.visual_dna_hash || '0xUNKNOWN'}`, 20, 41);

      doc.setDrawColor(40, 50, 60);
      doc.setLineWidth(0.5);
      doc.line(20, 46, 190, 46);

      doc.setFillColor(18, 24, 32);
      doc.roundedRect(20, 50, 170, 58, 3, 3, 'F');

      try {
        const photoSource = currentDisplayImage || staticImage || shepadoodleImg;
        if (photoSource && (photoSource.startsWith('data:image') || photoSource.startsWith('/'))) {
          doc.addImage(photoSource, 'JPEG', 144, 55, 38, 38);
          doc.setDrawColor(16, 185, 129);
          doc.setLineWidth(0.6);
          doc.rect(144, 55, 38, 38);
          doc.setTextColor(16, 185, 129);
          doc.setFontSize(6.5);
          doc.text('FOTOGRAMA REGISTRADO', 145, 96);
        }
      } catch {}

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.text(biometrics.breed.slice(0, 38), 28, 61);

      doc.setFontSize(9.5);
      doc.setTextColor(16, 185, 129);
      doc.text(
        `Índice de Precisión: ${(biometrics.precision_score * 100).toFixed(1)}% • Tipo: ${
          biometrics.is_mixed_breed ? 'Mestizo / Cruza' : 'Raza Definida'
        }`,
        28,
        68
      );

      doc.setTextColor(180, 190, 200);
      doc.setFontSize(9);
      if (biometrics.coat_pattern) {
        doc.text(`Patrón de Pelaje: ${biometrics.coat_pattern}`, 28, 75);
      }
      if (biometrics.rhinarium_analysis) {
        doc.text(`Análisis de Trufa: ${biometrics.rhinarium_analysis}`, 28, 82);
      }
      doc.text(`Simetría Facial: ${biometrics.facial_geometry.symmetry}`, 28, 89);
      doc.text(`Distancia Interocular: ${biometrics.facial_geometry.eye_distance}`, 28, 96);
      doc.text(`Perfil Hocico: ${biometrics.facial_geometry.snout_profile}`, 28, 103);

      doc.setFillColor(18, 24, 32);
      doc.roundedRect(20, 112, 170, 48, 3, 3, 'F');

      doc.setTextColor(16, 185, 129);
      doc.setFontSize(11);
      doc.text(
        biometrics.is_mixed_breed
          ? 'COMPOSICIÓN DE CRUZA Y MESTIZAJE ESTIMADO (IA)'
          : 'LINAJE Y PUREZA DE RAZA ESTIMADA (IA)',
        28,
        122
      );

      doc.setTextColor(210, 210, 210);
      doc.setFontSize(9);
      let lineageY = 130;
      if (biometrics.lineage_breakdown && biometrics.lineage_breakdown.length > 0) {
        biometrics.lineage_breakdown.slice(0, 3).forEach((item) => {
          doc.setTextColor(255, 255, 255);
          doc.text(`• ${item.breed}: ${item.percentage}%`, 28, lineageY);
          if (item.observable_traits) {
            doc.setTextColor(150, 160, 170);
            doc.text(`   [${item.observable_traits.slice(0, 75)}]`, 28, lineageY + 4.5);
            lineageY += 9;
          } else {
            lineageY += 6;
          }
        });
      } else {
        doc.text(`• ${biometrics.breed}: 100%`, 28, lineageY);
      }

      doc.setFillColor(18, 24, 32);
      doc.roundedRect(20, 164, 170, 38, 3, 3, 'F');

      doc.setTextColor(16, 185, 129);
      doc.setFontSize(11);
      doc.text('MARCAS MORFOLÓGICAS ÚNICAS', 28, 173);

      doc.setTextColor(220, 220, 220);
      doc.setFontSize(9);
      let markY = 181;
      biometrics.unique_marks.slice(0, 3).forEach((mark) => {
        doc.text(`• ${mark}`, 28, markY);
        markY += 6;
      });

      doc.setFillColor(16, 185, 129);
      doc.roundedRect(20, 206, 170, 22, 2, 2, 'F');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(8.5);
      doc.text('HASH CRIPTOGRÁFICO DE ADN VISUAL (SHA-256 GENERADO):', 26, 213);
      doc.setFontSize(10.5);
      doc.text(biometrics.visual_dna_hash || '0x0000000000000000', 26, 221);

      doc.setTextColor(100, 110, 120);
      doc.setFontSize(8);
      doc.text(`Motor IA: ${biometrics.engine || 'Nexus Gemini Vision'}`, 20, 265);
      doc.text(`Fecha y Hora de Emisión: ${new Date().toISOString()}`, 20, 270);
      doc.text('Certificado digital generado bajo el estándar de protección biométrica ApacheID de Second Bit.', 20, 275);

      doc.save(`ApacheID_Certificado_${(biometrics.visual_dna_hash || 'Registro').slice(0, 10)}.pdf`);
    } catch (e) {
      console.error('Error generating PDF:', e);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const currentDisplayImage =
    showEnhancedView && preprocessedData?.processedDataUrl
      ? preprocessedData.processedDataUrl
      : staticImage;

  const activeStep = analyzing ? 2 : biometrics ? 3 : 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="max-w-7xl mx-auto space-y-5"
    >
      {/* Clean 3-Step Guide (Unboxed editorial typography) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-slate-800/80">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
            Identificar animal
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Enfocá al animal o subí una foto para conocer su raza y registrar su identidad.
          </p>
        </div>

        <ol className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs shrink-0">
          <li className={activeStep === 1 ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
            1. Foto o cámara
          </li>
          <li aria-hidden="true" className="text-slate-700">·</li>
          <li className={activeStep === 2 ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
            2. Escanear
          </li>
          <li aria-hidden="true" className="text-slate-700">·</li>
          <li className={activeStep === 3 ? 'text-emerald-400 font-semibold' : 'text-slate-400'}>
            3. Resultado
          </li>
        </ol>
      </div>

      {/* Main Split Grid: Scanner Left / Clear Result Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT COLUMN: Camera / Photo + Primary Action */}
        <div className="bg-[#0F141D] border border-slate-800 p-4 sm:p-5 rounded-2xl space-y-4">
          {/* Viewfinder */}
          <div className="relative aspect-video bg-black rounded-xl border border-slate-800 overflow-hidden">
            {!stream && !cameraError && !staticImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-2.5 bg-black/90 z-20">
                <RefreshCw className="animate-spin w-6 h-6 text-emerald-400" />
                <span className="text-xs text-slate-300">Abriendo cámara...</span>
              </div>
            )}

            {cameraError && !staticImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center gap-3 bg-[#07090E]/95 z-30">
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
                    isCameraPermissionDenied
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {isCameraPermissionDenied ? (
                    <CameraOff className="w-5 h-5" />
                  ) : (
                    <Camera className="w-5 h-5" />
                  )}
                </div>

                <div className="max-w-sm space-y-1">
                  <h3 className="text-sm font-semibold text-white">
                    {isCameraPermissionDenied
                      ? 'Cámara bloqueada'
                      : 'Cámara no disponible'}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {isCameraPermissionDenied
                      ? 'Permití el uso de la cámara desde el ícono del candado en el navegador, o subí una foto.'
                      : cameraError}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => startCamera(true)}
                    className="min-h-[42px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reintentar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="min-h-[42px] px-4 rounded-lg bg-[#0F141D] hover:bg-slate-800 text-slate-100 text-xs font-medium flex items-center gap-1.5 cursor-pointer border border-slate-700 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Subir foto</span>
                  </button>
                </div>
              </div>
            )}

            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${staticImage ? 'hidden' : 'block'}`}
            />

            {currentDisplayImage && (
              <div className="w-full h-full flex items-center justify-center bg-black">
                <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
                  <img
                    src={currentDisplayImage}
                    alt="Foto del animal a identificar"
                    crossOrigin="anonymous"
                    className="max-w-full max-h-full w-auto h-auto object-contain block"
                  />

                  {/* Friendly Facial Landmarks Overlay */}
                  {biometrics?.is_animal && biometrics.landmarks && showMesh && !analyzing && (
                    <div className="absolute inset-0 z-10 pointer-events-none">
                      {biometrics.landmarks.face_box && (
                        <div
                          className="absolute border border-emerald-400/90 bg-emerald-400/5 rounded-md transition-all duration-300"
                          style={{
                            top: `${biometrics.landmarks.face_box.ymin}%`,
                            left: `${biometrics.landmarks.face_box.xmin}%`,
                            width: `${biometrics.landmarks.face_box.xmax - biometrics.landmarks.face_box.xmin}%`,
                            height: `${biometrics.landmarks.face_box.ymax - biometrics.landmarks.face_box.ymin}%`
                          }}
                        >
                          <div className="absolute -top-5 left-0 text-[10px] font-medium tabular-nums text-emerald-200 bg-black/85 px-1.5 py-0.5 rounded">
                            Rostro {(biometrics.precision_score * 100).toFixed(0)}%
                          </div>
                        </div>
                      )}

                      {biometrics.landmarks.left_eye && (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                          style={{
                            left: `${biometrics.landmarks.left_eye.x}%`,
                            top: `${biometrics.landmarks.left_eye.y}%`
                          }}
                        >
                          <div className="w-3.5 h-3.5 rounded-full border border-cyan-300/90" />
                          <div className="absolute w-1.5 h-1.5 rounded-full bg-cyan-300" />
                        </div>
                      )}

                      {biometrics.landmarks.right_eye && (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                          style={{
                            left: `${biometrics.landmarks.right_eye.x}%`,
                            top: `${biometrics.landmarks.right_eye.y}%`
                          }}
                        >
                          <div className="w-3.5 h-3.5 rounded-full border border-cyan-300/90" />
                          <div className="absolute w-1.5 h-1.5 rounded-full bg-cyan-300" />
                        </div>
                      )}

                      {biometrics.landmarks.left_eye && biometrics.landmarks.right_eye && (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none">
                          <line
                            x1={`${biometrics.landmarks.left_eye.x}%`}
                            y1={`${biometrics.landmarks.left_eye.y}%`}
                            x2={`${biometrics.landmarks.right_eye.x}%`}
                            y2={`${biometrics.landmarks.right_eye.y}%`}
                            stroke="#67e8f9"
                            strokeWidth="1.25"
                            strokeDasharray="3 3"
                          />
                        </svg>
                      )}

                      {biometrics.landmarks.nose_tip && (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                          style={{
                            left: `${biometrics.landmarks.nose_tip.x}%`,
                            top: `${biometrics.landmarks.nose_tip.y}%`
                          }}
                        >
                          <div className="w-3 h-3 rounded-full border-2 border-emerald-400 bg-emerald-400/25" />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Simple Viewfinder Guides */}
            <div className="absolute inset-0 pointer-events-none p-3.5">
              <div className="w-full h-full relative">
                <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-400/75 rounded-tl-sm" />
                <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-400/75 rounded-tr-sm" />
                <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-400/75 rounded-bl-sm" />
                <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-400/75 rounded-br-sm" />

                {analyzing && (
                  <motion.div
                    initial={{ top: '6%' }}
                    animate={{ top: '92%' }}
                    transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut', repeatType: 'reverse' }}
                    className="absolute left-0 right-0 z-20 flex flex-col items-center"
                  >
                    <div className="w-full h-[2px] bg-emerald-400 flex items-center justify-center">
                      <span className="text-[11px] font-medium text-emerald-100 bg-black/90 px-2.5 py-0.5 rounded -translate-y-4">
                        {analysisStatus || 'Analizando...'}
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Minimal camera return button when showing a static image */}
            {staticImage && (
              <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5">
                {showEnhancedView && (
                  <span className="text-[10px] font-medium bg-emerald-500 text-slate-950 px-2 py-1 rounded">
                    Contrastada
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => startCamera(true)}
                  className="min-h-[34px] bg-black/80 hover:bg-slate-900 text-white text-xs px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Cámara</span>
                </button>
              </div>
            )}
          </div>

          {/* Scan Error Message */}
          {scanError && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex items-start gap-2.5 text-xs">
              <TriangleAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="flex-1 text-red-200 leading-relaxed">{scanError}</div>
              <button
                type="button"
                onClick={() => setScanError(null)}
                className="text-red-300/70 hover:text-white cursor-pointer p-1"
                aria-label="Cerrar error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Primary Action + Quick Upload */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              id="btn-scan-adn"
              type="button"
              onClick={() => analyzeBiometrics()}
              disabled={analyzing || (!stream && !staticImage)}
              className="flex-1 min-h-[48px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-5 py-3 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{analysisStatus || 'Analizando...'}</span>
                </>
              ) : (
                <>
                  <Crosshair className="w-4 h-4" />
                  <span>Escanear ahora</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-4 py-3 rounded-xl bg-[#07090E] hover:bg-slate-800 border border-slate-700 text-slate-100 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-emerald-400" />
              <span>Subir foto</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {/* Simple Mode Switch + Collapsible Advanced Settings */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div
              id="btn-toggle-turbo-mode"
              role="group"
              aria-label="Velocidad de escaneo"
              className="inline-flex items-center gap-1 p-1 bg-[#07090E] rounded-lg border border-slate-800"
            >
              <button
                type="button"
                onClick={() => setSpeedMode(true)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  turboMode
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Rápido</span>
              </button>
              <button
                type="button"
                onClick={() => setSpeedMode(false)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  !turboMode
                    ? 'bg-slate-700 text-white font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>Detallado</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedSettings((prev) => !prev)}
              className="min-h-[36px] px-3 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-slate-800/70 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5 text-slate-400" />
              <span>Ajustes</span>
              {showAdvancedSettings ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Expandable Advanced Options (hidden by default for simplicity) */}
          <AnimatePresence>
            {showAdvancedSettings && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-[#07090E] border border-slate-800 p-4 rounded-xl space-y-4 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none min-h-[32px]">
                      <input
                        type="checkbox"
                        checked={autoEnhance}
                        onChange={(e) => setAutoEnhance(e.target.checked)}
                        className="rounded border-slate-700 text-emerald-500 bg-[#0F141D] cursor-pointer"
                      />
                      <span>Mejorar luz y contraste</span>
                    </label>

                    {biometrics?.landmarks && (
                      <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none min-h-[32px]">
                        <input
                          type="checkbox"
                          checked={showMesh}
                          onChange={(e) => setShowMesh(e.target.checked)}
                          className="rounded border-slate-700 text-emerald-500 bg-[#0F141D] cursor-pointer"
                        />
                        <span>Mostrar puntos faciales</span>
                      </label>
                    )}

                    {preprocessedData && (
                      <button
                        type="button"
                        onClick={() => setShowEnhancedView(!showEnhancedView)}
                        className="min-h-[32px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>{showEnhancedView ? 'Ver original' : 'Ver contrastada'}</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-slate-300">
                        Exigencia mínima:{' '}
                        <strong className="text-emerald-400 tabular-nums">
                          {Math.round(minConfidence * 100)}%
                        </strong>
                      </span>
                      <div className="flex items-center gap-1">
                        {[
                          { val: 0.6, label: 'Flexible' },
                          { val: 0.75, label: 'Normal' },
                          { val: 0.85, label: 'Estricto' }
                        ].map((preset) => {
                          const isActive = Math.abs(minConfidence - preset.val) < 0.01;
                          return (
                            <button
                              key={preset.val}
                              type="button"
                              onClick={() => handleMinConfidenceChange(preset.val)}
                              className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-500 text-slate-950 font-semibold'
                                  : 'bg-[#0F141D] text-slate-400 hover:text-white border border-slate-800'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-500 tabular-nums">50%</span>
                      <input
                        type="range"
                        min="0.50"
                        max="0.95"
                        step="0.05"
                        value={minConfidence}
                        onChange={(e) => handleMinConfidenceChange(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                      />
                      <span className="text-[11px] text-slate-500 tabular-nums">95%</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Si hay poca luz o el animal se mueve, usá <strong>Flexible</strong>.
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsSecurityDocOpen(true)}
                      className="text-[11px] text-slate-400 hover:text-emerald-400 flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Ver privacidad y seguridad</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Simple Sample Photos */}
          <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
            <span className="text-xs text-slate-400 block">
              Probá con una foto de ejemplo:
            </span>
            <div className="grid grid-cols-5 gap-2">
              {SAMPLE_SUBJECTS.map((sample, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => selectSample(sample)}
                  className={`relative aspect-square rounded-lg overflow-hidden border transition-colors cursor-pointer group ${
                    staticImage === sample.url
                      ? 'border-emerald-400 ring-1 ring-emerald-400/60'
                      : 'border-slate-800 hover:border-slate-600'
                  }`}
                  title={sample.description}
                >
                  <img
                    src={sample.url}
                    alt={sample.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent flex items-end p-1.5 text-left">
                    <span className="text-[10px] text-white font-medium truncate">
                      {sample.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Clear, Didactic Result */}
        <div className="space-y-4">
          <AnimatePresence mode="wait">
            {biometrics ? (
              biometrics.is_animal === false ? (
                (() => {
                  const isFilteredByConfidence = Boolean(
                    biometrics.detection_status?.toLowerCase().includes('umbral') ||
                      biometrics.detection_status?.toLowerCase().includes('confianza') ||
                      biometrics.breed?.toLowerCase().includes('falso positivo')
                  );

                  return (
                    <motion.div
                      key="non-animal-result"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      className="bg-[#0F141D] border border-slate-800 p-6 rounded-2xl space-y-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-400 flex items-center justify-center shrink-0">
                          <TriangleAlert className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-white">
                            {isFilteredByConfidence
                              ? 'La foto no alcanzó la confianza mínima'
                              : 'No pudimos ver claramente un animal'}
                          </h3>
                          <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                            {biometrics.detection_status ||
                              'Intentá acercar la cámara al rostro con mejor luz.'}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-slate-300 space-y-1.5 pt-2 border-t border-slate-800">
                        <p className="font-medium text-white">Consejos rápidos:</p>
                        <ul className="list-disc list-inside text-slate-400 space-y-1">
                          <li>Buscá buena luz de frente, sin sombras fuertes.</li>
                          <li>Centrá la cara del animal ocupando la mitad de la foto.</li>
                          <li>Asegurate de que se vean bien los ojos y el hocico.</li>
                        </ul>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                        {isFilteredByConfidence && minConfidence > 0.65 && (
                          <button
                            type="button"
                            onClick={() => {
                              handleMinConfidenceChange(0.6);
                              setBiometrics(null);
                              setTimeout(() => analyzeBiometrics(undefined, { bypassCache: true }), 80);
                            }}
                            className="min-h-[44px] bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                          >
                            <Sliders className="w-4 h-4" />
                            <span>Bajar exigencia y reintentar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setBiometrics(null);
                            setPreprocessedData(null);
                            setTimeout(() => analyzeBiometrics(undefined, { bypassCache: true }), 80);
                          }}
                          className="flex-1 min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <RefreshCw className="w-4 h-4" />
                          <span>Volver a escanear</span>
                        </button>
                      </div>
                    </motion.div>
                  );
                })()
              ) : (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="bg-[#0F141D] border border-slate-800 p-5 sm:p-6 rounded-2xl space-y-5"
                >
                  {/* Clear Main Answer */}
                  <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-800">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 mb-1">
                        <span className="text-emerald-400 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {biometrics.is_mixed_breed ? 'Mestizo / Cruza' : 'Raza definida'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getConfidenceLabel(biometrics.precision_score)}</span>
                        {lastScanDurationMs !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums text-slate-400">
                              <Clock className="w-3 h-3" />
                              {(lastScanDurationMs / 1000).toFixed(1)}s
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                        {biometrics.breed}
                      </h3>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-2xl font-bold text-emerald-400 font-mono">
                        {(biometrics.precision_score * 100).toFixed(0)}%
                      </div>
                      <div className="text-[11px] text-slate-400">certeza</div>
                    </div>
                  </div>

                  {/* Ownership Action or Match Banner */}
                  {registeredMatch ? (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Award className="w-5 h-5 text-emerald-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            Registrado como {registeredMatch.name}
                          </div>
                          <div className="text-xs text-emerald-300/90 truncate">
                            Titular: {registeredMatch.ownerName}
                          </div>
                        </div>
                      </div>
                      {onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab('my-animals')}
                          className="min-h-[38px] text-xs font-medium text-emerald-300 hover:text-white px-3 py-1.5 rounded-lg border border-emerald-500/30 transition-colors shrink-0 cursor-pointer"
                        >
                          Ver ficha →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#07090E] rounded-xl p-4 border border-slate-800">
                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold text-white">
                          ¿Es tu mascota o animal?
                        </div>
                        <p className="text-xs text-slate-400">
                          Guardalo a tu nombre con su certificado digital.
                        </p>
                      </div>
                      <button
                        id="btn-claim-ownership-banner"
                        type="button"
                        onClick={() => {
                          if (!isAuthenticated) {
                            openAuthModal();
                          } else {
                            setPetCustomName(selectedSampleName ? selectedSampleName.split(' ')[0] : 'Mi Mascota');
                            setIsRegisterModalOpen(true);
                          }
                        }}
                        className="w-full sm:w-auto min-h-[42px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                      >
                        <Key className="w-3.5 h-3.5" />
                        <span>Registrar como mío</span>
                      </button>
                    </div>
                  )}

                  {/* Breed Breakdown */}
                  {biometrics.lineage_breakdown && biometrics.lineage_breakdown.length > 0 && (
                    <section className="space-y-3">
                      <h4 className="text-sm font-semibold text-white">
                        {biometrics.is_mixed_breed ? 'Posible mezcla estimada' : 'Raza identificada'}
                      </h4>
                      {biometrics.lineage_summary && (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {biometrics.lineage_summary}
                        </p>
                      )}
                      <div className="space-y-2.5">
                        {biometrics.lineage_breakdown.map((item, idx) => {
                          const ref = getBreedReference(item.breed);
                          const photo = item.photoUrl || ref.photoUrl;
                          const traits = item.observable_traits || ref.typicalTraits;
                          const barColors = ['bg-emerald-400', 'bg-cyan-400', 'bg-amber-400', 'bg-indigo-400'];
                          const colorClass = barColors[idx % barColors.length];

                          return (
                            <div
                              key={idx}
                              className="flex items-start gap-3 pb-2.5 border-b border-slate-800/80 last:border-0 last:pb-0"
                            >
                              <img
                                src={photo}
                                alt={`Referencia ${item.breed}`}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = shepadoodleImg;
                                }}
                                className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0 bg-black"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-medium text-white truncate">
                                    {item.breed}
                                  </span>
                                  <span className="text-sm font-bold font-mono tabular-nums text-white shrink-0">
                                    {item.percentage}%
                                  </span>
                                </div>
                                <div className="w-full bg-slate-800/90 h-1.5 rounded-full overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${item.percentage}%` }}
                                    transition={{ duration: 0.45, delay: idx * 0.06, ease: 'easeOut' }}
                                    className={`h-full ${colorClass}`}
                                  />
                                </div>
                                {traits && (
                                  <p className="text-xs text-slate-400 leading-snug">
                                    {traits}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Simple Traits Summary */}
                  <section className="space-y-2.5 pt-3 border-t border-slate-800">
                    <h4 className="text-sm font-semibold text-white">Cómo lo reconocimos</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {biometrics.coat_pattern && (
                        <div>
                          <span className="text-slate-500 block mb-0.5">Pelaje</span>
                          <span className="text-slate-200">{biometrics.coat_pattern}</span>
                        </div>
                      )}
                      {biometrics.rhinarium_analysis && (
                        <div>
                          <span className="text-slate-500 block mb-0.5">Nariz / Hocico</span>
                          <span className="text-slate-200">{biometrics.rhinarium_analysis}</span>
                        </div>
                      )}
                    </div>
                    {biometrics.unique_marks.length > 0 && (
                      <div className="pt-1">
                        <span className="text-xs text-slate-500 block mb-1.5">Señas únicas</span>
                        <ul className="list-disc list-inside text-xs text-slate-300 space-y-1">
                          {biometrics.unique_marks.map((mark, i) => (
                            <li key={i}>{mark}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={downloadCertificate}
                        disabled={downloadingPdf}
                        className="min-h-[42px] bg-[#07090E] hover:bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileDown className="w-4 h-4 text-emerald-400" />
                        <span>{downloadingPdf ? 'Creando PDF...' : 'Descargar PDF'}</span>
                      </button>

                      <button
                        id="btn-new-scan"
                        type="button"
                        onClick={() => {
                          setBiometrics(null);
                          setPreprocessedData(null);
                          setLastScanDurationMs(null);
                        }}
                        className="min-h-[42px] px-3 py-2 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Escanear otro</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowTechDetails((prev) => !prev)}
                      className="min-h-[36px] text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>Detalles técnicos</span>
                      {showTechDetails ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Collapsible Technical Details */}
                  <AnimatePresence>
                    {showTechDetails && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 space-y-3 text-xs">
                          {biometrics.visual_dna_hash && (
                            <div className="space-y-1">
                              <span className="text-slate-400 block">Huella ADN visual (SHA-256)</span>
                              <div className="flex items-center justify-between gap-2 font-mono text-emerald-400 bg-[#0F141D] border border-slate-800 rounded-lg px-3 py-2">
                                <span className="truncate select-all">{biometrics.visual_dna_hash}</span>
                                <button
                                  type="button"
                                  onClick={() => copyDnaHash(biometrics.visual_dna_hash)}
                                  className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer shrink-0"
                                >
                                  {copiedHash ? (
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
                          )}

                          <div>
                            <MetricRow label="Simetría facial" value={biometrics.facial_geometry.symmetry} />
                            <MetricRow label="Distancia entre ojos" value={biometrics.facial_geometry.eye_distance} />
                            <MetricRow label="Perfil de hocico" value={biometrics.facial_geometry.snout_profile} />
                            {biometrics.image_quality && (
                              <>
                                <MetricRow
                                  label="Resolución enviada"
                                  value={biometrics.image_quality.resolution}
                                />
                                <MetricRow
                                  label="Nitidez / Luz"
                                  value={`${biometrics.image_quality.sharpnessScore}% · ${biometrics.image_quality.brightnessScore}/255`}
                                />
                              </>
                            )}
                            {biometrics.engine && (
                              <MetricRow label="Modelo de IA" value={biometrics.engine} />
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#0F141D] border border-dashed border-slate-800 p-8 sm:p-10 rounded-2xl flex flex-col items-center justify-center text-center space-y-5 min-h-[360px]"
              >
                <div className="space-y-1.5">
                  <h3 className="font-semibold text-white text-lg">
                    Listo para identificar
                  </h3>
                  <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
                    Tocá <strong>Escanear ahora</strong> o elegí una foto de ejemplo para ver la raza, si es cruza y sus rasgos.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4 max-w-md w-full pt-2 text-xs text-slate-400">
                  <div className="flex flex-col items-center gap-1.5">
                    <Sun className="w-4 h-4 text-emerald-400" />
                    <span>Buena luz</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <Focus className="w-4 h-4 text-emerald-400" />
                    <span>Rostro centrado</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span>Solo 2–4 seg</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selectSample(SAMPLE_SUBJECTS[0])}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#07090E] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-emerald-400 cursor-pointer transition-colors"
                >
                  Probar con un ejemplo
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Quiet Live Community Footer Strip */}
      <div
        id="banner-apacheid-live-users"
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 pt-3 border-t border-slate-800/70 text-xs text-slate-400 tabular-nums"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <strong className="text-slate-200 font-medium">{liveUsersCount}</strong>{' '}
            {liveUsersCount === 1 ? 'usuario en línea' : 'usuarios en línea'}
          </span>
          <span aria-hidden="true" className="text-slate-700">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Scan className="w-3.5 h-3.5 text-emerald-400" />
            <strong className="text-slate-200 font-medium">{totalProcessedAnimals.toLocaleString()}</strong>{' '}
            escaneos realizados
          </span>
          {topScanningCountry && topScanningCountry.totalScans > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-700">·</span>
              <span>
                País líder: <strong className="text-slate-200 font-medium">{topScanningCountry.name}</strong>
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsSecurityDocOpen(true)}
          className="text-xs text-slate-500 hover:text-emerald-400 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Privacidad y seguridad</span>
        </button>
      </div>

      {/* OWNERSHIP REGISTRATION MODAL */}
      <AnimatePresence>
        {isRegisterModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-black/80">
            <div
              className="absolute inset-0"
              onClick={() => {
                if (!isSubmittingOwnership) {
                  setIsRegisterModalOpen(false);
                  setNewlyRegisteredPet(null);
                  setRegisterError(null);
                }
              }}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-lg bg-[#0F141D] border border-slate-800 rounded-2xl p-6 shadow-2xl z-10 space-y-5 overflow-hidden"
            >
              {newlyRegisteredPet ? (
                <div className="text-center space-y-4 py-2">
                  <div className="w-14 h-14 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white">
                      "{newlyRegisteredPet.name}" quedó registrado
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Ya podés consultarlo y descargar su ficha en <strong>Mis Animales</strong>.
                    </p>
                  </div>

                  <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 text-left space-y-2">
                    <span className="text-xs text-emerald-400 font-medium block">
                      Código de titularidad
                    </span>
                    <div className="font-mono text-xs font-semibold text-white bg-[#0F141D] border border-slate-800 p-2.5 rounded-lg select-all break-all">
                      {newlyRegisteredPet.customOwnershipHash}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    {onNavigateTab && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsRegisterModalOpen(false);
                          setNewlyRegisteredPet(null);
                          onNavigateTab('my-animals');
                        }}
                        className="w-full min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <Award className="w-4 h-4" />
                        <span>Ver en Mis Animales</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsRegisterModalOpen(false);
                        setNewlyRegisteredPet(null);
                      }}
                      className="w-full min-h-[44px] bg-slate-800 hover:bg-slate-700 text-white py-2.5 rounded-xl font-semibold text-xs cursor-pointer transition-colors"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegisterOwnership} className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-2.5">
                      <Key className="w-4 h-4 text-emerald-400" />
                      <h3 className="text-base font-bold text-white">Registrar animal a tu nombre</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRegisterModalOpen(false)}
                      className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {registerError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs">
                      {registerError}
                    </div>
                  )}

                  <div className="flex items-center gap-3 bg-[#07090E] border border-slate-800 p-3 rounded-xl">
                    <img
                      src={currentDisplayImage || staticImage || shepadoodleImg}
                      alt="Foto del animal"
                      className="w-12 h-12 rounded-lg object-cover border border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {biometrics?.breed || 'Canino'}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        Titular: {user.name || user.email}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-200 block">
                      Nombre del animal <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={petCustomName}
                      onChange={(e) => setPetCustomName(e.target.value)}
                      placeholder="Ej. Apache, Luna, Toby"
                      className="w-full min-h-[42px] bg-[#07090E] border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs text-slate-300 block">
                        Microchip (opcional)
                      </label>
                      <input
                        type="text"
                        value={petMicrochip}
                        onChange={(e) => setPetMicrochip(e.target.value)}
                        placeholder="Ej. 982000412"
                        className="w-full min-h-[40px] bg-[#07090E] border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-300 block">
                        Notas o señas (opcional)
                      </label>
                      <input
                        type="text"
                        value={petNotes}
                        onChange={(e) => setPetNotes(e.target.value)}
                        placeholder="Ej. Mancha en oreja"
                        className="w-full min-h-[40px] bg-[#07090E] border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsRegisterModalOpen(false)}
                      className="w-1/3 min-h-[44px] bg-slate-800 hover:bg-slate-700 text-slate-200 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmittingOwnership}
                      className="w-2/3 min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {isSubmittingOwnership ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Guardando...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Guardar registro</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Security Documentation Modal */}
      <AnimatePresence>
        {isSecurityDocOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-black/80">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-[#0F141D] border border-slate-800 rounded-2xl w-full max-w-xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl relative"
            >
              <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-[#07090E]/70">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-base font-bold text-white">Privacidad y seguridad</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSecurityDocOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-300 leading-relaxed">
                <ul className="list-disc list-inside text-xs text-slate-300 space-y-2">
                  <li>
                    <strong className="text-white">Procesamiento en servidor:</strong> Las fotos se analizan a través del servidor sin exponer claves en tu navegador.
                  </li>
                  <li>
                    <strong className="text-white">Huella única (SHA-256):</strong> Cada animal registrado recibe un código firmado asociado a tu cuenta.
                  </li>
                  <li>
                    <strong className="text-white">Compilación optimizada:</strong> El código publicado se entrega minificado para cargar más rápido y proteger la lógica.
                  </li>
                </ul>

                <div className="border border-slate-800 rounded-xl p-4 bg-[#07090E] flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-white">Documento técnico completo</div>
                    <div className="text-[11px] text-slate-400">
                      Especificación detallada de arquitectura y despliegue.
                    </div>
                  </div>
                  <a
                    href="/docs/SECURITY_DOCUMENTATION.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors shrink-0 flex items-center"
                  >
                    Abrir
                  </a>
                </div>
              </div>

              <div className="p-4 border-t border-slate-800 bg-[#07090E]/70 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setIsSecurityDocOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs transition-colors cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-slate-800/80 last:border-0 gap-4">
      <span className="text-xs text-slate-400">{label}</span>
      <span className="text-xs font-medium text-slate-100 text-right tabular-nums">{value}</span>
    </div>
  );
}
