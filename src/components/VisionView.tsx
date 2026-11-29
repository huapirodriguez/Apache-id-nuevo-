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
  Sparkles,
  FileDown,
  Layers,
  Crosshair,
  Sliders,
  Check,
  Dna,
  GitMerge,
  ShieldCheck,
  Key,
  Lock,
  Award,
  X,
  Users,
  Scan,
  Globe,
  MapPin,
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

// Sample animal images for fast testing without camera
const SAMPLE_SUBJECTS = [
  {
    name: 'Cruza Boyero de Berna x Caniche',
    url: shepadoodleImg,
    type: 'Mestizo Canino (Cruza)',
    isMixed: true,
    description: 'Ejemplar cruza de Boyero de Berna (60%) y Caniche Poodle (40%)'
  },
  {
    name: 'Corgi Pembroke',
    url: 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?w=600&auto=format&fit=crop&q=80',
    type: 'Canino',
    isMixed: false,
    description: 'Raza pura Welsh Corgi Pembroke'
  },
  {
    name: 'Golden Retriever',
    url: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=80',
    type: 'Canino',
    isMixed: false,
    description: 'Raza pura Golden Retriever estándar'
  },
  {
    name: 'Gato Común Mestizo',
    url: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&auto=format&fit=crop&q=80',
    type: 'Felino',
    isMixed: true,
    description: 'Felino mestizo atigrado europeo'
  },
  {
    name: 'Caballo Árabe',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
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
  const [telemetryRegions, setTelemetryRegions] = useState<Array<{ name: string; count: number; scansCount?: number; isPrimary?: boolean }>>([
    { name: 'Nodo Cono Sur (AR/CL/UY)', count: 1, scansCount: 1172, isPrimary: true },
    { name: 'Nodo Andino (CO/PE)', count: 0, scansCount: 192 },
    { name: 'Nodo Internacional (MX/ES/US)', count: 0, scansCount: 66 }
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
  const [clientLocation, setClientLocation] = useState<{ country: string; code: string; region: string }>({
    country: 'Argentina',
    code: 'AR',
    region: 'Nodo Cono Sur'
  });

  // Polling for real-time users, regions, and processed animals in ApacheID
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
        if (data.clientDetectedLocation) {
          setClientLocation(data.clientDetectedLocation);
        }
      }
    } catch {
      // Fallback
    }
  }, []);

  useEffect(() => {
    fetchRealtimeStats();
    const interval = setInterval(fetchRealtimeStats, 3000);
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

  // Check if current scanned animal has already been registered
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
        if (!isNaN(parsed) && parsed >= 0.50 && parsed <= 0.95) return parsed;
      }
    } catch {}
    return 0.75;
  });

  const handleMinConfidenceChange = (val: number) => {
    const clamped = Math.max(0.50, Math.min(0.95, Math.round(val * 100) / 100));
    setMinConfidence(clamped);
    try {
      localStorage.setItem('apacheid_min_confidence', String(clamped));
    } catch {}
  };

  // Turbo Mode for rapid field scanning (reduces capture resolution to 512px)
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

  // Keep refs synchronized with state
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

  // Initialize camera stream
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
      // Only run initial demo scan if live camera did not start and sample image is active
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

  // Handle uploaded file or sample selection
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

  // Run Biometrics Scanner with Image Pre-processing Service
  const analyzeBiometrics = async (overrideSource?: string) => {
    setAnalyzing(true);
    setScanError(null);
    setAnalysisStatus('Capturando fotograma óptico...');

    try {
      let captureSource = typeof overrideSource === 'string' ? overrideSource : (staticImageRef.current || '');

      if (!captureSource && videoRef.current) {
        const video = videoRef.current;
        if (video.readyState < 2 || video.videoWidth === 0) {
          await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('La cámara aún está enfocando. Espera un instante e intenta nuevamente.')), 1500);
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
      // Immediately refresh live telemetry counter from persistent store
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

  // Export Certificate in PDF
  const downloadCertificate = () => {
    if (!biometrics || !biometrics.is_animal) return;
    setDownloadingPdf(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Background
      doc.setFillColor(10, 15, 20);
      doc.rect(0, 0, 210, 297, 'F');

      // Top cybernetic border
      doc.setDrawColor(16, 185, 129);
      doc.setLineWidth(1.5);
      doc.line(15, 15, 195, 15);

      // Title & Header
      doc.setTextColor(16, 185, 129);
      doc.setFontSize(22);
      doc.text('APACHEID • DOSSIER BIOMÉTRICO', 20, 28);

      doc.setTextColor(200, 200, 200);
      doc.setFontSize(10);
      doc.text('SECOND BIT DEFENSE & ANIMAL RECOGNITION NEXUS', 20, 35);
      doc.text(`REGISTRO OFICIAL • ID: ${biometrics.visual_dna_hash || '0xUNKNOWN'}`, 20, 41);

      // Divider
      doc.setDrawColor(255, 255, 255);
      doc.setDrawColor(40, 50, 60);
      doc.setLineWidth(0.5);
      doc.line(20, 46, 190, 46);

      // Main Data Box
      doc.setFillColor(18, 24, 32);
      doc.roundedRect(20, 50, 170, 58, 3, 3, 'F');

      // Embed scanned subject photo if available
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
      } catch {
        // Continue if embedding format fails
      }

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.text(biometrics.breed.slice(0, 38), 28, 61);

      doc.setFontSize(9.5);
      doc.setTextColor(16, 185, 129);
      doc.text(`Índice de Precisión: ${(biometrics.precision_score * 100).toFixed(1)}% • Tipo: ${biometrics.is_mixed_breed ? 'Mestizo / Cruza' : 'Raza Definida'}`, 28, 68);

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

      // Lineage & Breed Mixture Breakdown Box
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

      // Unique Markings Section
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

      // Visual DNA Cryptographic Hash Block
      doc.setFillColor(16, 185, 129);
      doc.roundedRect(20, 206, 170, 22, 2, 2, 'F');
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(8.5);
      doc.text('HASH CRIPTOGRÁFICO DE ADN VISUAL (SHA-256 GENERADO):', 26, 213);
      doc.setFontSize(10.5);
      doc.text(biometrics.visual_dna_hash || '0x0000000000000000', 26, 221);

      // Security Footer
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

  // Active image to display (processed vs original)
  const currentDisplayImage =
    showEnhancedView && preprocessedData?.processedDataUrl
      ? preprocessedData.processedDataUrl
      : staticImage;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="max-w-6xl mx-auto p-4 md:p-6 lg:p-8 space-y-6"
    >
      {/* Real-time Connected Users & Monotonic Processed Animals Banner */}
      <div
        id="banner-apacheid-live-users"
        className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 sm:p-5 flex flex-col gap-4 shadow-lg shadow-emerald-500/5 relative overflow-hidden"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          {/* Metric 1: People Connected */}
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5 animate-ping" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute -top-0.5 -right-0.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                  EN VIVO • RED APACHEID
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[9px] font-mono text-white/50 bg-black/40 px-1.5 py-0.5 rounded border border-white/10">
                  Dato Real Exacto
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight">
                  {liveUsersCount}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-emerald-300">
                  {liveUsersCount === 1 ? 'persona conectada en vivo y en directo' : 'personas conectadas en vivo y en directo'}
                </span>
              </div>
            </div>
          </div>

          {/* Metric 2: Conteo continuo de animales procesados desde el día cero */}
          <div className="flex items-center gap-3.5 border-t md:border-t-0 md:border-l border-white/10 pt-3 md:pt-0 md:pl-6">
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
                <Scan className="w-6 h-6" />
              </div>
              <span className="w-2 h-2 rounded-full bg-cyan-400 absolute -top-0.5 -right-0.5 animate-ping" />
              <span className="w-2 h-2 rounded-full bg-cyan-400 absolute -top-0.5 -right-0.5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
                  CONTEO CONTINUO DE ANIMALES PROCESADOS DESDE EL DÍA CERO
                </span>
                <span className="bg-cyan-500/20 text-cyan-300 text-[9px] font-mono px-1.5 py-0.2 rounded font-bold">
                  {activeProcessingNow} en proceso ahora
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                <span className="text-2xl sm:text-3xl font-black font-mono text-white tracking-tight text-cyan-100">
                  {totalProcessedAnimals.toLocaleString()}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-cyan-300">
                  escaneos biométricos acumulados en tiempo real
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Regional Telemetry & Top Scanning Country Bar */}
        <div className="pt-3 border-t border-white/10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 text-xs font-mono">
          {/* Active Nodes by Region */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-white/40 flex items-center gap-1 text-[11px]">
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>Nodos Activos:</span>
            </span>
            {telemetryRegions.map((reg, idx) => (
              <div
                key={idx}
                className={`px-2.5 py-1 rounded-lg border text-[11px] flex items-center gap-1.5 ${
                  reg.isPrimary || reg.count > 0
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold'
                    : 'bg-black/40 border-white/10 text-white/50'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    reg.count > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-white/20'
                  }`}
                />
                <span>{reg.name}:</span>
                <span className="text-white font-mono">{reg.count} en vivo</span>
                {reg.scansCount && (
                  <span className="text-[10px] text-white/40">({reg.scansCount} escaneos)</span>
                )}
              </div>
            ))}
          </div>

          {/* Top Country Leader in Biometric Scans */}
          <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-start">
            {topScanningCountry && (
              <div className="flex items-center gap-2 bg-black/60 border border-cyan-500/30 px-3 py-1.5 rounded-xl text-[11px] text-white">
                <div className="flex items-center gap-1.5 text-cyan-400 font-bold">
                  <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
                  <span>País Líder:</span>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-1.5 py-0.5 rounded font-bold">
                    {topScanningCountry.name} ({topScanningCountry.code})
                  </span>
                  <span className="text-white/80 font-bold">
                    {topScanningCountry.totalScans.toLocaleString()} escaneos ({topScanningCountry.percentage}%)
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Viewfinder Left / Dossier Right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* LEFT COLUMN: Optical Sensor Viewfinder & Pipeline Controls */}
      <div className="space-y-6">
        <div className="bg-white/5 border border-white/10 p-6 md:p-8 rounded-2xl relative shadow-xl backdrop-blur-md">
          {/* Header */}
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold">
                  SISTEMA APACHEID • VISIÓN BIOMÉTRICA
                </span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Escáner Facial</h2>
            </div>
            <div className="bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl text-xs font-mono text-white/70 flex items-center gap-2">
              <Sliders className="w-3.5 h-3.5 text-emerald-400" />
              <span>IA PRE-PROCESO</span>
            </div>
          </div>

          <p className="text-white/60 text-sm mb-6 max-w-sm leading-relaxed">
            Motor de biometría animal por ADN Visual. Pre-procesamiento de contraste adaptativo y morfometría facial computacional asistida por Gemini 4.
          </p>

          {/* Optical Viewfinder */}
          <div className="relative aspect-video bg-black rounded-2xl border border-white/10 overflow-hidden mb-4 group shadow-inner">
            {/* Status if loading stream */}
            {!stream && !cameraError && !staticImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white/40 gap-3 bg-black/80 z-20">
                <RefreshCw className="animate-spin w-8 h-8 text-emerald-400" />
                <span className="text-xs uppercase font-mono tracking-widest text-emerald-400">
                  Iniciando Lentes Ópticos...
                </span>
              </div>
            )}

            {/* Camera Permission Denied / Error Overlay */}
            {cameraError && !staticImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center gap-4 bg-[#0a0f14]/95 z-30 backdrop-blur-md">
                {isCameraPermissionDenied ? (
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
                    <CameraOff className="w-6 h-6 animate-pulse" />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400">
                    <TriangleAlert className="w-6 h-6" />
                  </div>
                )}

                <div className="max-w-md space-y-1.5">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    {isCameraPermissionDenied
                      ? 'Acceso a la Cámara Denegado'
                      : 'Sensor Óptico No Disponible'}
                  </h3>
                  <p className="text-xs text-white/70 leading-relaxed">
                    {isCameraPermissionDenied
                      ? 'El navegador tiene bloqueado el permiso de captura de video para este sitio web. Para escanear en tiempo real, habilita el permiso de cámara.'
                      : cameraError}
                  </p>
                </div>

                {isCameraPermissionDenied && (
                  <div className="bg-black/60 border border-white/10 rounded-xl p-3 text-left max-w-sm w-full space-y-1.5 text-[11px] text-white/60 font-mono">
                    <div className="text-amber-300 font-bold flex items-center gap-1.5 text-[11px]">
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Cómo habilitar la cámara:</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 pl-1 text-[10px] text-white/70">
                      <li>Haz clic en el icono del candado o cámara 🔒 en la barra de direcciones de tu navegador.</li>
                      <li>Cambia el permiso de <strong>Cámara</strong> a <strong>Permitir</strong>.</li>
                      <li>Presiona el botón de abajo para reactivar el sensor.</li>
                    </ol>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    onClick={() => startCamera(true)}
                    className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold font-mono transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-500/20 active:scale-95"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Solicitar Permiso Nuevamente</span>
                  </button>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-mono font-medium transition-all flex items-center gap-2 cursor-pointer border border-white/10"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Cargar Imagen</span>
                  </button>

                  <button
                    onClick={() => {
                      updateStaticImage(shepadoodleImg);
                      setSelectedSampleName('Cruza Boyero de Berna x Caniche');
                      setIsSampleMixed(true);
                      setCameraError(null);
                      setScanError(null);
                      setIsCameraPermissionDenied(false);
                    }}
                    className="px-3 py-2 rounded-xl bg-black/50 hover:bg-black/80 text-white/70 hover:text-white text-xs font-mono transition-all border border-white/10 cursor-pointer"
                  >
                    Usar Muestra de Prueba
                  </button>
                </div>
              </div>
            )}

            {/* Live Video Feed */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover transition-opacity ${staticImage ? 'hidden' : 'block'}`}
            />

            {/* Static Image / Sample Display (centered exact-aspect wrapper so landmark % align 1:1) */}
            {currentDisplayImage && (
              <div className="w-full h-full flex items-center justify-center bg-black">
                <div className="relative inline-flex items-center justify-center max-w-full max-h-full">
                  <img
                    src={currentDisplayImage}
                    alt="Sujeto de prueba"
                    crossOrigin="anonymous"
                    className="max-w-full max-h-full w-auto h-auto object-contain block"
                  />

                  {/* BIOMETRIC LANDMARKS OVERLAY (Aligned 1:1 with the analyzed image) */}
                  {biometrics?.is_animal && biometrics.landmarks && showMesh && !analyzing && (
                    <div className="absolute inset-0 z-10 pointer-events-none">
                      {/* Face Bounding Box */}
                      {biometrics.landmarks.face_box && (
                        <div
                          className="absolute border border-emerald-400/80 bg-emerald-400/5 rounded-lg shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all duration-500"
                          style={{
                            top: `${biometrics.landmarks.face_box.ymin}%`,
                            left: `${biometrics.landmarks.face_box.xmin}%`,
                            width: `${biometrics.landmarks.face_box.xmax - biometrics.landmarks.face_box.xmin}%`,
                            height: `${biometrics.landmarks.face_box.ymax - biometrics.landmarks.face_box.ymin}%`
                          }}
                        >
                          <div className="absolute -top-5 left-1 text-[9px] font-mono text-emerald-400 bg-black/80 px-1.5 py-0.5 rounded border border-emerald-500/30">
                            ROSTRO • [{(biometrics.precision_score * 100).toFixed(0)}%]
                          </div>
                        </div>
                      )}

                      {/* Left Eye Reticle */}
                      {biometrics.landmarks.left_eye && (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                          style={{
                            left: `${biometrics.landmarks.left_eye.x}%`,
                            top: `${biometrics.landmarks.left_eye.y}%`
                          }}
                        >
                          <div className="w-5 h-5 rounded-full border border-cyan-400 animate-ping opacity-75" />
                          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_cyan]" />
                          <span className="absolute top-3 text-[8px] font-mono text-cyan-300 bg-black/70 px-1 rounded whitespace-nowrap">
                            OJO IZQ
                          </span>
                        </div>
                      )}

                      {/* Right Eye Reticle */}
                      {biometrics.landmarks.right_eye && (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                          style={{
                            left: `${biometrics.landmarks.right_eye.x}%`,
                            top: `${biometrics.landmarks.right_eye.y}%`
                          }}
                        >
                          <div className="w-5 h-5 rounded-full border border-cyan-400 animate-ping opacity-75" />
                          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_cyan]" />
                          <span className="absolute top-3 text-[8px] font-mono text-cyan-300 bg-black/70 px-1 rounded whitespace-nowrap">
                            OJO DER
                          </span>
                        </div>
                      )}

                      {/* Inter-pupillary Connecting Line */}
                      {biometrics.landmarks.left_eye && biometrics.landmarks.right_eye && (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none">
                          <line
                            x1={`${biometrics.landmarks.left_eye.x}%`}
                            y1={`${biometrics.landmarks.left_eye.y}%`}
                            x2={`${biometrics.landmarks.right_eye.x}%`}
                            y2={`${biometrics.landmarks.right_eye.y}%`}
                            stroke="#22d3ee"
                            strokeWidth="1.5"
                            strokeDasharray="3 3"
                          />
                        </svg>
                      )}

                      {/* Nose Tip / Rhinarium Reticle */}
                      {biometrics.landmarks.nose_tip && (
                        <div
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center"
                          style={{
                            left: `${biometrics.landmarks.nose_tip.x}%`,
                            top: `${biometrics.landmarks.nose_tip.y}%`
                          }}
                        >
                          <div className="w-3.5 h-3.5 rounded-full border-2 border-emerald-400 bg-emerald-400/30 shadow-[0_0_10px_#10b981]" />
                          <span className="absolute top-3 text-[8px] font-mono text-emerald-300 bg-black/70 px-1 rounded whitespace-nowrap">
                            TRUFA / RHINARIUM
                          </span>
                        </div>
                      )}

                      {/* Craniofacial Bridge Vector (Eyes Midpoint to Nose) */}
                      {biometrics.landmarks.left_eye && biometrics.landmarks.right_eye && biometrics.landmarks.nose_tip && (
                        <svg className="absolute inset-0 w-full h-full pointer-events-none">
                          <line
                            x1={`${(biometrics.landmarks.left_eye.x + biometrics.landmarks.right_eye.x) / 2}%`}
                            y1={`${(biometrics.landmarks.left_eye.y + biometrics.landmarks.right_eye.y) / 2}%`}
                            x2={`${biometrics.landmarks.nose_tip.x}%`}
                            y2={`${biometrics.landmarks.nose_tip.y}%`}
                            stroke="#10b981"
                            strokeWidth="1.5"
                          />
                        </svg>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Cybernetic HUD Targeting Reticle & Scanning Beam */}
            <div className="absolute inset-0 pointer-events-none p-5">
              <div className="w-full h-full border border-emerald-500/20 rounded-xl relative">
                {/* Corner Brackets */}
                <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-emerald-400" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-emerald-400" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-emerald-400" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-emerald-400" />

                {/* Laser Scanning Bar and Framer Motion Biometric Processing HUD */}
                {analyzing && (
                  <>
                    {/* Pulsing Holographic Ambient Glow */}
                    <motion.div
                      initial={{ opacity: 0.15 }}
                      animate={{ opacity: [0.15, 0.45, 0.15] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-0 bg-radial from-emerald-500/20 via-cyan-500/10 to-transparent pointer-events-none rounded-xl"
                    />

                    {/* Cybernetic Digital Grid Scanner Matrix */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.25 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-[linear-gradient(to_right,rgba(16,185,129,0.15)_1px,transparent_1px),linear-gradient(to_bottom,rgba(16,185,129,0.15)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none rounded-xl"
                    />

                    {/* Biometric Central Reticle Focus Target with rotation and pulse */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      {/* Rotating Outer Radar Ring */}
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
                        className="w-36 h-36 sm:w-44 sm:h-44 rounded-full border border-dashed border-emerald-400/50 flex items-center justify-center relative shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                      >
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
                      </motion.div>

                      {/* Counter-rotating Inner Precision Ring */}
                      <motion.div
                        animate={{ rotate: -360 }}
                        transition={{ repeat: Infinity, duration: 5, ease: 'linear' }}
                        className="absolute w-24 h-24 sm:w-28 sm:h-28 rounded-full border border-cyan-400/60 border-t-transparent border-b-transparent flex items-center justify-center"
                      >
                        <div className="w-2 h-2 rounded-full bg-emerald-300 animate-ping" />
                      </motion.div>

                      {/* Pulsing Core Target Eye */}
                      <motion.div
                        animate={{ scale: [0.9, 1.15, 0.9], opacity: [0.7, 1, 0.7] }}
                        transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
                        className="absolute w-12 h-12 rounded-full bg-emerald-500/20 border-2 border-emerald-400 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.8)] backdrop-blur-xs"
                      >
                        <div className="w-3 h-3 rounded-full bg-emerald-400 shadow-[0_0_10px_#10b981]" />
                      </motion.div>
                    </div>

                    {/* Dual Laser Scanning Beam with Top-to-Bottom Sweep */}
                    <motion.div
                      initial={{ top: '3%' }}
                      animate={{ top: '94%' }}
                      transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut', repeatType: 'reverse' }}
                      className="absolute left-0 right-0 z-20 flex flex-col items-center pointer-events-none"
                    >
                      {/* Trailing soft laser beam blur */}
                      <div className="w-full h-8 bg-gradient-to-t from-emerald-500/30 to-transparent blur-xs pointer-events-none" />
                      
                      {/* Crisp Laser Line */}
                      <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_18px_rgba(16,185,129,1)] relative flex items-center justify-center">
                        <div className="absolute left-4 right-4 h-[1px] bg-cyan-300 shadow-[0_0_8px_cyan]" />
                        
                        {/* Dynamic Holographic Telemetry Badge */}
                        <motion.div
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ repeat: Infinity, duration: 0.8 }}
                          className="text-[9px] font-mono uppercase tracking-widest text-emerald-200 bg-black/90 px-2.5 py-1 rounded-full border border-emerald-400/70 shadow-[0_0_16px_rgba(16,185,129,0.5)] flex items-center gap-1.5 -translate-y-5"
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                          <span>{analysisStatus || 'EXTRAYENDO VECTOR FACIAL...'}</span>
                        </motion.div>
                      </div>
                    </motion.div>

                    {/* Floating Real-time HUD Telemetry Indicators */}
                    <div className="absolute top-2 left-2 z-20 flex items-center gap-2">
                      <motion.div
                        animate={{ opacity: [0.6, 1, 0.6] }}
                        transition={{ repeat: Infinity, duration: 1.1 }}
                        className="bg-black/80 border border-emerald-500/50 text-emerald-400 text-[9px] font-mono px-2 py-0.5 rounded flex items-center gap-1.5 shadow"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>BIO-SCAN ACTIVO: GEMINI 4</span>
                      </motion.div>
                    </div>

                    <div className="absolute bottom-2 left-2 z-20 flex items-center gap-2">
                      <motion.div
                        animate={{ opacity: [0.7, 1, 0.7] }}
                        transition={{ repeat: Infinity, duration: 1.4 }}
                        className="bg-black/80 border border-cyan-500/50 text-cyan-300 text-[9px] font-mono px-2 py-0.5 rounded flex items-center gap-1.5 shadow"
                      >
                        <span>CALIBRANDO EXPOSICIÓN Y TRUFA</span>
                      </motion.div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Top-right Viewfinder Badge */}
            <div className="absolute top-3 right-3 flex items-center gap-2 z-20">
              {showEnhancedView && (
                <span className="text-[10px] font-mono bg-emerald-500 text-black font-bold px-2 py-0.5 rounded shadow">
                  FILTRO BIOMÉTRICO ACTIVO
                </span>
              )}
              {/* Turbo Mode Active HUD Tag */}
              {turboMode && (
                <div
                  className="bg-amber-500/20 border border-amber-400/80 text-amber-300 text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg backdrop-blur-md flex items-center gap-1.5 shadow-[0_0_12px_rgba(245,158,11,0.35)] animate-pulse"
                  title="Modo Turbo activo: resolución reducida a 512px para captura masiva veloz en campo"
                >
                  <Zap className="w-3 h-3 text-amber-400 fill-amber-400" />
                  <span>TURBO • 512px</span>
                </div>
              )}
              {/* Active Confidence Threshold HUD Tag */}
              <div
                className="bg-black/75 border border-emerald-500/30 text-[10px] font-mono px-2.5 py-1 rounded-lg backdrop-blur-md flex items-center gap-1.5 shadow"
                title="Umbral de confianza mínima activo para descartar falsos positivos y acelerar el escaneo"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-white/60">UMBRAL:</span>
                <span className="text-emerald-400 font-bold">{Math.round(minConfidence * 100)}%</span>
              </div>
              {staticImage && (
                <button
                  onClick={() => startCamera(true)}
                  className="bg-black/70 hover:bg-black text-white text-[11px] px-3 py-1.5 rounded-lg border border-white/20 backdrop-blur-sm cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  Cámara
                </button>
              )}
            </div>
          </div>

          {/* VIEW CONTROLS & ADJUSTABLE MINIMUM CONFIDENCE THRESHOLD BAR */}
          <div className="mb-4 bg-white/5 border border-white/10 p-3.5 rounded-xl space-y-3">
            {/* Top Row: Visual Aids, Turbo Mode & Mesh Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs border-b border-white/5 pb-2.5">
              <div className="flex flex-wrap items-center gap-3">
                {/* Turbo Mode Field Toggle Switch */}
                <button
                  id="btn-toggle-turbo-mode"
                  type="button"
                  onClick={handleTurboModeToggle}
                  className={`text-xs px-2.5 py-1 rounded-lg border font-mono flex items-center gap-1.5 transition-all cursor-pointer ${
                    turboMode
                      ? 'bg-amber-500/25 border-amber-400 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.3)] ring-1 ring-amber-400/50'
                      : 'bg-white/5 border-white/10 text-white/60 hover:text-white hover:bg-white/10'
                  }`}
                  title="Modo Turbo para campo: reduce la resolución a 512px para maximizar la velocidad en escaneos masivos"
                >
                  <Zap className={`w-3.5 h-3.5 ${turboMode ? 'text-amber-400 fill-amber-400 animate-bounce' : 'text-white/40'}`} />
                  <span className="font-bold">Modo Turbo</span>
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-bold transition-colors ${
                      turboMode ? 'bg-amber-500 text-black shadow-sm' : 'bg-white/10 text-white/50'
                    }`}
                  >
                    {turboMode ? '512px ACTIVO' : '800px'}
                  </span>
                </button>

                <label className="flex items-center gap-2 text-white/80 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoEnhance}
                    onChange={(e) => setAutoEnhance(e.target.checked)}
                    className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20 bg-black/40 cursor-pointer"
                  />
                  <span className="font-mono text-[11px]">Realce Auto</span>
                </label>

                {biometrics?.landmarks && (
                  <label className="flex items-center gap-2 text-white/80 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showMesh}
                      onChange={(e) => setShowMesh(e.target.checked)}
                      className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20 bg-black/40 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-emerald-400 font-bold">Malla HUD</span>
                  </label>
                )}
              </div>

              {preprocessedData && (
                <button
                  onClick={() => setShowEnhancedView(!showEnhancedView)}
                  className="text-[11px] font-mono text-white/70 hover:text-white px-2 py-1 rounded bg-white/5 border border-white/10 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Layers className="w-3 h-3 text-emerald-400" />
                  {showEnhancedView ? 'Ver Original' : 'Ver Pre-procesada'}
                </button>
              )}
            </div>

            {/* Adjustable Minimum Confidence Threshold Parameter */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="text-xs font-mono font-bold text-white tracking-wide">
                    Confianza Mínima:
                  </span>
                  <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">
                    {Math.round(minConfidence * 100)}%
                  </span>
                  <span className="text-[10px] font-mono text-white/50 hidden sm:inline">
                    {minConfidence <= 0.65
                      ? '• Flexible / Tomas con Sombra'
                      : minConfidence <= 0.80
                      ? '• Balance Óptimo (Recomendado)'
                      : '• Ultra Rápido / Cero Falsos Positivos'}
                  </span>
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-white/40 mr-1 hidden xs:inline">Presets:</span>
                  <button
                    type="button"
                    onClick={() => handleMinConfidenceChange(0.60)}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded transition-all cursor-pointer ${
                      Math.abs(minConfidence - 0.60) < 0.01
                        ? 'bg-emerald-500 text-black font-bold shadow'
                        : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-white/10'
                    }`}
                    title="Permisivo para ángulos lejanos o baja iluminación"
                  >
                    60% Flexible
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMinConfidenceChange(0.75)}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded transition-all cursor-pointer ${
                      Math.abs(minConfidence - 0.75) < 0.01
                        ? 'bg-emerald-500 text-black font-bold shadow'
                        : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-white/10'
                    }`}
                    title="Recomendado: balance óptimo de velocidad y precisión"
                  >
                    75% Equilibrado
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMinConfidenceChange(0.85)}
                    className={`text-[10px] font-mono px-2 py-0.5 rounded transition-all cursor-pointer ${
                      Math.abs(minConfidence - 0.85) < 0.01
                        ? 'bg-emerald-500 text-black font-bold shadow'
                        : 'bg-white/5 text-white/60 hover:text-white hover:bg-white/10 border border-white/10'
                    }`}
                    title="Alta precisión: descarta de inmediato falsos positivos para acelerar la captura"
                  >
                    85% Rápido
                  </button>
                </div>
              </div>

              {/* Responsive Range Slider */}
              <div className="flex items-center gap-3 pt-0.5">
                <span className="text-[10px] font-mono text-white/40 shrink-0">50%</span>
                <input
                  type="range"
                  min="0.50"
                  max="0.95"
                  step="0.05"
                  value={minConfidence}
                  onChange={(e) => handleMinConfidenceChange(parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-black/60 rounded-lg appearance-none cursor-pointer accent-emerald-400 border border-white/10 hover:border-emerald-500/40 transition-colors"
                />
                <span className="text-[10px] font-mono text-white/40 shrink-0">95%</span>
              </div>
              <p className="text-[10px] text-white/50 font-mono leading-normal">
                Permite que el escáner se enfoque rápidamente en las características biométricas, evitando falsos positivos que ralentizan la captura.
              </p>
            </div>
          </div>

          {/* Active Subject Loaded Info Banner */}
          {staticImage && !stream && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-black/50 border border-white/10 text-xs shadow-sm mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-emerald-500/40 shrink-0 shadow">
                  <img
                    src={staticImage}
                    alt={selectedSampleName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-emerald-500/10 pointer-events-none" />
                </div>
                <div className="min-w-0">
                  <div className="font-bold text-white flex items-center gap-1.5 truncate">
                    <span className="truncate">{selectedSampleName}</span>
                    {isSampleMixed && (
                      <span className="text-[9px] font-mono bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.5 rounded shrink-0">
                        Cruza
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-emerald-400/80 font-mono truncate">
                    Fotograma activo en lente óptico • Listo para escaneo
                  </div>
                </div>
              </div>

              <button
                onClick={() => startCamera(true)}
                className="text-[11px] font-mono text-emerald-400 hover:text-emerald-300 border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition-colors shrink-0 ml-2"
                title="Activar cámara en vivo"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>En Vivo</span>
              </button>
            </div>
          )}

          {/* Visible Scan Error Alert (when Gemini 4 / network returns an error) */}
          {scanError && (
            <div className="mb-4 bg-red-500/10 border border-red-500/30 rounded-xl p-3.5 flex items-start gap-3 text-xs">
              <TriangleAlert className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <div className="flex-1 text-red-200 leading-relaxed">
                <div className="font-bold text-red-300 font-mono uppercase text-[10px] mb-0.5">
                  Error en Escaneo Biométrico (Gemini 4)
                </div>
                <span>{scanError}</span>
              </div>
              <button
                type="button"
                onClick={() => setScanError(null)}
                className="text-red-300/70 hover:text-white cursor-pointer"
                aria-label="Cerrar error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Action Button: Scan */}
          <button
            id="btn-scan-adn"
            onClick={() => analyzeBiometrics()}
            disabled={analyzing || (!stream && !staticImage)}
            className="w-full bg-emerald-500 text-black px-6 py-4 rounded-xl font-bold text-sm tracking-tight hover:scale-[1.01] active:scale-95 transition-all shadow-xl shadow-emerald-500/20 disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-3 cursor-pointer"
          >
            {analyzing ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>{analysisStatus || 'PROCESANDO FIRMA BIOMÉTRICA...'}</span>
              </>
            ) : (
              <>
                <Crosshair className="w-5 h-5" />
                <span>INICIAR ESCANEO BIOMÉTRICO (GEMINI 4)</span>
              </>
            )}
          </button>

          {/* Upload and Sample Options */}
          <div className="mt-6 pt-6 border-t border-white/10">
            <div className="flex justify-between items-center mb-3">
              <span className="text-xs uppercase tracking-wider text-white/40 font-mono">
                Carga Directa o Muestras Ópticas
              </span>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="text-xs text-emerald-400 hover:text-emerald-300 flex items-center gap-1.5 font-mono cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                Cargar Archivo Local
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {/* Quick Sample Selector */}
            <div className="grid grid-cols-5 gap-2">
              {SAMPLE_SUBJECTS.map((sample, i) => (
                <button
                  key={i}
                  onClick={() => selectSample(sample)}
                  className={`relative aspect-square rounded-xl overflow-hidden border transition-all cursor-pointer group ${
                    staticImage === sample.url
                      ? 'border-emerald-400 ring-2 ring-emerald-400/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                  title={sample.description}
                >
                  <img
                    src={sample.url}
                    alt={sample.name}
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent flex flex-col justify-end p-1.5">
                    {sample.isMixed && (
                      <span className="text-[8px] font-mono font-bold bg-amber-500/40 text-amber-300 px-1 py-0.2 rounded w-fit mb-0.5 border border-amber-500/50">
                        Cruza
                      </span>
                    )}
                    <span className="text-[9px] text-white font-mono truncate font-medium">{sample.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* IMAGE QUALITY METRICS DIAGNOSTICS CARD */}
        {biometrics?.image_quality && (
          <div className="bg-white/5 border border-white/10 p-5 rounded-2xl">
            <div className="flex items-center justify-between mb-3 border-b border-white/5 pb-2">
              <h4 className="text-xs font-mono text-white/80 uppercase tracking-widest flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                Diagnóstico Óptico del Fotograma
              </h4>
              <div className="flex items-center gap-2">
                {biometrics.image_quality.turboMode && (
                  <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 border border-amber-400/40 px-2 py-0.5 rounded font-bold flex items-center gap-1 shadow-sm">
                    <Zap className="w-2.5 h-2.5 fill-amber-400" />
                    TURBO 512px
                  </span>
                )}
                <span className="text-[10px] font-mono text-cyan-400">
                  {biometrics.image_quality.preprocessed ? 'PRE-PROCESAMIENTO ACTIVO' : 'SIN FILTRO'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-black/40 border border-white/5 p-2.5 rounded-xl">
                <div className="text-[10px] font-mono text-white/40 uppercase mb-1">Nitidez Focal</div>
                <div className="text-xs font-bold text-emerald-400 font-mono">
                  {biometrics.image_quality.sharpnessScore}%
                </div>
                <div className="text-[9px] text-white/60 capitalize mt-0.5">
                  {biometrics.image_quality.sharpness}
                </div>
              </div>

              <div className="bg-black/40 border border-white/5 p-2.5 rounded-xl">
                <div className="text-[10px] font-mono text-white/40 uppercase mb-1">Exposición</div>
                <div className="text-xs font-bold text-white font-mono">
                  {biometrics.image_quality.brightnessScore}/255
                </div>
                <div className="text-[9px] text-white/60 capitalize mt-0.5">
                  {biometrics.image_quality.brightness === 'optimal' ? 'Óptima' : biometrics.image_quality.brightness}
                </div>
              </div>

              <div className="bg-black/40 border border-white/5 p-2.5 rounded-xl">
                <div className="text-[10px] font-mono text-white/40 uppercase mb-1">Resolución</div>
                <div className="text-xs font-bold text-white font-mono truncate">
                  {biometrics.image_quality.resolution}
                </div>
                <div className="text-[9px] mt-0.5">
                  {biometrics.image_quality.turboMode ? (
                    <span className="text-amber-400 font-bold flex items-center justify-center gap-0.5">
                      <Zap className="w-2.5 h-2.5 fill-amber-400" /> Modo Turbo
                    </span>
                  ) : (
                    <span className="text-white/60">Escala AI 1:1</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: Biometrics Dossier Result or Non-animal Guard */}
      <div className="space-y-6">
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
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className={`border p-8 rounded-2xl shadow-xl relative backdrop-blur-sm ${
                      isFilteredByConfidence
                        ? 'bg-cyan-950/30 border-cyan-500/30'
                        : 'bg-amber-500/10 border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-start gap-4 mb-5">
                      <div
                        className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                          isFilteredByConfidence
                            ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400'
                            : 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                        }`}
                      >
                        {isFilteredByConfidence ? <Sliders className="w-6 h-6" /> : <TriangleAlert className="w-6 h-6" />}
                      </div>
                      <div>
                        <h3
                          className={`text-xs font-mono uppercase tracking-widest mb-1 flex items-center gap-1.5 font-bold ${
                            isFilteredByConfidence ? 'text-cyan-400' : 'text-amber-400'
                          }`}
                        >
                          {isFilteredByConfidence
                            ? 'FILTRO DE CONFIANZA ACTIVO • PREVENCIÓN DE FALSOS POSITIVOS'
                            : 'FILTRO BIOMÉTRICO • SUJETO NO ANIMAL'}
                        </h3>
                        <div className="text-xl font-bold text-white tracking-tight">
                          {isFilteredByConfidence
                            ? `Fotograma descartado por umbral (${Math.round((biometrics.min_confidence_applied || minConfidence) * 100)}%)`
                            : 'No se detectó un animal en la toma'}
                        </div>
                      </div>
                    </div>

                    <div
                      className={`border rounded-xl p-4 mb-6 text-sm leading-relaxed font-sans ${
                        isFilteredByConfidence
                          ? 'bg-black/60 border-cyan-500/20 text-cyan-100/90'
                          : 'bg-black/50 border-white/10 text-amber-200/90'
                      }`}
                    >
                      {biometrics.detection_status ||
                        'El sistema de visión por IA descartó el fotograma porque la certeza está por debajo del umbral configurado.'}
                    </div>

                    <div className="space-y-2.5 mb-6">
                      <div className="text-[11px] uppercase tracking-wider font-mono text-white/50">
                        {isFilteredByConfidence ? 'Optimización de captura y re-enfoque:' : 'Pautas para un escaneo exitoso:'}
                      </div>
                      <ul className="text-xs text-white/70 space-y-2 list-disc list-inside font-sans leading-relaxed">
                        {isFilteredByConfidence ? (
                          <>
                            <li>El umbral activo ({Math.round((biometrics.min_confidence_applied || minConfidence) * 100)}%) evitó un falso positivo para mantener la agilidad del registro.</li>
                            <li>Acerca la cámara al rostro de tu mascota para que cubra al menos un 40% del encuadre.</li>
                            <li>Si la toma tiene sombras o el animal está en movimiento, puedes reducir el umbral a 60% (Flexible).</li>
                            <li>Asegúrate de que la trufa y ambos ojos reciban luz frontal sin reflejos severos.</li>
                          </>
                        ) : (
                          <>
                            <li>Apunta directamente al rostro o perfil completo de tu mascota o animal.</li>
                            <li>Verifica que ambos ojos y el hocico estén despejados y enfocados.</li>
                            <li>Evita fotos de personas, manos u objetos inanimados.</li>
                            <li>También puedes presionar cualquiera de las muestras a la izquierda para probar el motor.</li>
                          </>
                        )}
                      </ul>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                      {isFilteredByConfidence && minConfidence > 0.65 && (
                        <button
                          onClick={() => {
                            handleMinConfidenceChange(0.60);
                            setBiometrics(null);
                            setTimeout(() => {
                              analyzeBiometrics();
                            }, 120);
                          }}
                          className="bg-cyan-500 hover:bg-cyan-400 text-black py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-cyan-500/20 font-mono"
                        >
                          <Sliders className="w-4 h-4" />
                          Ajustar a 60% (Flexible) y Reintentar
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setBiometrics(null);
                          setPreprocessedData(null);
                          setTimeout(() => {
                            analyzeBiometrics();
                          }, 100);
                        }}
                        className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors font-mono"
                      >
                        <RefreshCw className="w-4 h-4" />
                        Reintentar Escaneo Inmediato
                      </button>
                    </div>
                  </motion.div>
                );
              })()
            ) : (
              <motion.div
                key="result"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-white/5 border border-white/10 p-6 md:p-8 rounded-2xl shadow-xl relative backdrop-blur-md"
              >
                {/* Header result row */}
                <div className="flex justify-between items-start mb-6 pb-6 border-b border-white/10">
                  <div>
                    <h3 className="text-xs font-mono text-emerald-400 uppercase tracking-widest mb-1 flex items-center gap-1.5 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      ID ÚNICO REGISTRADO • APACHEID
                    </h3>
                    <div className="text-2xl font-bold text-white tracking-tight">
                      {biometrics.breed}
                    </div>
                    {biometrics.engine && (
                      <div className="text-[10px] font-mono text-emerald-400/80 mt-1 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-emerald-400" />
                        {biometrics.engine}
                      </div>
                    )}
                  </div>
                  <div className="bg-emerald-500/10 border border-emerald-500/25 px-3 py-1.5 rounded-lg text-emerald-400 text-xs font-bold font-mono tracking-wider shrink-0">
                    PRECISIÓN {(biometrics.precision_score * 100).toFixed(0)}%
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Ownership Status Card */}
                  {registeredMatch ? (
                    <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                          <Award className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-[10px] font-mono uppercase text-emerald-400 font-bold flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                            TITULARIDAD OFICIAL ACREDITADA
                          </div>
                          <div className="text-sm font-bold text-white">
                            "{registeredMatch.name}" • Dueño: {registeredMatch.ownerName}
                          </div>
                          <div className="text-[10px] font-mono text-emerald-300/80 truncate">
                            Hash: {registeredMatch.customOwnershipHash}
                          </div>
                        </div>
                      </div>
                      {onNavigateTab && (
                        <button
                          onClick={() => onNavigateTab('my-animals')}
                          className="text-xs font-mono text-emerald-400 hover:text-white bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl transition-colors shrink-0 cursor-pointer"
                        >
                          Ver en Mis Animales →
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="bg-gradient-to-r from-emerald-500/15 via-white/[0.03] to-transparent border border-emerald-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                          <ShieldCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>¿Eres el propietario de este animal?</span>
                          </div>
                          <p className="text-[11px] text-white/60">
                            Regístralo con tu nombre propio y tu API Key para emitir un <strong className="text-emerald-400 font-bold">Hash único e inviolable</strong>.
                          </p>
                        </div>
                      </div>
                      <button
                        id="btn-claim-ownership-banner"
                        onClick={() => {
                          if (!isAuthenticated) {
                            openAuthModal();
                          } else {
                            setPetCustomName(selectedSampleName ? selectedSampleName.split(' ')[0] : 'Mi Mascota');
                            setIsRegisterModalOpen(true);
                          }
                        }}
                        className="w-full sm:w-auto bg-emerald-500 hover:bg-emerald-400 text-black px-4 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all hover:scale-[1.02] shadow-md shadow-emerald-500/20 shrink-0"
                      >
                        <Key className="w-4 h-4" />
                        <span>Registrar Propiedad</span>
                      </button>
                    </div>
                  )}

                  {/* Scanned Dog Photo & Crossbreed Reference Card */}
                  <div className="bg-black/60 border border-white/10 rounded-2xl p-4 overflow-hidden relative group shadow-lg">
                    <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Camera className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-[11px] font-mono uppercase tracking-wider text-white/90 font-bold">
                          Fotograma del Perro Escaneado
                        </span>
                      </div>
                      {biometrics.is_mixed_breed ? (
                        <span className="text-[10px] font-mono font-bold bg-amber-500/20 border border-amber-500/40 text-amber-300 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                          <GitMerge className="w-3 h-3 text-amber-400" />
                          Cruza Detectada: {biometrics.breed}
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono font-bold bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          Raza Pura Estándar
                        </span>
                      )}
                    </div>

                    <div className="relative aspect-video rounded-xl overflow-hidden border border-white/10 bg-black/80 shadow-inner group">
                      <img
                        src={currentDisplayImage || staticImage || shepadoodleImg}
                        alt={`Fotograma de ${biometrics.breed}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500"
                      />

                      {/* Cybernetic HUD Target Crosshairs on Scanned Animal */}
                      <div className="absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-emerald-400 pointer-events-none" />
                      <div className="absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-emerald-400 pointer-events-none" />
                      <div className="absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-emerald-400 pointer-events-none" />
                      <div className="absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-emerald-400 pointer-events-none" />

                      <div className="absolute top-2.5 left-2.5 bg-black/85 backdrop-blur-md px-2.5 py-1 rounded-lg border border-emerald-500/30 flex items-center gap-1.5 text-[10px] font-mono text-emerald-400 shadow-md">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        <span>{biometrics.breed}</span>
                      </div>

                      {biometrics.visual_dna_hash && (
                        <div className="absolute bottom-2.5 right-2.5 bg-black/85 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/15 text-[10px] font-mono text-white/80 shadow-md">
                          ID: {biometrics.visual_dna_hash.slice(0, 10)}...
                        </div>
                      )}
                    </div>

                    {/* If mixed breed, show distinctive phenotypic cross traits badge */}
                    {biometrics.is_mixed_breed && (
                      <div className="mt-3 p-3 bg-amber-500/10 border border-amber-500/25 rounded-xl flex items-start gap-2.5">
                        <GitMerge className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs text-amber-200/90 leading-relaxed font-sans">
                          <span className="font-bold text-amber-300">Cruza / Mestizaje Identificado:</span>{' '}
                          {biometrics.lineage_summary || 'Patrón fenotípico mixto detectado en el fotograma analizado.'}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Visual DNA Hash */}
                  {biometrics.visual_dna_hash && (
                    <div>
                      <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-2 font-mono">
                        Huella Criptográfica ADN Visual (Hash SHA-256)
                      </label>
                      <div className="bg-black/50 border border-white/10 px-3 py-2.5 rounded-lg flex items-center justify-between text-xs font-mono text-emerald-400">
                        <span className="truncate mr-2 select-all">{biometrics.visual_dna_hash}</span>
                        <button
                          onClick={() => copyDnaHash(biometrics.visual_dna_hash)}
                          className="text-white/40 hover:text-white transition-colors cursor-pointer shrink-0 flex items-center gap-1 text-[11px]"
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

                  {/* Breed Lineage & Crossbreed Composition Breakdown WITH REAL REFERENCE PHOTOS */}
                  {biometrics.lineage_breakdown && biometrics.lineage_breakdown.length > 0 && (
                    <section className="bg-black/50 border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3 flex-wrap gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                            <GitMerge className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-xs uppercase tracking-wider font-mono font-bold text-white">
                              Composición de Cruza / Razas Parentales
                            </h4>
                            <p className="text-[11px] text-white/50">
                              Fotos de referencia y porcentajes fenotípicos de cada raza en la mezcla
                            </p>
                          </div>
                        </div>

                        {biometrics.is_mixed_breed ? (
                          <span className="text-[10px] font-mono font-bold bg-amber-500/20 border border-amber-500/40 text-amber-300 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                            CRUZA DETECTADA
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            RAZA PURA 100%
                          </span>
                        )}
                      </div>

                      {biometrics.lineage_summary && (
                        <p className="text-xs text-white/80 leading-relaxed font-sans bg-white/[0.03] border border-white/5 p-3 rounded-xl">
                          {biometrics.lineage_summary}
                        </p>
                      )}

                      {/* Parent Breed Reference Photo Cards */}
                      <div className="space-y-3.5 pt-1">
                        {biometrics.lineage_breakdown.map((item, idx) => {
                          const ref = getBreedReference(item.breed);
                          const photo = item.photoUrl || ref.photoUrl;
                          const origin = item.origin || ref.origin;
                          const traits = item.observable_traits || ref.typicalTraits;

                          const barColors = [
                            'from-emerald-400 to-teal-500',
                            'from-cyan-400 to-blue-500',
                            'from-amber-400 to-orange-500',
                            'from-purple-400 to-pink-500'
                          ];
                          const badgeBg = [
                            'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
                            'text-cyan-300 bg-cyan-500/15 border-cyan-500/30',
                            'text-amber-300 bg-amber-500/15 border-amber-500/30',
                            'text-purple-300 bg-purple-500/15 border-purple-500/30'
                          ];
                          const colorIndex = idx % barColors.length;

                          return (
                            <div
                              key={idx}
                              className="bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-emerald-500/30 rounded-2xl p-4 transition-all shadow-sm group"
                            >
                              <div className="flex items-start gap-4">
                                {/* Parent Purebred Reference Photo */}
                                <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-white/15 bg-black/60 shrink-0 shadow-md group-hover:scale-105 transition-transform duration-300">
                                  <img
                                    src={photo}
                                    alt={`Foto de raza pura ${item.breed}`}
                                    className="w-full h-full object-cover"
                                    crossOrigin="anonymous"
                                  />
                                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                                  <span className="absolute bottom-1 left-1 right-1 text-[8px] font-mono text-center bg-black/70 text-white/80 rounded px-1 py-0.2 truncate">
                                    Raza Pura
                                  </span>
                                </div>

                                {/* Breed Details & Big Percentage */}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2 mb-1 flex-wrap">
                                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold">
                                      Componente {idx + 1} de la Cruza
                                    </span>
                                    {origin && (
                                      <span className="text-[10px] font-mono text-white/50 bg-black/40 px-2 py-0.5 rounded-full border border-white/10">
                                        Origen: {origin}
                                      </span>
                                    )}
                                  </div>

                                  <h5 className="text-sm font-bold text-white leading-tight">
                                    {item.breed}
                                  </h5>

                                  {/* Big luminous percentage badge */}
                                  <div className="flex items-baseline gap-2 mt-1 mb-2">
                                    <span className={`text-2xl font-black font-mono px-2 py-0.5 rounded-lg border ${badgeBg[colorIndex]}`}>
                                      {item.percentage}%
                                    </span>
                                    <span className="text-xs text-white/50 font-mono">
                                      de la cruza genética
                                    </span>
                                  </div>

                                  {/* Progress bar */}
                                  <div className="w-full bg-black/60 h-2.5 rounded-full overflow-hidden border border-white/10">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{ width: `${item.percentage}%` }}
                                      transition={{ duration: 0.9, delay: idx * 0.15, ease: 'easeOut' }}
                                      className={`h-full bg-gradient-to-r ${barColors[colorIndex]} rounded-full shadow-[0_0_10px_rgba(16,185,129,0.3)]`}
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Observable traits description */}
                              {traits && (
                                <div className="mt-3 pt-2.5 border-t border-white/5 text-xs text-white/70 leading-relaxed font-sans flex items-start gap-2">
                                  <span className="text-emerald-400 font-bold shrink-0 font-mono text-[11px]">
                                    Rasgos heredados:
                                  </span>
                                  <span>{traits}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Morphometrics Details: Coat Pattern & Rhinarium */}
                  {(biometrics.coat_pattern || biometrics.rhinarium_analysis) && (
                    <section className="bg-black/30 border border-white/5 rounded-xl p-4 space-y-2.5">
                      {biometrics.coat_pattern && (
                        <div>
                          <span className="text-[10px] font-mono text-white/40 uppercase tracking-wider block">
                            Patrón de Pelaje / Manto
                          </span>
                          <span className="text-xs text-white/90 font-medium">{biometrics.coat_pattern}</span>
                        </div>
                      )}
                      {biometrics.rhinarium_analysis && (
                        <div>
                          <span className="text-[10px] font-mono text-white/40 uppercase tracking-wider block">
                            Análisis de Trufa & Morfología Nasal
                          </span>
                          <span className="text-xs text-white/90 font-medium">{biometrics.rhinarium_analysis}</span>
                        </div>
                      )}
                    </section>
                  )}

                  {/* Unique Markings */}
                  <section>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-3 border-b border-white/5 pb-2 font-mono">
                      Marcas Únicas Identificadas ({biometrics.unique_marks.length})
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {biometrics.unique_marks.map((mark, i) => (
                        <span
                          key={i}
                          className="bg-white/5 border border-white/10 px-3 py-1 rounded-full text-xs text-white/80 hover:border-emerald-500/30 transition-colors"
                        >
                          {mark}
                        </span>
                      ))}
                    </div>
                  </section>

                  {/* Facial Geometry */}
                  <section>
                    <label className="text-[10px] text-white/40 uppercase tracking-widest block mb-3 border-b border-white/5 pb-2 font-mono">
                      Geometría Facial & Proporciones
                    </label>
                    <div className="bg-black/30 border border-white/5 rounded-xl p-3 space-y-1">
                      <MetricRow label="Simetría Craneofacial" value={biometrics.facial_geometry.symmetry} />
                      <MetricRow label="Distancia Interocular" value={biometrics.facial_geometry.eye_distance} />
                      <MetricRow label="Perfil de Hocico" value={biometrics.facial_geometry.snout_profile} />
                    </div>
                  </section>
                </div>

                {/* Actions: Export PDF, Claim Ownership & New Scan */}
                <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={downloadCertificate}
                      disabled={downloadingPdf}
                      className="bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 text-emerald-400" />
                      {downloadingPdf ? 'Generando PDF...' : 'Descargar Certificado PDF'}
                    </button>

                    {!registeredMatch && (
                      <button
                        id="btn-claim-ownership-footer"
                        onClick={() => {
                          if (!isAuthenticated) {
                            openAuthModal();
                          } else {
                            setPetCustomName(selectedSampleName ? selectedSampleName.split(' ')[0] : 'Mi Mascota');
                            setIsRegisterModalOpen(true);
                          }
                        }}
                        className="bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/30 px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Reclamar Titularidad</span>
                      </button>
                    )}
                  </div>

                  <button
                    id="btn-new-scan"
                    onClick={() => {
                      setBiometrics(null);
                      setPreprocessedData(null);
                    }}
                    className="text-xs text-white/40 hover:text-white flex items-center gap-2 transition-colors cursor-pointer py-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Nuevo Escaneo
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
              className="bg-white/5 border border-dashed border-white/10 p-12 rounded-2xl flex flex-col items-center justify-center text-center space-y-4 min-h-[400px] shadow-lg backdrop-blur-sm"
            >
              <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center text-white/20 border border-white/5">
                <Search className="w-8 h-8 text-emerald-500/50" />
              </div>
              <div>
                <h3 className="font-bold mb-1 text-white text-base">Esperando Datos ApacheID</h3>
                <p className="text-xs text-white/40 max-w-[260px] leading-relaxed">
                  Coloca al animal frente a la lente o selecciona una de las fotos muestra para iniciar el escaneo biométrico con IA.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Privacy & Protocol Note */}
        <div className="bg-emerald-500/5 border border-emerald-500/15 p-6 rounded-2xl">
          <h3 className="text-xs font-mono text-emerald-400 mb-2 flex items-center gap-2 tracking-widest uppercase">
            <Info className="w-3.5 h-3.5" />
            PROTECCIÓN DE IDENTIDAD BIOMÉTRICA
          </h3>
          <p className="text-[10px] text-white/40 leading-relaxed uppercase tracking-wider font-mono">
            LOS DATOS BIOMÉTRICOS SON PROCESADOS DE MANERA AISLADA Y FIRMADOS CON HASH CRIPTOGRÁFICO SHA-256. NINGÚN DATO SENSIBLE ES TRANSFERIDO FUERA DEL SISTEMA APACHEID.
          </p>
        </div>
      </div>
    </div>

      {/* OWNERSHIP REGISTRATION MODAL */}
      <AnimatePresence>
        {isRegisterModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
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
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-lg bg-[#111] border border-emerald-500/40 rounded-3xl p-6 md:p-8 shadow-2xl z-10 space-y-5 overflow-hidden"
            >
              {newlyRegisteredPet ? (
                /* Success View */
                <div className="text-center space-y-4 py-2">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>

                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                      PROPIEDAD DECLARADA & VERIFICADA
                    </span>
                    <h3 className="text-2xl font-black text-white mt-1">
                      ¡"{newlyRegisteredPet.name}" es Oficialmente de tu Propiedad!
                    </h3>
                    <p className="text-xs text-white/60 mt-1 max-w-sm mx-auto">
                      Se ha emitido tu Hash Único e Inviolable firmado con tu API Key personal en la Red Nexus.
                    </p>
                  </div>

                  <div className="bg-black/60 border border-emerald-500/30 rounded-2xl p-4 text-left space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="text-[10px] font-mono text-emerald-400 uppercase font-bold">
                        Tu Hash Propio de Titularidad
                      </div>
                      <span className="text-[9px] font-mono text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                        {newlyRegisteredPet.certificateNumber || 'OFICIAL'}
                      </span>
                    </div>
                    <div className="font-mono text-xs font-bold text-white bg-emerald-500/10 border border-emerald-500/20 p-2.5 rounded-xl select-all break-all">
                      {newlyRegisteredPet.customOwnershipHash}
                    </div>
                    {newlyRegisteredPet.certificateNumber && (
                      <div className="text-[11px] text-cyan-300 font-mono bg-cyan-500/5 border border-cyan-500/20 px-2.5 py-1 rounded-lg">
                        <strong>N° Certificado:</strong> {newlyRegisteredPet.certificateNumber}
                      </div>
                    )}
                    <div className="text-[10px] text-white/40 font-mono">
                      Firma API: {newlyRegisteredPet.signature || 'HMAC-SHA256'}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    {onNavigateTab && (
                      <button
                        onClick={() => {
                          setIsRegisterModalOpen(false);
                          setNewlyRegisteredPet(null);
                          onNavigateTab('my-animals');
                        }}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-black py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow"
                      >
                        <Award className="w-4 h-4" />
                        <span>Ver en Mis Animales</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setIsRegisterModalOpen(false);
                        setNewlyRegisteredPet(null);
                      }}
                      className="w-full bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      Cerrar
                    </button>
                  </div>
                </div>
              ) : (
                /* Registration Form */
                <form onSubmit={handleRegisterOwnership} className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                        <Key className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                          Registrar Propiedad de Animal
                        </h3>
                        <p className="text-[10px] text-white/50 font-mono">
                          Firma criptográfica con tu API Key personal
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRegisterModalOpen(false)}
                      className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {registerError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs">
                      {registerError}
                    </div>
                  )}

                  {/* Scanned Subject Preview */}
                  <div className="flex items-center gap-3 bg-white/5 border border-white/10 p-3 rounded-2xl">
                    <div className="w-14 h-14 rounded-xl overflow-hidden border border-emerald-500/40 shrink-0">
                      <img
                        src={currentDisplayImage || staticImage || shepadoodleImg}
                        alt="Fotograma"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold block">
                        Fotograma Escaneado
                      </span>
                      <div className="text-xs font-bold text-white truncate">
                        {biometrics?.breed || 'Canino'}
                      </div>
                      <div className="text-[10px] text-white/40 font-mono truncate">
                        ADN: {biometrics?.visual_dna_hash || '0xHASH'}
                      </div>
                    </div>
                  </div>

                  {/* Custom Pet Name Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-white/80 block">
                      Nombre que le darás a tu animal <span className="text-emerald-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={petCustomName}
                      onChange={(e) => setPetCustomName(e.target.value)}
                      placeholder="Ej. Apache, Luna, Kaiser, Toby"
                      className="w-full bg-white/5 border border-white/15 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-white/20 outline-none transition-colors"
                    />
                    <p className="text-[10px] text-white/40">
                      Este nombre será vinculado de forma exclusiva a tu identidad y emitirá tu hash propio.
                    </p>
                  </div>

                  {/* Optional Microchip & Notes */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-white/70 block">
                        N° Microchip (Opcional)
                      </label>
                      <input
                        type="text"
                        value={petMicrochip}
                        onChange={(e) => setPetMicrochip(e.target.value)}
                        placeholder="Ej. SB-CHIP-98200"
                        className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/20 outline-none font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-medium text-white/70 block">
                        Notas / Señas (Opcional)
                      </label>
                      <input
                        type="text"
                        value={petNotes}
                        onChange={(e) => setPetNotes(e.target.value)}
                        placeholder="Ej. Mancha en oreja"
                        className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/20 outline-none"
                      />
                    </div>
                  </div>

                  {/* Security Signature Preview Box */}
                  <div className="bg-black/60 border border-white/10 rounded-2xl p-3.5 space-y-1.5 font-mono text-[10px]">
                    <div className="text-white/50 flex justify-between">
                      <span>Titular Registrante:</span>
                      <span className="text-white font-bold">{user.name || user.email}</span>
                    </div>
                    <div className="text-white/50 flex justify-between">
                      <span>Tu API Key:</span>
                      <span className="text-emerald-400 truncate max-w-[200px]">
                        {user.apiKey ? user.apiKey.slice(0, 10) + '••••••••' : 'No activa'}
                      </span>
                    </div>
                    <div className="text-white/50 flex justify-between">
                      <span>Hash resultante:</span>
                      <span className="text-emerald-300 font-bold">
                        APACHE-OWNER-{petCustomName ? petCustomName.toUpperCase().slice(0, 4) : 'MAS'}-XXXX
                      </span>
                    </div>
                    <div className="text-white/50 flex justify-between pt-1 border-t border-white/5">
                      <span>N° Oficial Certificado:</span>
                      <span className="text-cyan-300 font-bold">
                        {(user.identificationNumber || user.id.replace('usr_', '')).trim()}/{(user.interactions?.biometricsAnalyses || 0) + 1}/{petCustomName ? petCustomName.toUpperCase().replace(/\s+/g, '_') : 'ANIMAL'}
                      </span>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="flex gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsRegisterModalOpen(false)}
                      className="w-1/3 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white py-3 rounded-xl font-bold text-xs uppercase transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmittingOwnership}
                      className="w-2/3 bg-emerald-500 hover:bg-emerald-400 text-black py-3 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-emerald-500/20 disabled:opacity-50"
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

      {/* Security Documentation & Play Store Guide Modal */}
      <AnimatePresence>
        {isSecurityDocOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#11161d] border border-white/10 rounded-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl relative"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-white/10 flex items-center justify-between bg-black/40">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white leading-tight">
                      Documentación de Seguridad & Guía Google Play Store
                    </h3>
                    <p className="text-[10px] text-white/50 font-mono">
                      Holding Second Bit © 2026 • Propiedad Intelectual HUAPI Rodríguez
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsSecurityDocOpen(false)}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 overflow-y-auto space-y-6 text-sm text-white/80 leading-relaxed font-sans">
                {/* Section 1 */}
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider font-mono">
                    <ShieldCheck className="w-4 h-4" />
                    <span>1. Arquitectura Criptográfica y Seguridad</span>
                  </div>
                  <ul className="list-disc list-inside text-xs text-white/70 space-y-1.5">
                    <li><strong className="text-white">Firma HMAC SHA-256 Inmutable:</strong> Cada mascota registrada recibe un hash criptográfico único derivado de su ADN visual y la API Key privada del usuario.</li>
                    <li><strong className="text-white">Zero Secret Leakage:</strong> Las llamadas al motor Gemini 4 se ejecutan 100% en backend aislado con cabeceras de seguridad; la API Key maestra nunca viaja al navegador.</li>
                    <li><strong className="text-white">Conteo Monotónico Real:</strong> Registro de escaneos continuo y persistente que nunca vuelve a cero y audita cada solicitud zootécnica.</li>
                  </ul>
                </div>

                {/* Section 2 */}
                <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs uppercase tracking-wider font-mono">
                    <Globe className="w-4 h-4" />
                    <span>2. Publicación Oficial en Google Play Store</span>
                  </div>
                  <p className="text-xs text-white/70">
                    ApacheID está completamente optimizado como <strong className="text-cyan-200">PWA (Progressive Web App)</strong> y se publica como aplicación nativa Android utilizando la tecnología oficial de Google <strong className="text-cyan-200">Trusted Web Activity (TWA)</strong>:
                  </p>
                  <div className="bg-black/50 p-3 rounded-lg border border-white/10 font-mono text-[11px] text-cyan-300 space-y-1 overflow-x-auto">
                    <div># 1. Empaquetar con Bubblewrap CLI (Herramienta oficial de Google):</div>
                    <div className="text-white/90">npx @bubblewrap/cli init --manifest https://ais-pre-t7uhricfuqvjqdnsi4p2y2-403947007990.us-east1.run.app/manifest.webmanifest</div>
                    <div># 2. Generar el paquete de producción .AAB:</div>
                    <div className="text-white/90">bubblewrap build</div>
                  </div>
                  <p className="text-xs text-white/70">
                    El archivo resultante <code className="bg-black/40 px-1 py-0.5 rounded text-white font-mono">app-release-bundle.aab</code> se sube directamente a tu cuenta en <strong className="text-white">Google Play Console</strong> en la sección <em>Producción</em>.
                  </p>
                </div>

                {/* Section 2.5: Assets listos para Google Play Store */}
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider font-mono">
                      <Sparkles className="w-4 h-4" />
                      <span>Recursos Gráficos Listos para Subir a Play Console</span>
                    </div>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono px-2 py-0.5 rounded font-bold">
                      MEDIDAS EXACTAS
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {/* Feature Graphic 1024x500 */}
                    <div className="bg-black/50 border border-white/10 rounded-xl p-3 flex flex-col justify-between space-y-2">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center justify-between">
                          <span>Gráfico de Funciones</span>
                          <span className="text-[10px] text-cyan-300 font-mono">1024 x 500 px</span>
                        </div>
                        <p className="text-[11px] text-white/60 mt-0.5">
                          Banner oficial panorámico de alta fidelidad con arte biométrico de ApacheID.
                        </p>
                      </div>
                      <a
                        href="/feature-graphic-1024x500.png"
                        download="feature-graphic-1024x500.png"
                        className="w-full py-1.5 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Descargar Gráfico (1024x500)</span>
                      </a>
                    </div>

                    {/* App Icon 512x512 */}
                    <div className="bg-black/50 border border-white/10 rounded-xl p-3 flex flex-col justify-between space-y-2">
                      <div>
                        <div className="text-xs font-bold text-white flex items-center justify-between">
                          <span>Ícono de la App</span>
                          <span className="text-[10px] text-cyan-300 font-mono">512 x 512 px</span>
                        </div>
                        <p className="text-[11px] text-white/60 mt-0.5">
                          Emblema cibernético de alta resolución requerido por Google Play.
                        </p>
                      </div>
                      <a
                        href="/pwa-512x512.png"
                        download="app-icon-512x512.png"
                        className="w-full py-1.5 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span>Descargar Ícono (512x512)</span>
                      </a>
                    </div>
                  </div>
                </div>

                {/* Section 3 */}
                <div className="border border-white/10 rounded-xl p-4 bg-black/40 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-bold text-white">Descargar Documento Oficial de Seguridad</div>
                    <div className="text-[11px] text-white/50">Incluye especificación técnica detallada y guía de despliegue.</div>
                  </div>
                  <a
                    href="/docs/SECURITY_DOCUMENTATION.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition-colors shrink-0"
                  >
                    Ver Markdown
                  </a>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-white/10 bg-black/60 flex items-center justify-between">
                <span className="text-[11px] font-mono text-cyan-300 font-bold">
                  (EL LÍMITE ES SOLO TU MENTE)
                </span>
                <button
                  onClick={() => setIsSecurityDocOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-colors cursor-pointer"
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

// Subcomponent for Metric Rows
function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-white/5 last:border-0">
      <span className="text-xs text-white/40 font-mono">{label}</span>
      <span className="text-xs font-medium text-white/90">{value}</span>
    </div>
  );
}
