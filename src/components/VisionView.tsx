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
  Clock,
  PawPrint,
  Heart,
  Activity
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
    name: 'Boyero y Caniche',
    url: shepadoodleImg,
    type: 'Cruza',
    isMixed: true,
    description: 'Cruza de Boyero de Berna y Caniche'
  },
  {
    name: 'Corgi Galés',
    url: corgiSampleImg,
    type: 'Raza pura',
    isMixed: false,
    description: 'Corgi Galés de Pembroke'
  },
  {
    name: 'Golden Retriever',
    url: goldenSampleImg,
    type: 'Raza pura',
    isMixed: false,
    description: 'Golden Retriever'
  },
  {
    name: 'Gato Europeo',
    url: catSampleImg,
    type: 'Felino',
    isMixed: true,
    description: 'Gato Común Europeo'
  },
  {
    name: 'Caballo Árabe',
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
  const [selectedSampleName, setSelectedSampleName] = useState<string>('Boyero y Caniche');
  const [copiedHash, setCopiedHash] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [isSecurityDocOpen, setIsSecurityDocOpen] = useState(false);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);
  const [showTechDetails, setShowTechDetails] = useState(false);
  const [scanTickProgress, setScanTickProgress] = useState(0);

  // Smoothly sweep Face ID radial ticks clockwise while analyzing
  useEffect(() => {
    if (!analyzing) {
      if (biometrics?.is_animal) {
        setScanTickProgress(60);
      } else if (biometrics?.is_animal === false) {
        setScanTickProgress(60);
      } else {
        setScanTickProgress(0);
      }
      return;
    }

    setScanTickProgress(4);
    const interval = window.setInterval(() => {
      setScanTickProgress((prev) => {
        if (prev >= 54) return prev;
        return prev + (prev < 30 ? 3 : prev < 46 ? 2 : 1);
      });
    }, 110);
    return () => window.clearInterval(interval);
  }, [analyzing, biometrics]);

  const { telemetry: liveTelemetry } = useRealtimeStream();
  const liveUsersCount = liveTelemetry.connectedUsers;
  const totalProcessedAnimals = liveTelemetry.totalProcessedAnimals;
  const topScanningCountry = liveTelemetry.topScanningCountry;

  // Ownership Registration Modal State
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [petCustomName, setPetCustomName] = useState('');
  const [petAge, setPetAge] = useState('');
  const [petWeight, setPetWeight] = useState('');
  const [petVaccines, setPetVaccines] = useState('');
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
      setRegisterError('Por favor ingresá un nombre para tu mascota.');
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
        age: petAge.trim() || undefined,
        weight: petWeight.trim() || undefined,
        vaccines: petVaccines.trim() || undefined,
        notes: petNotes.trim() || undefined,
        microchipId: petMicrochip.trim() || undefined
      });
      setNewlyRegisteredPet(registered);
      setPetAge('');
      setPetWeight('');
      setPetVaccines('');
      setPetNotes('');
      setPetMicrochip('');
    } catch (err: any) {
      setRegisterError(err.message || 'No pudimos guardar tu mascota. Probá de nuevo.');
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

      // Clean white background
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, 210, 297, 'F');

      // Friendly emerald top bar
      doc.setFillColor(5, 150, 105);
      doc.rect(0, 0, 210, 32, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.text('ApacheID · Ficha de Mascota', 20, 16);

      doc.setFontSize(10);
      doc.setTextColor(220, 252, 231);
      doc.text(`Identificación visual y cuidados básicos · ${new Date().toLocaleDateString('es-AR')}`, 20, 24);

      // Summary card
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(18, 40, 174, 56, 3, 3, 'FD');

      try {
        const photoSource = currentDisplayImage || staticImage || shepadoodleImg;
        if (photoSource && (photoSource.startsWith('data:image') || photoSource.startsWith('/'))) {
          doc.addImage(photoSource, 'JPEG', 146, 46, 38, 38);
          doc.setDrawColor(5, 150, 105);
          doc.setLineWidth(0.6);
          doc.rect(146, 46, 38, 38);
        }
      } catch {}

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(16);
      doc.text(biometrics.breed.slice(0, 34), 26, 52);

      doc.setFontSize(10);
      doc.setTextColor(5, 150, 105);
      doc.text(
        `${biometrics.is_mixed_breed ? 'Mestizo / Cruza' : 'Raza definida'} · Confianza: ${(biometrics.precision_score * 100).toFixed(0)}%`,
        26,
        60
      );

      doc.setTextColor(71, 85, 105);
      doc.setFontSize(9.5);
      let infoY = 69;
      if (biometrics.coat_pattern) {
        doc.text(`Pelaje: ${biometrics.coat_pattern.slice(0, 58)}`, 26, infoY);
        infoY += 7;
      }
      if (biometrics.rhinarium_analysis) {
        doc.text(`Hocico / nariz: ${biometrics.rhinarium_analysis.slice(0, 58)}`, 26, infoY);
        infoY += 7;
      }
      if (biometrics.unique_marks && biometrics.unique_marks.length > 0) {
        doc.text(`Señas: ${biometrics.unique_marks[0].slice(0, 60)}`, 26, infoY);
      }

      let cursorY = 104;

      // Lineage breakdown
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(18, cursorY, 174, 46, 3, 3, 'FD');

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(11);
      doc.text(biometrics.is_mixed_breed ? 'Posible mezcla de razas' : 'Raza estimada', 26, cursorY + 10);

      doc.setFontSize(9.5);
      let lineageY = cursorY + 18;
      if (biometrics.lineage_breakdown && biometrics.lineage_breakdown.length > 0) {
        biometrics.lineage_breakdown.slice(0, 3).forEach((item) => {
          doc.setTextColor(15, 23, 42);
          doc.text(`• ${item.breed}: ${item.percentage}%`, 26, lineageY);
          if (item.observable_traits) {
            doc.setTextColor(100, 116, 139);
            doc.text(`   ${item.observable_traits.slice(0, 78)}`, 26, lineageY + 4.5);
            lineageY += 9.5;
          } else {
            lineageY += 6.5;
          }
        });
      } else {
        doc.setTextColor(71, 85, 105);
        doc.text(`• ${biometrics.breed}: 100%`, 26, lineageY);
      }
      cursorY += 54;

      // Care Guide block (when available)
      if (biometrics.care_guide) {
        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(167, 243, 208);
        doc.roundedRect(18, cursorY, 174, 54, 3, 3, 'FD');

        doc.setTextColor(6, 95, 70);
        doc.setFontSize(11);
        doc.text('Ficha de carácter y cuidados básicos', 26, cursorY + 10);

        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(`Carácter: ${biometrics.care_guide.temperament.slice(0, 75)}`, 26, cursorY + 19);
        doc.text(
          `Energía: ${biometrics.care_guide.energy_level}${biometrics.care_guide.ideal_size ? ` · Tamaño: ${biometrics.care_guide.ideal_size}` : ''}`,
          26,
          cursorY + 26
        );

        let tipY = cursorY + 34;
        doc.setTextColor(51, 65, 85);
        biometrics.care_guide.care_tips.slice(0, 3).forEach((tip) => {
          doc.text(`• ${tip.slice(0, 82)}`, 26, tipY);
          tipY += 6;
        });
        cursorY += 62;
      }

      // Unique marks
      if (biometrics.unique_marks && biometrics.unique_marks.length > 0) {
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(18, cursorY, 174, 34, 3, 3, 'FD');

        doc.setTextColor(15, 23, 42);
        doc.setFontSize(11);
        doc.text('Rasgos distintivos observados', 26, cursorY + 10);

        doc.setTextColor(71, 85, 105);
        doc.setFontSize(9.5);
        let markY = cursorY + 18;
        biometrics.unique_marks.slice(0, 3).forEach((mark) => {
          doc.text(`• ${mark.slice(0, 82)}`, 26, markY);
          markY += 6;
        });
      }

      // Quiet footer
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(8);
      doc.text('Generado con ApacheID · Resultado orientativo basado en la foto enviada.', 20, 278);
      if (biometrics.visual_dna_hash) {
        doc.text(`Ref: ${biometrics.visual_dna_hash.slice(0, 24)}`, 20, 283);
      }

      doc.save(`ApacheID_Ficha_${biometrics.breed.replace(/\s+/g, '_').slice(0, 18)}.pdf`);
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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Identificá a tu mascota
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Enfocá al animal o subí una foto para conocer su raza, cuidados básicos y guardarlo en tu lista.
          </p>
        </div>

        <ol className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs shrink-0">
          <li className={activeStep === 1 ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
            1. Foto o cámara
          </li>
          <li aria-hidden="true" className="text-slate-300">·</li>
          <li className={activeStep === 2 ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
            2. Escanear
          </li>
          <li aria-hidden="true" className="text-slate-300">·</li>
          <li className={activeStep === 3 ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
            3. Resultado
          </li>
        </ol>
      </div>

      {/* Main Split Grid: Scanner Left / Clear Result Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT COLUMN: Face ID Circular Scanner + Clean Actions */}
        <div className="bg-white border border-slate-200 shadow-sm p-5 sm:p-6 rounded-3xl space-y-5">
          {(() => {
            const ringState: 'idle' | 'scanning' | 'success' | 'warning' = analyzing
              ? 'scanning'
              : scanError || biometrics?.is_animal === false
                ? 'warning'
                : biometrics?.is_animal
                  ? 'success'
                  : 'idle';

            const statusLine = analyzing
              ? analysisStatus || 'Analizando rasgos faciales...'
              : scanError
                ? 'No se pudo completar el escaneo'
                : biometrics?.is_animal === false
                  ? 'No se detectó bien la cara. Probá con mejor luz.'
                  : biometrics?.is_animal
                    ? `Listo · ${Math.round(biometrics.precision_score * 100)}% de confianza`
                    : 'Centrá la cara de tu mascota en el círculo';

            return (
              <div className="flex flex-col items-center space-y-3.5 pt-1">
                {/* Circular Face ID Aperture */}
                <div className="relative w-[264px] h-[264px] sm:w-[300px] sm:h-[300px] flex items-center justify-center shrink-0">
                  <FaceIdRing state={ringState} activeTicks={scanTickProgress} />

                  {/* Inner Circular Lens */}
                  <div className="relative w-[212px] h-[212px] sm:w-[244px] sm:h-[244px] rounded-full overflow-hidden bg-slate-100 ring-1 ring-slate-200/80 shadow-inner">
                    {!stream && !cameraError && !staticImage && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 gap-2 bg-slate-50 z-20 px-4 text-center">
                        <RefreshCw className="animate-spin w-6 h-6 text-emerald-600" />
                        <span className="text-xs font-medium text-slate-700">Abriendo cámara...</span>
                      </div>
                    )}

                    {cameraError && !staticImage && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center gap-2.5 bg-slate-50 z-30">
                        <div
                          className={`w-10 h-10 rounded-full border flex items-center justify-center ${
                            isCameraPermissionDenied
                              ? 'bg-amber-50 border-amber-200 text-amber-600'
                              : 'bg-white border-slate-200 text-slate-600'
                          }`}
                        >
                          {isCameraPermissionDenied ? (
                            <CameraOff className="w-5 h-5" />
                          ) : (
                            <Camera className="w-5 h-5" />
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-900 leading-tight">
                          {isCameraPermissionDenied ? 'Cámara bloqueada' : 'Sin cámara'}
                        </p>
                        <p className="text-[11px] text-slate-500 leading-snug max-w-[165px]">
                          Subí una foto o permití la cámara.
                        </p>
                      </div>
                    )}

                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className={`w-full h-full object-cover object-center ${staticImage ? 'hidden' : 'block'}`}
                    />

                    {currentDisplayImage && (
                      <div className="w-full h-full relative">
                        <img
                          src={currentDisplayImage}
                          alt="Foto de la mascota a identificar"
                          crossOrigin="anonymous"
                          className="w-full h-full object-cover object-center block"
                        />

                        {/* Subtle radial sheen while scanning (compositor-only opacity/transform) */}
                        {analyzing && (
                          <motion.div
                            initial={{ opacity: 0.15, scale: 0.92 }}
                            animate={{ opacity: [0.18, 0.36, 0.18], scale: [0.96, 1.03, 0.96] }}
                            transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut' }}
                            className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.28)_0%,rgba(16,185,129,0.06)_55%,transparent_78%)] pointer-events-none"
                          />
                        )}

                        {/* Minimal Face ID landmark dots (no harsh rectangular box) */}
                        {biometrics?.is_animal && biometrics.landmarks && showMesh && !analyzing && (
                          <div className="absolute inset-0 z-10 pointer-events-none">
                            {biometrics.landmarks.left_eye && (
                              <div
                                className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white ring-2 ring-emerald-500 shadow-sm"
                                style={{
                                  left: `${biometrics.landmarks.left_eye.x}%`,
                                  top: `${biometrics.landmarks.left_eye.y}%`
                                }}
                              />
                            )}
                            {biometrics.landmarks.right_eye && (
                              <div
                                className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white ring-2 ring-emerald-500 shadow-sm"
                                style={{
                                  left: `${biometrics.landmarks.right_eye.x}%`,
                                  top: `${biometrics.landmarks.right_eye.y}%`
                                }}
                              />
                            )}
                            {biometrics.landmarks.nose_tip && (
                              <div
                                className="absolute -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-emerald-500/90 ring-2 ring-white shadow-sm"
                                style={{
                                  left: `${biometrics.landmarks.nose_tip.x}%`,
                                  top: `${biometrics.landmarks.nose_tip.y}%`
                                }}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick circular camera switch docked cleanly at bottom-right edge */}
                  {staticImage && (
                    <button
                      type="button"
                      onClick={() => startCamera(true)}
                      aria-label="Usar cámara en vivo"
                      title="Usar cámara en vivo"
                      className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-30 w-11 h-11 rounded-full bg-white hover:bg-emerald-50 text-slate-800 hover:text-emerald-700 border border-slate-200 shadow-md flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Camera className="w-5 h-5" />
                    </button>
                  )}

                  {/* Crisp completion check badge on bottom-left edge when identified */}
                  <AnimatePresence>
                    {ringState === 'success' && (
                      <motion.div
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.6, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 z-30 w-10 h-10 rounded-full bg-emerald-600 text-white border-2 border-white shadow-md flex items-center justify-center pointer-events-none"
                      >
                        <Check className="w-5 h-5 stroke-[2.75]" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Friendly single-line Face ID guidance below ring */}
                <p
                  className={`text-sm font-medium text-center px-2 ${
                    ringState === 'scanning'
                      ? 'text-emerald-700'
                      : ringState === 'success'
                        ? 'text-emerald-700'
                        : ringState === 'warning'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                  }`}
                >
                  {statusLine}
                </p>

                {showEnhancedView && staticImage && (
                  <span className="text-[11px] font-medium text-emerald-700">
                    Vista con contraste mejorado
                  </span>
                )}
              </div>
            );
          })()}

          {/* Scan Error Message */}
          {scanError && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 flex items-start gap-2.5 text-xs">
              <TriangleAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 text-rose-800 leading-relaxed">{scanError}</div>
              <button
                type="button"
                onClick={() => setScanError(null)}
                className="text-rose-400 hover:text-rose-700 cursor-pointer p-1"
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
              className="flex-1 min-h-[48px] bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-full font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Escaneando...</span>
                </>
              ) : (
                <>
                  <Scan className="w-4 h-4" />
                  <span>{biometrics ? 'Volver a escanear' : 'Escanear ahora'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-5 py-3 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4 text-emerald-600" />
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
              className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200"
            >
              <button
                type="button"
                onClick={() => setSpeedMode(true)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                  turboMode
                    ? 'bg-white text-emerald-700 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Rápido</span>
              </button>
              <button
                type="button"
                onClick={() => setSpeedMode(false)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                  !turboMode
                    ? 'bg-white text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Detallado</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvancedSettings((prev) => !prev)}
              className="min-h-[36px] px-3 rounded-lg text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              <span>Ajustes</span>
              {showAdvancedSettings ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Expandable Advanced Options */}
          <AnimatePresence>
            {showAdvancedSettings && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-4 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none min-h-[32px]">
                      <input
                        type="checkbox"
                        checked={autoEnhance}
                        onChange={(e) => setAutoEnhance(e.target.checked)}
                        className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                      />
                      <span>Mejorar luz y contraste</span>
                    </label>

                    {biometrics?.landmarks && (
                      <label className="flex items-center gap-2 text-slate-700 cursor-pointer select-none min-h-[32px]">
                        <input
                          type="checkbox"
                          checked={showMesh}
                          onChange={(e) => setShowMesh(e.target.checked)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <span>Mostrar puntos faciales</span>
                      </label>
                    )}

                    {preprocessedData && (
                      <button
                        type="button"
                        onClick={() => setShowEnhancedView(!showEnhancedView)}
                        className="min-h-[32px] text-emerald-700 hover:text-emerald-800 font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>{showEnhancedView ? 'Ver original' : 'Ver contrastada'}</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-200">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-slate-700">
                        Exigencia mínima:{' '}
                        <strong className="text-emerald-700 tabular-nums">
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
                              className={`min-h-[30px] px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200'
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
                        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                      />
                      <span className="text-[11px] text-slate-500 tabular-nums">95%</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Si hay poca luz o el animal se mueve, usá <strong>Flexible</strong>.
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setIsSecurityDocOpen(true)}
                      className="text-[11px] text-slate-600 hover:text-emerald-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Privacidad y datos</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Simple Circular Sample Avatars */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <span className="text-xs text-slate-500 block text-center sm:text-left">
              Probá con una foto de ejemplo:
            </span>
            <div className="grid grid-cols-5 gap-2">
              {SAMPLE_SUBJECTS.map((sample, i) => {
                const isSelected = staticImage === sample.url;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => selectSample(sample)}
                    className="flex flex-col items-center gap-1.5 cursor-pointer group min-w-0"
                    title={sample.description}
                  >
                    <div
                      className={`w-13 h-13 sm:w-14 sm:h-14 rounded-full overflow-hidden border-2 transition-all ${
                        isSelected
                          ? 'border-emerald-600 ring-2 ring-emerald-100 scale-105'
                          : 'border-slate-200 group-hover:border-slate-400'
                      }`}
                    >
                      <img
                        src={sample.url}
                        alt={sample.name}
                        className="w-full h-full object-cover object-center"
                      />
                    </div>
                    <span
                      className={`text-[11px] truncate max-w-full leading-tight ${
                        isSelected ? 'text-emerald-700 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {sample.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Clear, Friendly Result */}
        <div className="space-y-4">
          <AnimatePresence mode="wait">
            {biometrics ? (
              biometrics.is_animal === false ? (
                (() => {
                  const isFilteredByConfidence = Boolean(
                    biometrics.detection_status?.toLowerCase().includes('umbral') ||
                      biometrics.detection_status?.toLowerCase().includes('confianza') ||
                      biometrics.breed?.toLowerCase().includes('falso positivo') ||
                      biometrics.breed?.toLowerCase().includes('no pudimos identificar')
                  );

                  return (
                    <motion.div
                      key="non-animal-result"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      className="bg-white border border-slate-200 shadow-sm p-6 rounded-2xl space-y-4"
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                          <TriangleAlert className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="text-lg font-bold text-slate-900">
                            {isFilteredByConfidence
                              ? 'La foto no alcanzó la confianza mínima'
                              : 'No pudimos ver claramente un animal'}
                          </h3>
                          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                            {biometrics.detection_status ||
                              'Intentá acercar la cámara al rostro con mejor luz.'}
                          </p>
                        </div>
                      </div>

                      <div className="text-xs text-slate-700 space-y-1.5 pt-3 border-t border-slate-200">
                        <p className="font-semibold text-slate-900">Consejos rápidos:</p>
                        <ul className="list-disc list-inside text-slate-600 space-y-1">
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
                            className="min-h-[44px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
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
                          className="flex-1 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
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
                  className="bg-white border border-slate-200 shadow-sm p-5 sm:p-6 rounded-2xl space-y-5"
                >
                  {/* Clear Main Answer */}
                  <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-200">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mb-1">
                        <span className="text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {biometrics.is_mixed_breed ? 'Mestizo / Cruza' : 'Raza definida'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{getConfidenceLabel(biometrics.precision_score)}</span>
                        {lastScanDurationMs !== null && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums text-slate-500">
                              <Clock className="w-3 h-3" />
                              {(lastScanDurationMs / 1000).toFixed(1)}s
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                        {biometrics.breed}
                      </h3>
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-2xl font-bold text-emerald-600">
                        {(biometrics.precision_score * 100).toFixed(0)}%
                      </div>
                      <div className="text-[11px] text-slate-500">confianza</div>
                    </div>
                  </div>

                  {/* Ownership Action or Match Banner */}
                  {registeredMatch ? (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Award className="w-5 h-5 text-emerald-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            Guardado como {registeredMatch.name}
                          </div>
                          <div className="text-xs text-emerald-800 truncate">
                            Dueño: {registeredMatch.ownerName}
                          </div>
                        </div>
                      </div>
                      {onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab('my-animals')}
                          className="min-h-[38px] text-xs font-semibold text-emerald-800 bg-white hover:bg-emerald-100/50 px-3 py-1.5 rounded-lg border border-emerald-300 transition-colors shrink-0 cursor-pointer"
                        >
                          Ver ficha →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200">
                      <div className="space-y-0.5">
                        <div className="text-sm font-semibold text-slate-900">
                          ¿Es tu mascota?
                        </div>
                        <p className="text-xs text-slate-600">
                          Guardala para anotar vacunas, peso o crear un cartel si se pierde.
                        </p>
                      </div>
                      <button
                        id="btn-claim-ownership-banner"
                        type="button"
                        onClick={() => {
                          if (!isAuthenticated) {
                            openAuthModal();
                          } else {
                            setPetCustomName(selectedSampleName ? selectedSampleName.split(' ')[0] : 'Mi mascota');
                            setIsRegisterModalOpen(true);
                          }
                        }}
                        className="w-full sm:w-auto min-h-[42px] bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
                      >
                        <PawPrint className="w-3.5 h-3.5" />
                        <span>Guardar en Mis mascotas</span>
                      </button>
                    </div>
                  )}

                  {/* Breed Care Guide Card (New pet-owner value!) */}
                  {biometrics.care_guide && (
                    <section className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-3">
                      <div className="flex items-center gap-2">
                        <Heart className="w-4 h-4 text-emerald-600 shrink-0" />
                        <h4 className="text-sm font-bold text-emerald-950">
                          Carácter y cuidados básicos
                        </h4>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-emerald-900">
                        <span className="inline-flex items-center gap-1">
                          <Activity className="w-3.5 h-3.5 text-emerald-600" />
                          Energía: <strong>{biometrics.care_guide.energy_level}</strong>
                        </span>
                        {biometrics.care_guide.ideal_size && (
                          <>
                            <span aria-hidden="true" className="text-emerald-300">·</span>
                            <span>
                              Tamaño: <strong>{biometrics.care_guide.ideal_size}</strong>
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {biometrics.care_guide.temperament}
                      </p>

                      {biometrics.care_guide.care_tips && biometrics.care_guide.care_tips.length > 0 && (
                        <ul className="space-y-1.5 pt-2 border-t border-emerald-200/80">
                          {biometrics.care_guide.care_tips.slice(0, 3).map((tip, idx) => (
                            <li key={idx} className="text-xs text-slate-700 flex items-start gap-2 leading-snug">
                              <span className="text-emerald-600 font-bold shrink-0">•</span>
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  )}

                  {/* Breed Breakdown */}
                  {biometrics.lineage_breakdown && biometrics.lineage_breakdown.length > 0 && (
                    <section className="space-y-3">
                      <h4 className="text-sm font-semibold text-slate-900">
                        {biometrics.is_mixed_breed ? 'Posible mezcla estimada' : 'Raza identificada'}
                      </h4>
                      {biometrics.lineage_summary && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {biometrics.lineage_summary}
                        </p>
                      )}
                      <div className="space-y-2.5">
                        {biometrics.lineage_breakdown.map((item, idx) => {
                          const ref = getBreedReference(item.breed);
                          const photo = item.photoUrl || ref.photoUrl;
                          const traits = item.observable_traits || ref.typicalTraits;
                          const barColors = ['bg-emerald-500', 'bg-sky-500', 'bg-amber-500', 'bg-indigo-500'];
                          const colorClass = barColors[idx % barColors.length];

                          return (
                            <div
                              key={idx}
                              className="flex items-start gap-3 pb-2.5 border-b border-slate-100 last:border-0 last:pb-0"
                            >
                              <img
                                src={photo}
                                alt={`Referencia ${item.breed}`}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = shepadoodleImg;
                                }}
                                className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-sm font-semibold text-slate-900 truncate">
                                    {item.breed}
                                  </span>
                                  <span className="text-sm font-bold tabular-nums text-slate-900 shrink-0">
                                    {item.percentage}%
                                  </span>
                                </div>
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${item.percentage}%` }}
                                    transition={{ duration: 0.45, delay: idx * 0.06, ease: 'easeOut' }}
                                    className={`h-full ${colorClass} rounded-full`}
                                  />
                                </div>
                                {traits && (
                                  <p className="text-xs text-slate-500 leading-snug">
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
                  <section className="space-y-2.5 pt-3 border-t border-slate-200">
                    <h4 className="text-sm font-semibold text-slate-900">Cómo lo reconocimos</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      {biometrics.coat_pattern && (
                        <div>
                          <span className="text-slate-500 block mb-0.5">Pelaje</span>
                          <span className="text-slate-800">{biometrics.coat_pattern}</span>
                        </div>
                      )}
                      {biometrics.rhinarium_analysis && (
                        <div>
                          <span className="text-slate-500 block mb-0.5">Nariz / Hocico</span>
                          <span className="text-slate-800">{biometrics.rhinarium_analysis}</span>
                        </div>
                      )}
                    </div>
                    {biometrics.unique_marks.length > 0 && (
                      <div className="pt-1">
                        <span className="text-xs text-slate-500 block mb-1.5">Señas únicas</span>
                        <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
                          {biometrics.unique_marks.map((mark, i) => (
                            <li key={i}>{mark}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={downloadCertificate}
                        disabled={downloadingPdf}
                        className="min-h-[42px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileDown className="w-4 h-4 text-emerald-600" />
                        <span>{downloadingPdf ? 'Creando PDF...' : 'Descargar ficha PDF'}</span>
                      </button>

                      <button
                        id="btn-new-scan"
                        type="button"
                        onClick={() => {
                          setBiometrics(null);
                          setPreprocessedData(null);
                          setLastScanDurationMs(null);
                        }}
                        className="min-h-[42px] px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Escanear otro</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowTechDetails((prev) => !prev)}
                      className="min-h-[36px] text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>Más detalles</span>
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
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 text-xs">
                          {biometrics.visual_dna_hash && (
                            <div className="space-y-1">
                              <span className="text-slate-500 block">Código único de esta foto</span>
                              <div className="flex items-center justify-between gap-2 font-mono text-emerald-700 bg-white border border-slate-200 rounded-lg px-3 py-2">
                                <span className="truncate select-all text-[11px]">{biometrics.visual_dna_hash}</span>
                                <button
                                  type="button"
                                  onClick={() => copyDnaHash(biometrics.visual_dna_hash)}
                                  className="text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer shrink-0 font-sans"
                                >
                                  {copiedHash ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                                      <span className="text-emerald-700">Copiado</span>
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
                                  label="Resolución"
                                  value={biometrics.image_quality.resolution}
                                />
                                <MetricRow
                                  label="Nitidez / Luz"
                                  value={`${biometrics.image_quality.sharpnessScore}% · ${biometrics.image_quality.brightnessScore}/255`}
                                />
                              </>
                            )}
                            {biometrics.engine && (
                              <MetricRow label="Modo" value={biometrics.engine} />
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
                className="bg-white border border-dashed border-slate-300 p-8 sm:p-10 rounded-2xl flex flex-col items-center justify-center text-center space-y-5 min-h-[360px]"
              >
                <div className="space-y-1.5">
                  <h3 className="font-bold text-slate-900 text-lg">
                    Listo para identificar
                  </h3>
                  <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
                    Tocá <strong>Escanear ahora</strong> o elegí una foto de ejemplo para ver la raza, su carácter y cuidados básicos.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4 max-w-md w-full pt-2 text-xs text-slate-600">
                  <div className="flex flex-col items-center gap-1.5">
                    <Sun className="w-4 h-4 text-emerald-600" />
                    <span>Buena luz</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <Focus className="w-4 h-4 text-emerald-600" />
                    <span>Rostro centrado</span>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>Solo 2–4 seg</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => selectSample(SAMPLE_SUBJECTS[0])}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-emerald-800 cursor-pointer transition-colors"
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
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-1 pt-3 border-t border-slate-200 text-xs text-slate-500 tabular-nums"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-emerald-600" />
            <strong className="text-slate-800 font-semibold">{liveUsersCount}</strong>{' '}
            {liveUsersCount === 1 ? 'persona en línea' : 'personas en línea'}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Scan className="w-3.5 h-3.5 text-emerald-600" />
            <strong className="text-slate-800 font-semibold">{totalProcessedAnimals.toLocaleString()}</strong>{' '}
            escaneos realizados
          </span>
          {topScanningCountry && topScanningCountry.totalScans > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                País líder: <strong className="text-slate-800 font-semibold">{topScanningCountry.name}</strong>
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsSecurityDocOpen(true)}
          className="text-xs text-slate-500 hover:text-emerald-700 flex items-center gap-1 cursor-pointer transition-colors"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>Privacidad y datos</span>
        </button>
      </div>

      {/* OWNERSHIP REGISTRATION MODAL */}
      <AnimatePresence>
        {isRegisterModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-slate-900/50 backdrop-blur-sm">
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
              className="relative w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 shadow-xl z-10 space-y-5 max-h-[92vh] overflow-y-auto"
            >
              {newlyRegisteredPet ? (
                <div className="text-center space-y-4 py-2">
                  <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-slate-900">
                      "{newlyRegisteredPet.name}" ya está en tus mascotas
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 max-w-sm mx-auto leading-relaxed">
                      Desde <strong>Mis mascotas</strong> podés editar su foto, cargar vacunas o generar un cartel si se pierde.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    {onNavigateTab && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsRegisterModalOpen(false);
                          setNewlyRegisteredPet(null);
                          onNavigateTab('my-animals');
                        }}
                        className="w-full min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        <PawPrint className="w-4 h-4" />
                        <span>Ver en Mis mascotas</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setIsRegisterModalOpen(false);
                        setNewlyRegisteredPet(null);
                      }}
                      className="w-full min-h-[44px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 py-2.5 rounded-xl font-semibold text-xs cursor-pointer transition-colors"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegisterOwnership} className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2.5">
                      <PawPrint className="w-5 h-5 text-emerald-600" />
                      <h3 className="text-base font-bold text-slate-900">Guardar en Mis mascotas</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRegisterModalOpen(false)}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {registerError && (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                      {registerError}
                    </div>
                  )}

                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 p-3 rounded-xl">
                    <img
                      src={currentDisplayImage || staticImage || shepadoodleImg}
                      alt="Foto de la mascota"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {biometrics?.breed || 'Mascota'}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        Dueño: {user.name || user.email}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 block">
                      Nombre de tu mascota <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={petCustomName}
                      onChange={(e) => setPetCustomName(e.target.value)}
                      placeholder="Ej. Luna, Toby, Apache"
                      className="w-full min-h-[42px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 block">
                        Edad (opcional)
                      </label>
                      <input
                        type="text"
                        value={petAge}
                        onChange={(e) => setPetAge(e.target.value)}
                        placeholder="Ej. 3 años"
                        className="w-full min-h-[40px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 block">
                        Peso (opcional)
                      </label>
                      <input
                        type="text"
                        value={petWeight}
                        onChange={(e) => setPetWeight(e.target.value)}
                        placeholder="Ej. 14 kg"
                        className="w-full min-h-[40px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700 block">
                      Vacunas / salud (opcional)
                    </label>
                    <input
                      type="text"
                      value={petVaccines}
                      onChange={(e) => setPetVaccines(e.target.value)}
                      placeholder="Ej. Antirrábica al día · Séxtuple 03/2026"
                      className="w-full min-h-[40px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 block">
                        Chip o chapita (opcional)
                      </label>
                      <input
                        type="text"
                        value={petMicrochip}
                        onChange={(e) => setPetMicrochip(e.target.value)}
                        placeholder="Ej. 982000412"
                        className="w-full min-h-[40px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-700 block">
                        Notas o señas (opcional)
                      </label>
                      <input
                        type="text"
                        value={petNotes}
                        onChange={(e) => setPetNotes(e.target.value)}
                        placeholder="Ej. Mancha en oreja"
                        className="w-full min-h-[40px] bg-white border border-slate-300 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsRegisterModalOpen(false)}
                      className="w-1/3 min-h-[44px] bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmittingOwnership}
                      className="w-2/3 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {isSubmittingOwnership ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Guardando...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Guardar mascota</span>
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

      {/* Privacy Modal */}
      <AnimatePresence>
        {isSecurityDocOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center safe-area-modal bg-slate-900/50 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[85vh] overflow-hidden flex flex-col shadow-xl relative"
            >
              <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-base font-bold text-slate-900">Privacidad y cuidado de datos</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSecurityDocOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-700 leading-relaxed">
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-2.5">
                  <li>
                    <strong className="text-slate-900">Tus fotos están cuidadas:</strong> se analizan de forma privada desde nuestro servidor para identificar la raza y rasgos de tu mascota.
                  </li>
                  <li>
                    <strong className="text-slate-900">Control total:</strong> podés editar el nombre, la foto, las notas de salud o borrar cualquiera de tus mascotas cuando quieras.
                  </li>
                  <li>
                    <strong className="text-slate-900">Información orientativa:</strong> los datos de raza y cuidados básicos son una guía general; ante dudas médicas consultá siempre a tu veterinario.
                  </li>
                </ul>
              </div>

              <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setIsSecurityDocOpen(false)}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors cursor-pointer"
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

function FaceIdRing({
  state,
  activeTicks
}: {
  state: 'idle' | 'scanning' | 'success' | 'warning';
  activeTicks: number;
}) {
  const totalTicks = 60;
  const cx = 160;
  const cy = 160;

  return (
    <svg
      viewBox="0 0 320 320"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* Subtle outer guide circle */}
      <circle
        cx={cx}
        cy={cy}
        r={133}
        fill="none"
        stroke={
          state === 'success'
            ? '#A7F3D0'
            : state === 'warning'
              ? '#FDE68A'
              : state === 'scanning'
                ? '#D1FAE5'
                : '#E2E8F0'
        }
        strokeWidth="1.5"
        className="transition-colors duration-300"
      />

      {/* 60 radial Face ID ticks */}
      {Array.from({ length: totalTicks }).map((_, i) => {
        const angleDeg = (i * 360) / totalTicks - 90;
        const rad = (angleDeg * Math.PI) / 180;
        const isFilled =
          state === 'success' ||
          state === 'warning' ||
          (state === 'scanning' && i < activeTicks);
        const isMajor = i % 5 === 0;
        const rInner = isFilled ? 140 : 142;
        const rOuter = isFilled ? (isMajor ? 156 : 153) : isMajor ? 151 : 149;

        const x1 = cx + rInner * Math.cos(rad);
        const y1 = cy + rInner * Math.sin(rad);
        const x2 = cx + rOuter * Math.cos(rad);
        const y2 = cy + rOuter * Math.sin(rad);

        const strokeColor =
          state === 'success'
            ? '#059669'
            : state === 'warning'
              ? '#F59E0B'
              : state === 'scanning' && isFilled
                ? '#10B981'
                : '#CBD5E1';

        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={strokeColor}
            strokeWidth={isFilled ? 3.2 : 2.2}
            strokeLinecap="round"
            style={{
              transition: 'stroke 180ms ease, stroke-width 180ms ease'
            }}
          />
        );
      })}
    </svg>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-slate-200/80 last:border-0 gap-4">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-xs font-medium text-slate-900 text-right tabular-nums">{value}</span>
    </div>
  );
}
