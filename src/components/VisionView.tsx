import React, { useRef, useState, useEffect } from 'react';
import {
  Camera,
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
  GitMerge
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import { AnimalBiometricsResult } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { scanAnimalBiometrics } from '../services/biometricService.ts';
import { PreprocessedImageResult } from '../services/imagePreprocessingService.ts';

// Sample animal images for fast testing without camera
const SAMPLE_SUBJECTS = [
  {
    name: 'Perro Mestizo (Cruza)',
    url: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=600&auto=format&fit=crop&q=80',
    type: 'Canino Mestizo'
  },
  {
    name: 'Corgi Pembroke',
    url: 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?w=600&auto=format&fit=crop&q=80',
    type: 'Canino'
  },
  {
    name: 'Golden Retriever',
    url: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=80',
    type: 'Canino'
  },
  {
    name: 'Gato Común Mestizo',
    url: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&auto=format&fit=crop&q=80',
    type: 'Felino'
  },
  {
    name: 'Caballo Árabe',
    url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
    type: 'Equino'
  }
];

export default function VisionView() {
  const { trackInteraction } = useAuth();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [biometrics, setBiometrics] = useState<AnimalBiometricsResult | null>(null);
  const [preprocessedData, setPreprocessedData] = useState<PreprocessedImageResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<string>('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [staticImage, setStaticImage] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // View & Preprocessing Toggles
  const [showMesh, setShowMesh] = useState(true);
  const [showEnhancedView, setShowEnhancedView] = useState(false);
  const [autoEnhance, setAutoEnhance] = useState(true);

  // Initialize camera stream
  const startCamera = async () => {
    setCameraError(null);
    setStaticImage(null);
    setPreprocessedData(null);
    setBiometrics(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.warn('Camera access could not be acquired:', err);
      setCameraError('No se pudo acceder a la cámara. Verifica los permisos o utiliza una foto de prueba.');
    }
  };

  useEffect(() => {
    startCamera();
    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // Handle uploaded file or sample selection
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setStaticImage(result);
        setBiometrics(null);
        setPreprocessedData(null);
        if (stream) {
          stream.getTracks().forEach((t) => t.stop());
          setStream(null);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const selectSample = async (url: string) => {
    try {
      setStaticImage(url);
      setBiometrics(null);
      setPreprocessedData(null);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        setStream(null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Run Biometrics Scanner with Image Pre-processing Service
  const analyzeBiometrics = async () => {
    setAnalyzing(true);
    setCameraError(null);
    setAnalysisStatus('Capturando fotograma óptico...');

    try {
      let captureSource = '';

      if (staticImage) {
        captureSource = staticImage;
      } else if (videoRef.current) {
        const vw = videoRef.current.videoWidth || 640;
        const vh = videoRef.current.videoHeight || 480;
        const canvas = document.createElement('canvas');
        canvas.width = vw;
        canvas.height = vh;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
          captureSource = canvas.toDataURL('image/jpeg', 0.92);
          setStaticImage(captureSource);
          if (stream) {
            stream.getTracks().forEach((t) => t.stop());
            setStream(null);
          }
        }
      }

      if (!captureSource) {
        throw new Error('No se pudo capturar el fotograma del sensor.');
      }

      const { result, preprocessed } = await scanAnimalBiometrics(captureSource, {
        enableEnhancement: autoEnhance,
        onProgress: (_step, detail) => {
          if (detail) setAnalysisStatus(detail);
        }
      });

      setPreprocessedData(preprocessed);
      setBiometrics(result);
      trackInteraction('biometrics_analysis');
    } catch (err: any) {
      console.error('Error in ApacheID analysis:', err);
      setCameraError('Error en el análisis ApacheID: ' + (err.message || 'Error desconocido'));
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

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(15);
      doc.text(biometrics.breed, 28, 61);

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
      className="max-w-6xl mx-auto p-4 md:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start"
    >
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
            Motor de biometría animal por ADN Visual. Pre-procesamiento de contraste adaptativo y morfometría facial asistida por Gemini AI.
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

            {/* Error Overlay with retry */}
            {cameraError && !staticImage && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-red-500 p-6 text-center gap-4 bg-black/90 z-20">
                <TriangleAlert className="w-8 h-8" />
                <p className="text-sm font-medium text-red-300">{cameraError}</p>
                <div className="flex gap-3">
                  <button
                    onClick={startCamera}
                    className="text-xs px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-mono cursor-pointer"
                  >
                    Intentar de nuevo
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs px-4 py-2 rounded-lg bg-emerald-500 text-black font-mono font-bold cursor-pointer"
                  >
                    Cargar Foto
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

            {/* Static Image / Sample Display (With toggle for enhanced view) */}
            {currentDisplayImage && (
              <img
                src={currentDisplayImage}
                alt="Sujeto de prueba"
                crossOrigin="anonymous"
                className="w-full h-full object-cover"
              />
            )}

            {/* Cybernetic HUD Targeting Reticle & Scanning Beam */}
            <div className="absolute inset-0 pointer-events-none p-5">
              <div className="w-full h-full border border-emerald-500/20 rounded-xl relative">
                {/* Corner Brackets */}
                <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-emerald-400" />
                <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-emerald-400" />
                <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-emerald-400" />
                <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-emerald-400" />

                {/* Laser Scanning Bar */}
                {analyzing && (
                  <motion.div
                    initial={{ top: '5%' }}
                    animate={{ top: '92%' }}
                    transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut', repeatType: 'reverse' }}
                    className="absolute left-0 right-0 h-1 bg-emerald-400 shadow-[0_0_24px_rgba(16,185,129,1)] z-10 flex items-center justify-center"
                  >
                    <div className="text-[9px] font-mono uppercase tracking-widest text-emerald-300 bg-black/80 px-2 py-0.5 rounded border border-emerald-500/40 -translate-y-4">
                      {analysisStatus || 'Escaner Morfométrico Activo'}
                    </div>
                  </motion.div>
                )}

                {/* BIOMETRIC LANDMARKS OVERLAY (Generated by AI / Morphometry) */}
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

            {/* Top-right Viewfinder Badge */}
            <div className="absolute top-3 right-3 flex items-center gap-2 z-20">
              {showEnhancedView && (
                <span className="text-[10px] font-mono bg-emerald-500 text-black font-bold px-2 py-0.5 rounded shadow">
                  FILTRO BIOMÉTRICO ACTIVO
                </span>
              )}
              {staticImage && (
                <button
                  onClick={startCamera}
                  className="bg-black/70 hover:bg-black text-white text-[11px] px-3 py-1.5 rounded-lg border border-white/20 backdrop-blur-sm cursor-pointer flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  Cámara
                </button>
              )}
            </div>
          </div>

          {/* VIEW CONTROLS & ENHANCEMENT BAR */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4 bg-white/5 border border-white/10 p-3 rounded-xl text-xs">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-white/80 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoEnhance}
                  onChange={(e) => setAutoEnhance(e.target.checked)}
                  className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20 bg-black/40 cursor-pointer"
                />
                <span className="font-mono text-[11px]">Realce de Contraste Automático</span>
              </label>

              {biometrics?.landmarks && (
                <label className="flex items-center gap-2 text-white/80 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showMesh}
                    onChange={(e) => setShowMesh(e.target.checked)}
                    className="rounded border-white/20 text-emerald-500 focus:ring-emerald-500/20 bg-black/40 cursor-pointer"
                  />
                  <span className="font-mono text-[11px] text-emerald-400 font-bold">Malla Biométrica HUD</span>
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

          {/* Action Button: Scan */}
          <button
            id="btn-scan-adn"
            onClick={analyzeBiometrics}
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
                <span>INICIAR ESCANEO BIOMÉTRICO (AI)</span>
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
                  onClick={() => selectSample(sample.url)}
                  className={`relative aspect-square rounded-xl overflow-hidden border transition-all cursor-pointer group ${
                    staticImage === sample.url
                      ? 'border-emerald-400 ring-2 ring-emerald-400/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <img
                    src={sample.url}
                    alt={sample.name}
                    crossOrigin="anonymous"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-1.5">
                    <span className="text-[9px] text-white font-mono truncate">{sample.name}</span>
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
              <span className="text-[10px] font-mono text-cyan-400">
                {biometrics.image_quality.preprocessed ? 'PRE-PROCESAMIENTO ACTIVO' : 'SIN FILTRO'}
              </span>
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
                <div className="text-[9px] text-white/60 mt-0.5">Escala AI 1:1</div>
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
              <motion.div
                key="non-animal-result"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                className="bg-amber-500/10 border border-amber-500/30 p-8 rounded-2xl shadow-xl relative backdrop-blur-sm"
              >
                <div className="flex items-start gap-4 mb-5">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
                    <TriangleAlert className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-xs font-mono text-amber-400 uppercase tracking-widest mb-1 flex items-center gap-1.5">
                      FILTRO BIOMÉTRICO • SUJETO NO ANIMAL
                    </h3>
                    <div className="text-xl font-bold text-white tracking-tight">
                      No se detectó un animal en la toma
                    </div>
                  </div>
                </div>

                <div className="bg-black/50 border border-white/10 rounded-xl p-4 mb-6 text-sm text-amber-200/90 leading-relaxed font-sans">
                  {biometrics.detection_status ||
                    'El sistema de visión por IA no identificó rasgos morfológicos de un animal doméstico o silvestre en esta imagen.'}
                </div>

                <div className="space-y-2.5 mb-6">
                  <div className="text-[11px] uppercase tracking-wider font-mono text-white/50">
                    Pautas para un escaneo exitoso:
                  </div>
                  <ul className="text-xs text-white/70 space-y-2 list-disc list-inside font-sans leading-relaxed">
                    <li>Apunta directamente al rostro o perfil completo de tu mascota o animal.</li>
                    <li>Verifica que ambos ojos y el hocico estén despejados y enfocados.</li>
                    <li>Evita fotos de personas, manos u objetos de oficina.</li>
                    <li>También puedes presionar cualquiera de las muestras a la izquierda para probar el motor.</li>
                  </ul>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setBiometrics(null);
                      setPreprocessedData(null);
                    }}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-black py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Intentar Nuevo Escaneo
                  </button>
                </div>
              </motion.div>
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

                  {/* Breed Lineage & Crossbreed Composition Breakdown */}
                  {biometrics.lineage_breakdown && biometrics.lineage_breakdown.length > 0 && (
                    <section className="bg-black/40 border border-white/10 rounded-xl p-4 space-y-3">
                      <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
                        <div className="flex items-center gap-2">
                          <GitMerge className="w-4 h-4 text-emerald-400" />
                          <label className="text-[11px] text-white/90 uppercase tracking-wider font-mono font-bold">
                            Composición de Cruza y Linaje
                          </label>
                        </div>
                        {biometrics.is_mixed_breed ? (
                          <span className="text-[10px] font-mono font-bold bg-amber-500/15 border border-amber-500/30 text-amber-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            MESTIZO / CRUZA
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            RAZA PURA DEFINIDA
                          </span>
                        )}
                      </div>

                      {biometrics.lineage_summary && (
                        <p className="text-xs text-white/70 leading-relaxed font-sans bg-white/5 border border-white/5 p-2.5 rounded-lg">
                          {biometrics.lineage_summary}
                        </p>
                      )}

                      <div className="space-y-3 pt-1">
                        {biometrics.lineage_breakdown.map((item, idx) => {
                          const barColors = [
                            'from-emerald-400 to-teal-500',
                            'from-cyan-400 to-blue-500',
                            'from-amber-400 to-orange-500',
                            'from-purple-400 to-pink-500'
                          ];
                          const badgeBg = [
                            'text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
                            'text-cyan-300 bg-cyan-500/10 border-cyan-500/20',
                            'text-amber-300 bg-amber-500/10 border-amber-500/20',
                            'text-purple-300 bg-purple-500/10 border-purple-500/20'
                          ];
                          const colorIndex = idx % barColors.length;

                          return (
                            <div key={idx} className="space-y-1.5">
                              <div className="flex justify-between items-center text-xs">
                                <span className="text-white font-medium flex items-center gap-1.5">
                                  <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                                  {item.breed}
                                </span>
                                <span className={`font-mono font-bold text-xs px-2 py-0.5 rounded border ${badgeBg[colorIndex]}`}>
                                  {item.percentage}%
                                </span>
                              </div>

                              <div className="w-full bg-black/60 h-2 rounded-full overflow-hidden border border-white/5">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${item.percentage}%` }}
                                  transition={{ duration: 0.8, delay: idx * 0.15, ease: 'easeOut' }}
                                  className={`h-full bg-gradient-to-r ${barColors[colorIndex]} rounded-full shadow-[0_0_8px_rgba(16,185,129,0.3)]`}
                                />
                              </div>

                              {item.observable_traits && (
                                <div className="text-[10px] text-white/50 pl-3 border-l border-white/10 font-sans">
                                  {item.observable_traits}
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

                {/* Actions: Export PDF & New Scan */}
                <div className="mt-8 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <button
                    onClick={downloadCertificate}
                    disabled={downloadingPdf}
                    className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-emerald-400" />
                    {downloadingPdf ? 'Generando PDF...' : 'Descargar Certificado PDF'}
                  </button>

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
