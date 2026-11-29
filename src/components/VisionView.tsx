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
  Search,
  Info,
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
  Globe,
  TrendingUp,
  FileText,
  HelpCircle,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import { AnimalBiometricsResult } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { scanAnimalBiometrics } from '../services/biometricService.ts';
import { PreprocessedImageResult } from '../services/imagePreprocessingService.ts';
import { getBreedReference } from '../utils/breedImages.ts';
import shepadoodleImg from '../assets/images/shepadoodle_dog_1790366061065.jpg';
import corgiSampleImg from '../assets/images/corgi_pembroke_sample_1795933076506.jpg';
import goldenSampleImg from '../assets/images/golden_retriever_sample_1795933077790.jpg';
import catSampleImg from '../assets/images/tabby_cat_sample_1795933077923.jpg';
import horseSampleImg from '../assets/images/arabian_horse_sample_1795933078099.jpg';

const SAMPLE_SUBJECTS = [
  {
    name: 'Boyero x Caniche',
    url: shepadoodleImg,
    type: 'Mestizo Canino (Cruza)',
    isMixed: true,
    description: 'Ejemplar cruza de Boyero de Berna (60%) y Caniche Poodle (40%)'
  },
  {
    name: 'Corgi Pembroke',
    url: corgiSampleImg,
    type: 'Canino',
    isMixed: false,
    description: 'Raza pura Welsh Corgi Pembroke'
  },
  {
    name: 'Golden Retriever',
    url: goldenSampleImg,
    type: 'Canino',
    isMixed: false,
    description: 'Raza pura Golden Retriever estándar'
  },
  {
    name: 'Gato Atigrado',
    url: catSampleImg,
    type: 'Felino',
    isMixed: true,
    description: 'Felino mestizo atigrado europeo'
  },
  {
    name: 'Caballo Árabe',
    url: horseSampleImg,
    type: 'Equino',
    isMixed: false,
    description: 'Equino de raza pura'
  }
];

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
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<string>('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isCameraPermissionDenied, setIsCameraPermissionDenied] = useState(false);
  const [staticImage, setStaticImage] = useState<string | null>(shepadoodleImg);
  const [selectedSampleName, setSelectedSampleName] = useState<string>('Cruza Boyero de Berna x Caniche');
  const [isSampleMixed, setIsSampleMixed] = useState<boolean>(true);
  const [copiedHash, setCopiedHash] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [isSecurityDocOpen, setIsSecurityDocOpen] = useState(false);
  const [liveUsersCount, setLiveUsersCount] = useState<number>(1);
  const [totalProcessedAnimals, setTotalProcessedAnimals] = useState<number>(1430);
  const [activeProcessingNow, setActiveProcessingNow] = useState<number>(1);
  const [telemetryRegions, setTelemetryRegions] = useState<
    Array<{ name: string; count: number; scansCount?: number; isPrimary?: boolean }>
  >([
    { name: 'Cono Sur', count: 1, scansCount: 1172, isPrimary: true },
    { name: 'Andino', count: 0, scansCount: 192 },
    { name: 'Global', count: 0, scansCount: 66 }
  ]);
  const [topScanningCountry, setTopScanningCountry] = useState<{
    name: string;
    code: string;
    totalScans: number;
    percentage: number;
    region: string;
  }>({
    name: 'Argentina',
    code: 'AR',
    totalScans: 894,
    percentage: 63,
    region: 'Nodo Cono Sur'
  });

  const fetchRealtimeStats = React.useCallback(async () => {
    try {
      const clientTz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const res = await fetch(`/api/realtime/connected-users?tz=${encodeURIComponent(clientTz)}`);
      if (res.ok) {
        const data = await res.json();
        if (typeof data.connectedUsers === 'number') {
          setLiveUsersCount(data.connectedUsers);
        }
        if (typeof data.totalProcessedAnimals === 'number') {
          setTotalProcessedAnimals(data.totalProcessedAnimals);
        }
        if (typeof data.activeProcessingNow === 'number') {
          setActiveProcessingNow(data.activeProcessingNow);
        }
        if (Array.isArray(data.regions)) {
          setTelemetryRegions(data.regions);
        }
        if (data.topScanningCountry) {
          setTopScanningCountry(data.topScanningCountry);
        }
      }
    } catch {
      // Keep last known telemetry values
    }
  }, []);

  useEffect(() => {
    fetchRealtimeStats();
    const interval = setInterval(fetchRealtimeStats, 5000);
    return () => clearInterval(interval);
  }, [fetchRealtimeStats]);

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
      if (a.breed && biometrics.breed && a.breed.toLowerCase().includes(biometrics.breed.toLowerCase().slice(0, 14))) {
        return true;
      }
      return false;
    });
  }, [biometrics, registeredAnimals]);

  const handleRegisterOwnership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petCustomName.trim()) {
      setRegisterError('Por favor ingresa un nombre propio para tu animal.');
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
      return localStorage.getItem('apacheid_turbo_mode') === 'true';
    } catch {
      return false;
    }
  });

  const handleTurboModeToggle = () => {
    setTurboMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('apacheid_turbo_mode', String(next));
      } catch {}
      return next;
    });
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
    stopActiveStream();

    if (!navigator.mediaDevices?.getUserMedia) {
      updateStaticImage(shepadoodleImg);
      setSelectedSampleName('Cruza Boyero de Berna x Caniche');
      setIsSampleMixed(true);
      setCameraError('Cámara no soportada en este navegador. Sujeto de prueba cargado para escaneo.');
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
        setCameraError('Permiso de cámara bloqueado o denegado por el navegador.');
        if (isManualRequest) {
          updateStaticImage(null);
        }
      } else {
        setIsCameraPermissionDenied(false);
        updateStaticImage(shepadoodleImg);
        setSelectedSampleName('Cruza Boyero de Berna x Caniche');
        setIsSampleMixed(true);
        setCameraError('Cámara en reposo o no disponible en este dispositivo. Sujeto cargado listo para escaneo.');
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
        }, 200);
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
        setIsSampleMixed(false);
        setBiometrics(null);
        setPreprocessedData(null);
        setScanError(null);
        setCameraError(null);
        stopActiveStream();
        setTimeout(() => {
          analyzeBiometrics(result);
        }, 60);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const selectSample = async (sample: (typeof SAMPLE_SUBJECTS)[0]) => {
    try {
      updateStaticImage(sample.url);
      setSelectedSampleName(sample.name);
      setIsSampleMixed(!!sample.isMixed);
      setBiometrics(null);
      setPreprocessedData(null);
      setScanError(null);
      setCameraError(null);
      stopActiveStream();
      setTimeout(() => {
        analyzeBiometrics(sample.url);
      }, 60);
    } catch (e) {
      console.error(e);
    }
  };

  const analyzeBiometrics = async (overrideSource?: string) => {
    setAnalyzing(true);
    setScanError(null);
    setAnalysisStatus('Capturando fotograma óptico...');

    try {
      let captureSource = typeof overrideSource === 'string' ? overrideSource : staticImageRef.current || '';

      if (!captureSource && videoRef.current) {
        const video = videoRef.current;
        if (video.readyState < 2 || video.videoWidth === 0) {
          await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(
              () => reject(new Error('La cámara aún está enfocando. Espera un instante e intenta nuevamente.')),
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
          throw new Error('La cámara no entregó una imagen válida todavía. Intenta nuevamente.');
        }

        const canvas = document.createElement('canvas');
        canvas.width = vw;
        canvas.height = vh;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          captureSource = canvas.toDataURL('image/jpeg', 0.92);
          updateStaticImage(captureSource);
          setSelectedSampleName('Captura de Cámara en Vivo');
          stopActiveStream();
        }
      }

      if (!captureSource) {
        throw new Error('No se pudo capturar el fotograma del sensor.');
      }

      const { result, preprocessed } = await scanAnimalBiometrics(captureSource, {
        enableEnhancement: autoEnhance,
        minConfidence,
        turboMode,
        onProgress: (_step, detail) => {
          if (detail) setAnalysisStatus(detail);
        }
      });

      setPreprocessedData(preprocessed);
      setBiometrics(result);
      trackInteraction('biometrics_analysis');
      fetchRealtimeStats();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('biometric-scan-completed'));
      }
    } catch (err: any) {
      console.error('Error in ApacheID analysis:', err);
      setScanError(err?.message || 'Error desconocido al analizar con Gemini 4.');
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="max-w-7xl mx-auto space-y-5"
    >
      {/* Compact Top Telemetry Ribbon */}
      <div
        id="banner-apacheid-live-users"
        className="bg-[#0F141D] border border-slate-800 rounded-xl px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs font-mono tabular-nums"
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <div className="flex items-center gap-2 text-slate-200">
            <Users className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="text-slate-400">En vivo:</span>
            <span className="font-semibold text-white">{liveUsersCount}</span>
            <span className="text-slate-400 font-sans">
              {liveUsersCount === 1 ? 'operador' : 'operadores'}
            </span>
          </div>

          <span className="hidden sm:inline text-slate-700">|</span>

          <div className="flex items-center gap-2 text-slate-200">
            <Scan className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-slate-400">Escaneos totales:</span>
            <span className="font-semibold text-white">{totalProcessedAnimals.toLocaleString()}</span>
            <span className="text-slate-500">({activeProcessingNow} activos)</span>
          </div>

          <span className="hidden sm:inline text-slate-700">|</span>

          <div className="flex items-center gap-2 text-slate-300">
            <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
              {telemetryRegions.slice(0, 3).map((reg, idx) => (
                <span key={idx} className={reg.count > 0 ? 'text-emerald-300' : 'text-slate-500'}>
                  {reg.name.replace('Nodo ', '').split(' (')[0]}: {reg.count}
                </span>
              ))}
            </div>
          </div>
        </div>

        {topScanningCountry && (
          <div className="flex items-center gap-2 text-[11px] text-slate-300 border-t lg:border-t-0 pt-2 lg:pt-0 border-slate-800 shrink-0">
            <TrendingUp className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-slate-400">Líder:</span>
            <span className="text-white font-semibold">
              {topScanningCountry.name} ({topScanningCountry.code})
            </span>
            <span className="text-cyan-400">
              {topScanningCountry.totalScans.toLocaleString()} ({topScanningCountry.percentage}%)
            </span>
          </div>
        )}
      </div>

      {/* Main Split Grid: Optical Sensor Left / Biometric Dossier Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="space-y-5">
          <div className="bg-[#0F141D] border border-slate-800 p-5 md:p-6 rounded-2xl">
            <div className="flex justify-between items-start gap-4 mb-4">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400 font-semibold mb-1">
                  Sistema ApacheID · Visión Biométrica
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-white">Escáner Facial</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSecurityDocOpen(true)}
                className="min-h-[36px] px-3 rounded-lg bg-[#07090E] hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-slate-300 flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Especificación</span>
              </button>
            </div>

            <p className="text-slate-400 text-sm mb-5 leading-relaxed">
              Motor de biometría animal por ADN visual con realce adaptativo y morfometría facial asistida por Gemini 4.
            </p>

            {/* Optical Viewfinder */}
            <div className="relative aspect-video bg-black rounded-xl border border-slate-800 overflow-hidden mb-4">
              {!stream && !cameraError && !staticImage && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-3 bg-black/90 z-20">
                  <RefreshCw className="animate-spin w-7 h-7 text-emerald-400" />
                  <span className="text-xs uppercase font-mono tracking-wider text-emerald-400">
                    Iniciando lente óptico...
                  </span>
                </div>
              )}

              {cameraError && !staticImage && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-5 text-center gap-3.5 bg-[#07090E]/95 z-30">
                  <div
                    className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
                      isCameraPermissionDenied
                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                        : 'bg-red-500/15 border-red-500/40 text-red-400'
                    }`}
                  >
                    {isCameraPermissionDenied ? (
                      <CameraOff className="w-5 h-5" />
                    ) : (
                      <TriangleAlert className="w-5 h-5" />
                    )}
                  </div>

                  <div className="max-w-md space-y-1">
                    <h3 className="text-sm font-semibold text-white">
                      {isCameraPermissionDenied
                        ? 'Acceso a la cámara denegado'
                        : 'Sensor óptico no disponible'}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {isCameraPermissionDenied
                        ? 'El navegador bloqueó el permiso de video para este sitio. Habilítalo para escanear en tiempo real.'
                        : cameraError}
                    </p>
                  </div>

                  {isCameraPermissionDenied && (
                    <div className="bg-[#0F141D] border border-slate-800 rounded-lg p-3 text-left max-w-sm w-full space-y-1 text-[11px] text-slate-300 font-mono">
                      <div className="text-amber-400 font-semibold flex items-center gap-1.5">
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>Cómo habilitar la cámara:</span>
                      </div>
                      <ol className="list-decimal list-inside space-y-0.5 text-[10px] text-slate-400">
                        <li>Abre el icono del candado o cámara en la barra de direcciones.</li>
                        <li>Cambia el permiso de Cámara a Permitir.</li>
                        <li>Pulsa Reintentar debajo.</li>
                      </ol>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => startCamera(true)}
                      className="min-h-[40px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reintentar cámara</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[40px] px-3.5 rounded-lg bg-[#0F141D] hover:bg-slate-800 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer border border-slate-700 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Cargar imagen</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        updateStaticImage(shepadoodleImg);
                        setSelectedSampleName('Cruza Boyero de Berna x Caniche');
                        setIsSampleMixed(true);
                        setCameraError(null);
                        setScanError(null);
                        setIsCameraPermissionDenied(false);
                      }}
                      className="min-h-[40px] px-3 rounded-lg bg-[#0F141D] hover:bg-slate-800 text-slate-300 text-xs border border-slate-800 cursor-pointer transition-colors"
                    >
                      Usar muestra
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
                      alt="Sujeto de análisis biométrico"
                      crossOrigin="anonymous"
                      className="max-w-full max-h-full w-auto h-auto object-contain block"
                    />

                    {/* 1:1 Aligned Biometric Landmarks Overlay */}
                    {biometrics?.is_animal && biometrics.landmarks && showMesh && !analyzing && (
                      <div className="absolute inset-0 z-10 pointer-events-none">
                        {biometrics.landmarks.face_box && (
                          <div
                            className="absolute border border-emerald-400/85 bg-emerald-400/5 rounded-md transition-all duration-300"
                            style={{
                              top: `${biometrics.landmarks.face_box.ymin}%`,
                              left: `${biometrics.landmarks.face_box.xmin}%`,
                              width: `${biometrics.landmarks.face_box.xmax - biometrics.landmarks.face_box.xmin}%`,
                              height: `${biometrics.landmarks.face_box.ymax - biometrics.landmarks.face_box.ymin}%`
                            }}
                          >
                            <div className="absolute -top-5 left-0 text-[9px] font-mono tabular-nums text-emerald-300 bg-black/85 px-1.5 py-0.5 rounded border border-emerald-500/40">
                              ROSTRO {(biometrics.precision_score * 100).toFixed(0)}%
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
                            <div className="w-4 h-4 rounded-full border border-cyan-400/80" />
                            <div className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400" />
                            <span className="absolute top-3 text-[8px] font-mono text-cyan-300 bg-black/80 px-1 rounded whitespace-nowrap">
                              OJO IZQ
                            </span>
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
                            <div className="w-4 h-4 rounded-full border border-cyan-400/80" />
                            <div className="absolute w-1.5 h-1.5 rounded-full bg-cyan-400" />
                            <span className="absolute top-3 text-[8px] font-mono text-cyan-300 bg-black/80 px-1 rounded whitespace-nowrap">
                              OJO DER
                            </span>
                          </div>
                        )}

                        {biometrics.landmarks.left_eye && biometrics.landmarks.right_eye && (
                          <svg className="absolute inset-0 w-full h-full pointer-events-none">
                            <line
                              x1={`${biometrics.landmarks.left_eye.x}%`}
                              y1={`${biometrics.landmarks.left_eye.y}%`}
                              x2={`${biometrics.landmarks.right_eye.x}%`}
                              y2={`${biometrics.landmarks.right_eye.y}%`}
                              stroke="#22d3ee"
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
                            <span className="absolute top-3 text-[8px] font-mono text-emerald-300 bg-black/80 px-1 rounded whitespace-nowrap">
                              TRUFA
                            </span>
                          </div>
                        )}

                        {biometrics.landmarks.left_eye &&
                          biometrics.landmarks.right_eye &&
                          biometrics.landmarks.nose_tip && (
                            <svg className="absolute inset-0 w-full h-full pointer-events-none">
                              <line
                                x1={`${(biometrics.landmarks.left_eye.x + biometrics.landmarks.right_eye.x) / 2}%`}
                                y1={`${(biometrics.landmarks.left_eye.y + biometrics.landmarks.right_eye.y) / 2}%`}
                                x2={`${biometrics.landmarks.nose_tip.x}%`}
                                y2={`${biometrics.landmarks.nose_tip.y}%`}
                                stroke="#10b981"
                                strokeWidth="1.25"
                              />
                            </svg>
                          )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Precision Viewfinder Frame */}
              <div className="absolute inset-0 pointer-events-none p-4">
                <div className="w-full h-full border border-emerald-500/15 rounded-lg relative">
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-400/80" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-400/80" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-400/80" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-400/80" />

                  {analyzing && (
                    <>
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(16,185,129,0.1)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.1)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none rounded-lg" />
                      <motion.div
                        initial={{ top: '4%' }}
                        animate={{ top: '94%' }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: 'easeInOut', repeatType: 'reverse' }}
                        className="absolute left-0 right-0 z-20 flex flex-col items-center pointer-events-none"
                      >
                        <div className="w-full h-[2px] bg-emerald-400 relative flex items-center justify-center">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-200 bg-black/90 px-2.5 py-0.5 rounded border border-emerald-500/50 -translate-y-4">
                            {analysisStatus || 'Analizando morfometría...'}
                          </div>
                        </div>
                      </motion.div>
                    </>
                  )}
                </div>
              </div>

              {/* Top-right Viewfinder HUD Controls */}
              <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
                {showEnhancedView && (
                  <span className="text-[10px] font-mono bg-emerald-500 text-slate-950 font-semibold px-2 py-1 rounded">
                    FILTRO ACTIVO
                  </span>
                )}
                {turboMode && (
                  <span
                    className="bg-[#07090E]/90 border border-amber-500/50 text-amber-300 text-[10px] font-mono font-semibold px-2 py-1 rounded flex items-center gap-1 tabular-nums"
                    title="Modo Turbo: resolución de captura 512px"
                  >
                    <Zap className="w-3 h-3 text-amber-400" />
                    512px
                  </span>
                )}
                <span className="bg-[#07090E]/90 border border-slate-700 text-[10px] font-mono px-2 py-1 rounded text-slate-300 tabular-nums">
                  UMBRAL {Math.round(minConfidence * 100)}%
                </span>
                {staticImage && (
                  <button
                    type="button"
                    onClick={() => startCamera(true)}
                    className="min-h-[30px] bg-[#07090E]/90 hover:bg-slate-800 text-white text-[11px] px-2.5 py-1 rounded border border-slate-700 cursor-pointer flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Cámara</span>
                  </button>
                )}
              </div>
            </div>

            {/* Calibration Controls Bar */}
            <div className="mb-4 bg-[#07090E] border border-slate-800 p-3.5 rounded-xl space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs border-b border-slate-800 pb-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    id="btn-toggle-turbo-mode"
                    type="button"
                    onClick={handleTurboModeToggle}
                    className={`min-h-[36px] text-xs px-3 py-1.5 rounded-lg border font-mono flex items-center gap-2 transition-colors cursor-pointer ${
                      turboMode
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#0F141D] border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                    title="Reduce la resolución a 512px para escaneos rápidos en campo"
                  >
                    <Zap className={`w-3.5 h-3.5 ${turboMode ? 'text-amber-400' : 'text-slate-400'}`} />
                    <span className="font-semibold">Modo Turbo</span>
                    <span className="text-[10px] text-slate-400 tabular-nums">
                      {turboMode ? '512px' : '800px'}
                    </span>
                  </button>

                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none min-h-[36px]">
                    <input
                      type="checkbox"
                      checked={autoEnhance}
                      onChange={(e) => setAutoEnhance(e.target.checked)}
                      className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-500/20 bg-[#0F141D] cursor-pointer"
                    />
                    <span className="font-mono text-[11px]">Realce Auto</span>
                  </label>

                  {biometrics?.landmarks && (
                    <label className="flex items-center gap-2 text-slate-300 cursor-pointer select-none min-h-[36px]">
                      <input
                        type="checkbox"
                        checked={showMesh}
                        onChange={(e) => setShowMesh(e.target.checked)}
                        className="rounded border-slate-700 text-emerald-500 focus:ring-emerald-500/20 bg-[#0F141D] cursor-pointer"
                      />
                      <span className="font-mono text-[11px] text-emerald-400">Malla HUD</span>
                    </label>
                  )}
                </div>

                {preprocessedData && (
                  <button
                    type="button"
                    onClick={() => setShowEnhancedView(!showEnhancedView)}
                    className="min-h-[34px] text-[11px] font-mono text-slate-300 hover:text-white px-2.5 py-1 rounded-lg bg-[#0F141D] border border-slate-800 hover:border-slate-700 flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5 text-emerald-400" />
                    {showEnhancedView ? 'Ver Original' : 'Ver Pre-procesada'}
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="text-xs font-mono font-semibold text-white">Confianza Mínima</span>
                    <span className="text-xs font-mono font-bold text-emerald-400 tabular-nums">
                      {Math.round(minConfidence * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {[
                      { val: 0.6, label: '60% Flexible' },
                      { val: 0.75, label: '75% Equilibrado' },
                      { val: 0.85, label: '85% Estricto' }
                    ].map((preset) => {
                      const isActive = Math.abs(minConfidence - preset.val) < 0.01;
                      return (
                        <button
                          key={preset.val}
                          type="button"
                          onClick={() => handleMinConfidenceChange(preset.val)}
                          className={`min-h-[30px] text-[10px] font-mono px-2.5 py-1 rounded-md transition-colors cursor-pointer border tabular-nums ${
                            isActive
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950 font-semibold'
                              : 'bg-[#0F141D] text-slate-400 hover:text-white border-slate-800'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">50%</span>
                  <input
                    type="range"
                    min="0.50"
                    max="0.95"
                    step="0.05"
                    value={minConfidence}
                    onChange={(e) => handleMinConfidenceChange(parseFloat(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                  />
                  <span className="text-[10px] font-mono text-slate-500 tabular-nums shrink-0">95%</span>
                </div>
              </div>
            </div>

            {/* Active Subject Strip */}
            {staticImage && !stream && (
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#07090E] border border-slate-800 text-xs mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={staticImage}
                    alt={selectedSampleName}
                    className="w-10 h-10 rounded-lg object-cover border border-slate-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{selectedSampleName}</div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">
                      {isSampleMixed ? 'Cruza · ' : ''}Fotograma listo para análisis
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startCamera(true)}
                  className="min-h-[36px] text-[11px] font-mono text-emerald-400 hover:text-emerald-300 border border-slate-800 bg-[#0F141D] px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ml-2"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>En Vivo</span>
                </button>
              </div>
            )}

            {/* Scan Error Alert */}
            {scanError && (
              <div className="mb-4 bg-red-500/10 border border-red-500/30 rounded-xl p-3.5 flex items-start gap-3 text-xs">
                <TriangleAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <div className="flex-1 text-red-200 leading-relaxed">
                  <div className="font-semibold text-red-300 font-mono uppercase text-[10px] mb-0.5">
                    Error en Escaneo Biométrico
                  </div>
                  <span>{scanError}</span>
                </div>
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

            {/* Primary Scan CTA */}
            <button
              id="btn-scan-adn"
              type="button"
              onClick={() => analyzeBiometrics()}
              disabled={analyzing || (!stream && !staticImage)}
              className="w-full min-h-[48px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-6 py-3.5 rounded-xl font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2.5 cursor-pointer"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{analysisStatus || 'Procesando firma biométrica...'}</span>
                </>
              ) : (
                <>
                  <Crosshair className="w-4 h-4" />
                  <span>Iniciar Escaneo Biométrico</span>
                </>
              )}
            </button>

            {/* Upload & Sample Selector */}
            <div className="mt-5 pt-5 border-t border-slate-800">
              <div className="flex justify-between items-center mb-3">
                <span className="text-[11px] uppercase tracking-wider text-slate-400 font-mono">
                  Muestras o carga local
                </span>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[34px] text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 font-mono cursor-pointer transition-colors px-2"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Subir archivo</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-5 gap-2">
                {SAMPLE_SUBJECTS.map((sample, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => selectSample(sample)}
                    className={`relative aspect-square rounded-lg overflow-hidden border transition-colors cursor-pointer group ${
                      staticImage === sample.url
                        ? 'border-emerald-400 ring-1 ring-emerald-400/50'
                        : 'border-slate-800 hover:border-slate-600'
                    }`}
                    title={sample.description}
                  >
                    <img
                      src={sample.url}
                      alt={sample.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent flex flex-col justify-end p-1.5 text-left">
                      <span className="text-[9px] text-white font-mono truncate font-medium">
                        {sample.name}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Optical Diagnostics Card */}
          {biometrics?.image_quality && (
            <div className="bg-[#0F141D] border border-slate-800 p-5 rounded-2xl">
              <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2.5">
                <h4 className="text-xs font-mono text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Diagnóstico Óptico</span>
                </h4>
                <span className="text-[10px] font-mono text-cyan-400">
                  {biometrics.image_quality.turboMode ? 'TURBO 512px · ' : ''}
                  {biometrics.image_quality.preprocessed ? 'REALCE ACTIVO' : 'ESTÁNDAR'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
                <div className="bg-[#07090E] border border-slate-800 p-2.5 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400 uppercase mb-1">Nitidez</div>
                  <div className="text-sm font-semibold text-emerald-400 font-mono">
                    {biometrics.image_quality.sharpnessScore}%
                  </div>
                  <div className="text-[10px] text-slate-400 capitalize mt-0.5">
                    {biometrics.image_quality.sharpness}
                  </div>
                </div>

                <div className="bg-[#07090E] border border-slate-800 p-2.5 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400 uppercase mb-1">Exposición</div>
                  <div className="text-sm font-semibold text-white font-mono">
                    {biometrics.image_quality.brightnessScore}/255
                  </div>
                  <div className="text-[10px] text-slate-400 capitalize mt-0.5">
                    {biometrics.image_quality.brightness === 'optimal'
                      ? 'Óptima'
                      : biometrics.image_quality.brightness}
                  </div>
                </div>

                <div className="bg-[#07090E] border border-slate-800 p-2.5 rounded-lg">
                  <div className="text-[10px] font-mono text-slate-400 uppercase mb-1">Resolución</div>
                  <div className="text-sm font-semibold text-white font-mono truncate">
                    {biometrics.image_quality.resolution}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">
                    {biometrics.image_quality.turboMode ? 'Modo Turbo' : 'Escala 1:1'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Biometric Dossier */}
        <div className="space-y-5">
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
                      className="bg-[#0F141D] border border-slate-800 p-6 md:p-7 rounded-2xl space-y-5"
                    >
                      <div className="flex items-start gap-4">
                        <div
                          className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                            isFilteredByConfidence
                              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400'
                              : 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                          }`}
                        >
                          {isFilteredByConfidence ? (
                            <Sliders className="w-5 h-5" />
                          ) : (
                            <TriangleAlert className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <div
                            className={`text-[11px] font-mono uppercase tracking-wider mb-1 font-semibold ${
                              isFilteredByConfidence ? 'text-cyan-400' : 'text-amber-400'
                            }`}
                          >
                            {isFilteredByConfidence
                              ? 'Filtro de confianza activo'
                              : 'Sujeto no animal'}
                          </div>
                          <h3 className="text-xl font-bold text-white tracking-tight">
                            {isFilteredByConfidence
                              ? `Fotograma descartado por umbral (${Math.round(
                                  (biometrics.min_confidence_applied || minConfidence) * 100
                                )}%)`
                              : 'No se detectó un animal en la toma'}
                          </h3>
                        </div>
                      </div>

                      <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 text-sm text-slate-300 leading-relaxed">
                        {biometrics.detection_status ||
                          'El análisis descartó el fotograma porque la confianza está por debajo del umbral configurado.'}
                      </div>

                      <ul className="text-xs text-slate-400 space-y-2 list-disc list-inside leading-relaxed">
                        {isFilteredByConfidence ? (
                          <>
                            <li>
                              El umbral activo ({Math.round((biometrics.min_confidence_applied || minConfidence) * 100)}%)
                              descartó detecciones ambiguas.
                            </li>
                            <li>Acerca la cámara al rostro del animal para cubrir al menos un 40% del encuadre.</li>
                            <li>Con sombras o movimiento, ajusta el umbral a 60% Flexible.</li>
                          </>
                        ) : (
                          <>
                            <li>Apunta directamente al rostro o perfil completo del animal.</li>
                            <li>Verifica que ambos ojos y el hocico estén enfocados.</li>
                            <li>Selecciona una de las muestras de la izquierda para probar el escáner.</li>
                          </>
                        )}
                      </ul>

                      <div className="flex flex-col sm:flex-row gap-3">
                        {isFilteredByConfidence && minConfidence > 0.65 && (
                          <button
                            type="button"
                            onClick={() => {
                              handleMinConfidenceChange(0.6);
                              setBiometrics(null);
                              setTimeout(() => {
                                analyzeBiometrics();
                              }, 120);
                            }}
                            className="min-h-[44px] bg-cyan-500 hover:bg-cyan-400 text-slate-950 py-2.5 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                          >
                            <Sliders className="w-4 h-4" />
                            <span>Ajustar a 60% y Reintentar</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            setBiometrics(null);
                            setPreprocessedData(null);
                            setTimeout(() => {
                              analyzeBiometrics();
                            }, 100);
                          }}
                          className="flex-1 min-h-[44px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 py-2.5 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <RefreshCw className="w-4 h-4" />
                          <span>Reintentar Escaneo</span>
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
                  className="bg-[#0F141D] border border-slate-800 p-5 md:p-6 rounded-2xl space-y-5"
                >
                  {/* Dossier Header */}
                  <div className="flex justify-between items-start gap-4 pb-4 border-b border-slate-800">
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-emerald-400 uppercase tracking-wider mb-1 flex items-center gap-1.5 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>ID Biométrico · ApacheID</span>
                      </div>
                      <h3 className="text-2xl font-bold text-white tracking-tight truncate">
                        {biometrics.breed}
                      </h3>
                      {biometrics.engine && (
                        <div className="text-[11px] font-mono text-slate-400 mt-1">
                          Motor: {biometrics.engine}
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0 tabular-nums">
                      <div className="text-[10px] font-mono uppercase text-slate-400">Precisión</div>
                      <div className="text-2xl font-bold font-mono text-emerald-400">
                        {(biometrics.precision_score * 100).toFixed(0)}%
                      </div>
                    </div>
                  </div>

                  {/* Ownership Banner */}
                  {registeredMatch ? (
                    <div className="bg-[#07090E] border border-emerald-500/40 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                          <Award className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase text-emerald-400 font-semibold">
                            Titularidad Oficial Acreditada
                          </div>
                          <div className="text-sm font-semibold text-white truncate">
                            {registeredMatch.name} · {registeredMatch.ownerName}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 truncate">
                            {registeredMatch.customOwnershipHash}
                          </div>
                        </div>
                      </div>
                      {onNavigateTab && (
                        <button
                          type="button"
                          onClick={() => onNavigateTab('my-animals')}
                          className="min-h-[38px] text-xs font-mono text-emerald-400 hover:text-white bg-[#0F141D] border border-slate-700 px-3 py-1.5 rounded-lg transition-colors shrink-0 cursor-pointer"
                        >
                          Ver registro →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-white">
                            ¿Eres el propietario de este animal?
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Emite su hash criptográfico único firmado con tu API Key.
                          </p>
                        </div>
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
                        className="w-full sm:w-auto min-h-[40px] bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-4 py-2 rounded-lg font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors shrink-0"
                      >
                        <Key className="w-3.5 h-3.5" />
                        <span>Registrar Propiedad</span>
                      </button>
                    </div>
                  )}

                  {/* Scanned Frame Preview & Classification */}
                  <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                        <Camera className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Fotograma Registrado</span>
                      </div>
                      <span
                        className={`text-[11px] font-mono font-semibold flex items-center gap-1.5 ${
                          biometrics.is_mixed_breed ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {biometrics.is_mixed_breed ? (
                          <>
                            <GitMerge className="w-3.5 h-3.5" />
                            <span>Cruza · {biometrics.breed}</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Raza Pura Estándar</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-800 bg-black">
                      <img
                        src={currentDisplayImage || staticImage || shepadoodleImg}
                        alt={`Fotograma de ${biometrics.breed}`}
                        className="w-full h-full object-contain"
                      />
                    </div>

                    {biometrics.is_mixed_breed && (
                      <div className="pt-1 text-xs text-slate-300 leading-relaxed flex items-start gap-2">
                        <GitMerge className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-amber-300 font-semibold">Mestizaje:</strong>{' '}
                          {biometrics.lineage_summary || 'Patrón fenotípico mixto detectado.'}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Visual DNA Hash */}
                  {biometrics.visual_dna_hash && (
                    <div>
                      <label className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1.5 font-mono">
                        Huella Criptográfica ADN Visual (SHA-256)
                      </label>
                      <div className="bg-[#07090E] border border-slate-800 px-3 py-2.5 rounded-lg flex items-center justify-between text-xs font-mono text-emerald-400">
                        <span className="truncate mr-2 select-all">{biometrics.visual_dna_hash}</span>
                        <button
                          type="button"
                          onClick={() => copyDnaHash(biometrics.visual_dna_hash)}
                          className="text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0 flex items-center gap-1 text-[11px]"
                          title="Copiar Hash"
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

                  {/* Lineage Breakdown */}
                  {biometrics.lineage_breakdown && biometrics.lineage_breakdown.length > 0 && (
                    <section className="bg-[#07090E] border border-slate-800 rounded-xl p-4 space-y-3.5">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3 gap-2">
                        <div className="flex items-center gap-2.5">
                          <GitMerge className="w-4 h-4 text-emerald-400 shrink-0" />
                          <div>
                            <h4 className="text-xs uppercase tracking-wider font-mono font-semibold text-white">
                              Composición de Cruza / Razas
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              Referencia y proporción fenotípica estimada
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400">
                          {biometrics.is_mixed_breed ? 'Cruza' : 'Pura'}
                        </span>
                      </div>

                      {biometrics.lineage_summary && (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {biometrics.lineage_summary}
                        </p>
                      )}

                      <div className="space-y-3">
                        {biometrics.lineage_breakdown.map((item, idx) => {
                          const ref = getBreedReference(item.breed);
                          const photo = item.photoUrl || ref.photoUrl;
                          const origin = item.origin || ref.origin;
                          const traits = item.observable_traits || ref.typicalTraits;

                          const barColors = [
                            'bg-emerald-400',
                            'bg-cyan-400',
                            'bg-amber-400',
                            'bg-indigo-400'
                          ];
                          const textColors = [
                            'text-emerald-400',
                            'text-cyan-400',
                            'text-amber-400',
                            'text-indigo-400'
                          ];
                          const colorIndex = idx % barColors.length;

                          return (
                            <div
                              key={idx}
                              className="bg-[#0F141D] border border-slate-800 rounded-xl p-3.5 space-y-2.5"
                            >
                              <div className="flex items-start gap-3.5">
                                <img
                                  src={photo}
                                  alt={`Referencia ${item.breed}`}
                                  onError={(e) => {
                                    e.currentTarget.src = shepadoodleImg;
                                  }}
                                  className="w-16 h-16 rounded-lg object-cover border border-slate-700 shrink-0 bg-black"
                                />

                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <h5 className="text-sm font-semibold text-white truncate">
                                      {item.breed}
                                    </h5>
                                    <span
                                      className={`text-lg font-bold font-mono tabular-nums shrink-0 ${textColors[colorIndex]}`}
                                    >
                                      {item.percentage}%
                                    </span>
                                  </div>

                                  {origin && (
                                    <div className="text-[11px] font-mono text-slate-400">
                                      Origen: {origin}
                                    </div>
                                  )}

                                  <div className="w-full bg-[#07090E] h-2 rounded-sm overflow-hidden border border-slate-800">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{ width: `${item.percentage}%` }}
                                      transition={{ duration: 0.7, delay: idx * 0.1, ease: 'easeOut' }}
                                      className={`h-full ${barColors[colorIndex]}`}
                                    />
                                  </div>
                                </div>
                              </div>

                              {traits && (
                                <p className="text-xs text-slate-400 leading-relaxed pt-2 border-t border-slate-800/80">
                                  <span className="text-slate-300 font-medium">Rasgos: </span>
                                  {traits}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Coat Pattern & Rhinarium */}
                  {(biometrics.coat_pattern || biometrics.rhinarium_analysis) && (
                    <section className="bg-[#07090E] border border-slate-800 rounded-xl p-4 space-y-2.5">
                      {biometrics.coat_pattern && (
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                            Patrón de Pelaje
                          </span>
                          <span className="text-xs text-slate-200">{biometrics.coat_pattern}</span>
                        </div>
                      )}
                      {biometrics.rhinarium_analysis && (
                        <div>
                          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                            Morfología Nasal (Trufa)
                          </span>
                          <span className="text-xs text-slate-200">{biometrics.rhinarium_analysis}</span>
                        </div>
                      )}
                    </section>
                  )}

                  {/* Unique Markings */}
                  <section>
                    <label className="text-[10px] text-slate-400 uppercase tracking-wider block mb-2.5 font-mono">
                      Marcas Únicas ({biometrics.unique_marks.length})
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {biometrics.unique_marks.map((mark, i) => (
                        <span
                          key={i}
                          className="bg-[#07090E] border border-slate-800 px-2.5 py-1 rounded-md text-xs text-slate-300"
                        >
                          {mark}
                        </span>
                      ))}
                    </div>
                  </section>

                  {/* Facial Geometry */}
                  <section>
                    <label className="text-[10px] text-slate-400 uppercase tracking-wider block mb-2.5 font-mono">
                      Geometría Facial y Proporciones
                    </label>
                    <div className="bg-[#07090E] border border-slate-800 rounded-xl px-3.5 py-2 space-y-1">
                      <MetricRow label="Simetría Craneofacial" value={biometrics.facial_geometry.symmetry} />
                      <MetricRow label="Distancia Interocular" value={biometrics.facial_geometry.eye_distance} />
                      <MetricRow label="Perfil de Hocico" value={biometrics.facial_geometry.snout_profile} />
                    </div>
                  </section>

                  {/* Actions */}
                  <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={downloadCertificate}
                        disabled={downloadingPdf}
                        className="min-h-[42px] bg-[#07090E] hover:bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <FileDown className="w-4 h-4 text-emerald-400" />
                        <span>{downloadingPdf ? 'Generando PDF...' : 'Certificado PDF'}</span>
                      </button>

                      {!registeredMatch && (
                        <button
                          id="btn-claim-ownership-footer"
                          type="button"
                          onClick={() => {
                            if (!isAuthenticated) {
                              openAuthModal();
                            } else {
                              setPetCustomName(selectedSampleName ? selectedSampleName.split(' ')[0] : 'Mi Mascota');
                              setIsRegisterModalOpen(true);
                            }
                          }}
                          className="min-h-[42px] bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 px-4 py-2 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Reclamar Titularidad</span>
                        </button>
                      )}
                    </div>

                    <button
                      id="btn-new-scan"
                      type="button"
                      onClick={() => {
                        setBiometrics(null);
                        setPreprocessedData(null);
                      }}
                      className="min-h-[40px] text-xs text-slate-400 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer px-2"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Nuevo Escaneo</span>
                    </button>
                  </div>
                </motion.div>
              )
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-[#0F141D] border border-dashed border-slate-800 p-10 rounded-2xl flex flex-col items-center justify-center text-center space-y-3 min-h-[380px]"
              >
                <div className="w-14 h-14 bg-[#07090E] rounded-xl flex items-center justify-center border border-slate-800">
                  <Search className="w-6 h-6 text-emerald-400/70" />
                </div>
                <div>
                  <h3 className="font-semibold mb-1 text-white text-base">Esperando lectura biométrica</h3>
                  <p className="text-xs text-slate-400 max-w-[280px] leading-relaxed">
                    Enfoca al animal frente al lente o selecciona una muestra para iniciar el análisis facial.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Privacy Note */}
          <div className="bg-[#0F141D] border border-slate-800 p-4 rounded-xl">
            <div className="text-[11px] font-mono text-emerald-400 mb-1 flex items-center gap-1.5 uppercase tracking-wider font-semibold">
              <Info className="w-3.5 h-3.5" />
              <span>Protección de Identidad Biométrica</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Los vectores biométricos se procesan de forma aislada y se firman con hash criptográfico SHA-256 sin exponer claves privadas en el navegador.
            </p>
          </div>
        </div>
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
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                      Propiedad declarada y verificada
                    </span>
                    <h3 className="text-xl font-bold text-white mt-1">
                      "{newlyRegisteredPet.name}" quedó registrado a tu nombre
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Se emitió tu hash único firmado con tu API Key personal.
                    </p>
                  </div>

                  <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 text-left space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase font-semibold">
                        Hash de Titularidad
                      </span>
                      <span className="text-[10px] font-mono text-cyan-400">
                        {newlyRegisteredPet.certificateNumber || 'OFICIAL'}
                      </span>
                    </div>
                    <div className="font-mono text-xs font-semibold text-white bg-[#0F141D] border border-slate-800 p-2.5 rounded-lg select-all break-all">
                      {newlyRegisteredPet.customOwnershipHash}
                    </div>
                    {newlyRegisteredPet.certificateNumber && (
                      <div className="text-[11px] text-cyan-300 font-mono">
                        N° Certificado: {newlyRegisteredPet.certificateNumber}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-500 font-mono">
                      Firma API: {newlyRegisteredPet.signature || 'HMAC-SHA256'}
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
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                        <Key className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white">Registrar Propiedad de Animal</h3>
                        <p className="text-[11px] text-slate-400 font-mono">
                          Firma criptográfica con tu API Key
                        </p>
                      </div>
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
                      alt="Fotograma"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase font-semibold block">
                        Fotograma Escaneado
                      </span>
                      <div className="text-xs font-semibold text-white truncate">
                        {biometrics?.breed || 'Canino'}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono truncate">
                        ADN: {biometrics?.visual_dna_hash || '0xHASH'}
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
                      placeholder="Ej. Apache, Luna, Kaiser, Toby"
                      className="w-full min-h-[42px] bg-[#07090E] border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-slate-300 block">
                        N° Microchip (Opcional)
                      </label>
                      <input
                        type="text"
                        value={petMicrochip}
                        onChange={(e) => setPetMicrochip(e.target.value)}
                        placeholder="Ej. SB-CHIP-98200"
                        className="w-full min-h-[40px] bg-[#07090E] border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-slate-300 block">
                        Notas / Señas (Opcional)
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

                  <div className="bg-[#07090E] border border-slate-800 rounded-xl p-3.5 space-y-1.5 font-mono text-[11px] tabular-nums">
                    <div className="text-slate-400 flex justify-between">
                      <span>Titular:</span>
                      <span className="text-white font-semibold">{user.name || user.email}</span>
                    </div>
                    <div className="text-slate-400 flex justify-between">
                      <span>API Key:</span>
                      <span className="text-emerald-400 truncate max-w-[180px]">
                        {user.apiKey ? user.apiKey.slice(0, 10) + '••••••••' : 'No activa'}
                      </span>
                    </div>
                    <div className="text-slate-400 flex justify-between pt-1 border-t border-slate-800">
                      <span>N° Certificado:</span>
                      <span className="text-cyan-400 font-semibold">
                        {(user.identificationNumber || user.id.replace('usr_', '')).trim()}/
                        {(user.interactions?.biometricsAnalyses || 0) + 1}/
                        {petCustomName ? petCustomName.toUpperCase().replace(/\s+/g, '_') : 'ANIMAL'}
                      </span>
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
                          <span>Firmando Registro...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          <span>Firmar y Reclamar Titularidad</span>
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
              className="bg-[#0F141D] border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl relative"
            >
              <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-[#07090E]/70">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">
                      Especificación Técnica y Seguridad
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Second Bit · Propiedad Intelectual HUAPI Rodríguez
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSecurityDocOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5 text-sm text-slate-300 leading-relaxed">
                <div className="bg-[#07090E] border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider font-mono">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Arquitectura Criptográfica</span>
                  </div>
                  <ul className="list-disc list-inside text-xs text-slate-300 space-y-1.5">
                    <li>
                      <strong className="text-white">Firma HMAC SHA-256:</strong> Cada registro recibe un hash único derivado de su ADN visual y la API Key del titular.
                    </li>
                    <li>
                      <strong className="text-white">Proxy de Servidor:</strong> Las inferencias de Gemini 4 se ejecutan en el backend sin exponer credenciales en el cliente.
                    </li>
                    <li>
                      <strong className="text-white">Empaquetado Ofuscado:</strong> Minificación y renombramiento de símbolos mediante Terser en producción.
                    </li>
                  </ul>
                </div>

                <div className="border border-slate-800 rounded-xl p-4 bg-[#07090E] flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-white">Documento Oficial de Seguridad</div>
                    <div className="text-[11px] text-slate-400">
                      Especificación técnica detallada y guía de despliegue.
                    </div>
                  </div>
                  <a
                    href="/docs/SECURITY_DOCUMENTATION.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition-colors shrink-0 flex items-center"
                  >
                    Ver Markdown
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
    <div className="flex justify-between items-center py-2 border-b border-slate-800/80 last:border-0 gap-4">
      <span className="text-xs text-slate-400 font-mono">{label}</span>
      <span className="text-xs font-medium text-slate-100 text-right">{value}</span>
    </div>
  );
}
