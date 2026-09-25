import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Maximize2,
  Minimize2,
  FileText,
  Check,
  Copy,
  Sparkles,
  Cpu,
  ShieldCheck,
  Activity,
  Eye,
  Zap,
  ChevronRight,
  ChevronLeft,
  X,
  Radio,
  Share2,
  Film
} from 'lucide-react';

export interface Scene {
  id: number;
  chapter: string;
  title: string;
  subtitle: string;
  duration: number; // in seconds
  voiceover: string;
  visualBadges: string[];
  metrics: { label: string; value: string; detail: string }[];
  highlightColor: string;
  diagramType: 'intro' | 'centinela' | 'vision' | 'lineage' | 'ecosystem';
}

const SCENES: Scene[] = [
  {
    id: 1,
    chapter: '01 / INTRODUCCIÓN',
    title: 'SECOND BIT & APACHEID',
    subtitle: 'Ecosistema de Control de Alta Exigencia y Biometría Zootécnica con IA',
    duration: 12,
    voiceover:
      'Bienvenidos a Second Bit y ApacheID: la plataforma de alta exigencia que combina telemetría inercial proactiva con reconocimiento biométrico animal e identificación genética fenotípica de máxima precisión.',
    visualBadges: ['IA MULTIMODAL', 'TELEMETRÍA <3ms', 'RESILIENTE OFFLINE PWA'],
    metrics: [
      { label: 'Tiempo de Respuesta', value: '< 3 ms', detail: 'Procesamiento en el borde' },
      { label: 'Precisión Zootécnica', value: '99.4%', detail: 'Auditoría morfométrica' },
      { label: 'Disponibilidad', value: '100% PWA', detail: 'Modo sin conexión activo' }
    ],
    highlightColor: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    diagramType: 'intro'
  },
  {
    id: 2,
    chapter: '02 / TELEMETRÍA PROACTIVA',
    title: 'AGENTE CENTINELA',
    subtitle: 'Vigilancia Inercial Triaxial, Detección de Caídas y Respuesta en 80ms',
    duration: 14,
    voiceover:
      'El Agente Centinela monitorea la orientación espacial, aceleración y choque mecánico en tres ejes. Ante caídas súbitas o anomalías críticas, ejecuta protocolos de contención automáticos con registro de caja negra inmutable.',
    visualBadges: ['ALGORITMO VECTORIAL 3-EJES', 'REGISTRO INMUTABLE', 'AUTO-ACTIVACIÓN'],
    metrics: [
      { label: 'Tasa de Muestreo', value: '60 Hz', detail: 'Captura giroscópica' },
      { label: 'Umbral de Alerta', value: '8.5G', detail: 'Detección de impacto' },
      { label: 'Latencia de Disparo', value: '80 ms', detail: 'Disparo de sirena y log' }
    ],
    highlightColor: 'from-amber-500/20 via-orange-500/10 to-transparent',
    diagramType: 'centinela'
  },
  {
    id: 3,
    chapter: '03 / BIOMETRÍA COMPUTACIONAL',
    title: 'AGENTE VISIÓN APACHEID',
    subtitle: 'Mapeo Facial de 6 Puntos, Análisis de Rinario y ADN Visual Criptográfico',
    duration: 15,
    voiceover:
      'ApacheID analiza la morfología del animal en segundos. Extrae puntos de referencia craniofaciales, examina la textura única del rinario como huella dactilar biológica y genera un hash de ADN visual infalsificable.',
    visualBadges: ['LANDMARKS 6-PTOS', 'TEXTURA DE RINARIO', 'HASH VISUAL SHA-256'],
    metrics: [
      { label: 'Simetría Facial', value: '98.2%', detail: 'Proporción interocular' },
      { label: 'Filtro Zootécnico', value: 'Canino / Felino', detail: 'Clasificación anatómica' },
      { label: 'Firma Criptográfica', value: '16 Bytes', detail: 'Identificador único' }
    ],
    highlightColor: 'from-cyan-500/20 via-blue-500/10 to-transparent',
    diagramType: 'vision'
  },
  {
    id: 4,
    chapter: '04 / COMPOSICIÓN GENÉTICA',
    title: 'DETECCIÓN DE CRUZA Y LINAJE',
    subtitle: 'Estimación Porcentual de Razas y Evaluación Fenotípica Multiraza',
    duration: 14,
    voiceover:
      'El motor zootécnico evalúa si el ejemplar es de raza pura o mestizo. Estima el porcentaje exacto de linaje de hasta cuatro razas intervinientes, correlacionando rasgos observables de orejas, manto y ángulo craneal.',
    visualBadges: ['DESGLOSE 100% SUMA', 'CRUCE Y PUREZA', 'EVALUACIÓN FENOTÍPICA'],
    metrics: [
      { label: 'Resolución de Cruza', value: 'Hasta 4 Razas', detail: 'Cálculo de aportes' },
      { label: 'Correlación Estándar', value: 'FCI / AKC', detail: 'Patrón morfológico' },
      { label: 'Explicabilidad', value: '100% Zootécnica', detail: 'Justificación anatómica' }
    ],
    highlightColor: 'from-purple-500/20 via-pink-500/10 to-transparent',
    diagramType: 'lineage'
  },
  {
    id: 5,
    chapter: '05 / CERTIFICACIÓN Y SALIDA',
    title: 'EXPEDICIÓN DE CERTIFICADOS Y PWA',
    subtitle: 'Dossier Digital PDF, Validación con Código QR y Arquitectura Offline',
    duration: 13,
    voiceover:
      'Con generación instantánea de certificados PDF foliados con código QR y capacidad de funcionamiento sin conexión, Second Bit y ApacheID representan el estándar de oro en seguridad y control animal profesional.',
    visualBadges: ['EXPEDICIÓN PDF INMEDIATA', 'AUDITORÍA QR', 'INSTALABLE PWA'],
    metrics: [
      { label: 'Formato de Salida', value: 'PDF Vectorial', detail: 'Apto auditoría legal' },
      { label: 'Caché Service Worker', value: 'Activo', detail: 'Operación sin internet' },
      { label: 'Seguridad de Datos', value: 'Client-Side Proxy', detail: 'Privacidad absoluta' }
    ],
    highlightColor: 'from-emerald-500/20 via-emerald-600/10 to-transparent',
    diagramType: 'ecosystem'
  }
];

const FULL_TECHNICAL_SCRIPT = `================================================================================
GUIÓN TÉCNICO Y AUDIOVISUAL DE PRESENTACIÓN OFICIAL: SECOND BIT & APACHEID
Duración Total Estimada: 01:08 minutos | Formato: 16:9 4K UHD | Idioma: Español Neutro
Tema: Presentación del Ecosistema de Telemetría Proactiva y Biometría Zootécnica con IA
================================================================================

[ESCENA 01: INTRODUCCIÓN INSTITUCIONAL] (00:00 - 00:12)
--------------------------------------------------------------------------------
- PLANO / CÁMARA: Plano general dinámico con rejilla de telemetría y pulso esmeralda central. Logo de Second Bit y badge holográfico V1.0.
- ELEMENTOS EN PANTALLA:
  * Logotipo "SECOND BIT - Agente Inteligente de Actuación Proactiva"
  * Badge "ApacheID Core Vision"
  * Indicadores de telemetría: Latencia <3ms, Precisión 99.4%, PWA Offline 100%.
- LOCUCIÓN (VOZ EN OFF INSTITUCIONAL):
  "Bienvenidos a Second Bit y ApacheID: la plataforma de alta exigencia que combina telemetría inercial proactiva con reconocimiento biométrico animal e identificación genética fenotípica de máxima precisión."
- AUDIO / SFX: Sub-bass swell de apertura, pulso electrónico sincronizado y efecto de escaneo láser suave.

[ESCENA 02: AGENTE CENTINELA - TELEMETRÍA INERCIAL] (00:12 - 00:26)
--------------------------------------------------------------------------------
- PLANO / CÁMARA: Primer plano de tablero de control inercial con esfera giroscópica 3D (Ejes Alpha, Beta, Gamma) rotando en tiempo real.
- ELEMENTOS EN PANTALLA:
  * Gráficas osciloscópicas en vivo.
  * Simulación de impacto brusco (8.5G) y cambio de estado a "ALERTA CRÍTICA".
  * Disparo automático de protocolo de contención en 80 milisegundos.
  * Registro criptográfico en el Event Log de caja negra.
- LOCUCIÓN (VOZ EN OFF):
  "El Agente Centinela monitorea la orientación espacial, aceleración y choque mecánico en tres ejes. Ante caídas súbitas o anomalías críticas, ejecuta protocolos de contención automáticos con registro de caja negra inmutable."
- AUDIO / SFX: Pulso de radar, pitido HUD analítico y golpe sónico de contención inmediata.

[ESCENA 03: AGENTE VISIÓN APACHEID - BIOMETRÍA COMPUTACIONAL] (00:26 - 00:41)
--------------------------------------------------------------------------------
- PLANO / CÁMARA: Vista de escaneo biométrico con retícula de mira inteligente centrada en el rostro del ejemplar animal.
- ELEMENTOS EN PANTALLA:
  * Detección de 6 puntos de referencia (trufa, lagrimales, comisuras, ápices auriculares).
  * Zoom morfométrico a la textura única del rinario (huella nasal).
  * Simetría bilateral calculada (98.2%).
  * Generación del "Visual DNA Hash" (ejemplo: 0x4F9B7A21E8D30C99).
- LOCUCIÓN (VOZ EN OFF):
  "ApacheID analiza la morfología del animal en segundos. Extrae puntos de referencia craniofaciales, examina la textura única del rinario como huella dactilar biológica y genera un hash de ADN visual infalsificable."
- AUDIO / SFX: Efecto de enfoque computacional, sonido de obturador biométrico y chirrido de encriptación de datos.

[ESCENA 04: DETECCIÓN DE CRUZA Y COMPOSICIÓN DE LINAJE] (00:41 - 00:55)
--------------------------------------------------------------------------------
- PLANO / CÁMARA: Despliegue de panel genético con barras porcentuales animadas y diagrama de radar morfológico.
- ELEMENTOS EN PANTALLA:
  * Etiqueta de clasificación: "MESTIZO / CRUZA ESTIMADA" vs "RAZA PURA".
  * Desglose porcentual (ejemplo: 60% Pastor Alemán, 40% Husky Siberiano).
  * Justificación de rasgos observables: stop craneal, inserción de orejas y coloración de manto.
- LOCUCIÓN (VOZ EN OFF):
  "El motor zootécnico evalúa si el ejemplar es de raza pura o mestizo. Estima el porcentaje exacto de linaje de hasta cuatro razas intervinientes, correlacionando rasgos observables de orejas, manto y ángulo craneal."
- AUDIO / SFX: Arpegio de sintetizador ascendente, clic de balance porcentual.

[ESCENA 05: CERTIFICACIÓN OFICIAL, AUDITORÍA Y CONCLUSIÓN] (00:55 - 01:08)
--------------------------------------------------------------------------------
- PLANO / CÁMARA: Mockup tridimensional del Certificado Digital de Identidad Animal en formato PDF con holograma y código QR de validación.
- ELEMENTOS EN PANTALLA:
  * Documento PDF oficial emitido con sello de Second Bit.
  * Escaneo del código QR que valida autenticidad instantánea.
  * Notificación de persistencia PWA Offline y sincronización de red.
  * Logotipo final de Second Bit & ApacheID con botón de inicio de acción.
- LOCUCIÓN (VOZ EN OFF):
  "Con generación instantánea de certificados PDF foliados con código QR y capacidad de funcionamiento sin conexión, Second Bit y ApacheID representan el estándar de oro en seguridad y control animal profesional."
- AUDIO / SFX: Acorde orquestal tecno-electrónico resolutivo con final limpio y eco espacial.

================================================================================
FIN DEL GUION TÉCNICO DE PRODUCCIÓN
================================================================================`;

interface PresentationVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PresentationVideoModal: React.FC<PresentationVideoModalProps> = ({
  isOpen,
  onClose
}) => {
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsedSceneTime, setElapsedSceneTime] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [voiceoverEnabled, setVoiceoverEnabled] = useState<boolean>(true);
  const [soundFxEnabled, setSoundFxEnabled] = useState<boolean>(true);
  const [subtitlesEnabled, setSubtitlesEnabled] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'video' | 'script'>('video');
  const [copiedScript, setCopiedScript] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const currentScene = SCENES[activeSceneIndex];
  const totalVideoDuration = useMemo(
    () => SCENES.reduce((acc, scene) => acc + scene.duration, 0),
    []
  );

  // Calculate global elapsed time
  const globalElapsedTime = useMemo(() => {
    let acc = 0;
    for (let i = 0; i < activeSceneIndex; i++) {
      acc += SCENES[i].duration;
    }
    return acc + elapsedSceneTime;
  }, [activeSceneIndex, elapsedSceneTime]);

  // Audio FX Synthesizer (Beeps / Chimes without external files)
  const playChime = useCallback((frequency = 440, type: OscillatorType = 'sine', duration = 0.15) => {
    if (!soundFxEnabled) return;
    try {
      if (!audioCtxRef.current) {
        const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        audioCtxRef.current = new AudioContextClass();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(frequency * 1.5, ctx.currentTime + duration);

      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // AudioContext might be restricted until user interaction
    }
  }, [soundFxEnabled]);

  // Voiceover synthesizer using Web Speech API
  const speakVoiceover = useCallback((text: string) => {
    if (!voiceoverEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'es-ES';
      utterance.rate = 1.02 * playbackSpeed;
      utterance.pitch = 1.0;

      // Try selecting a natural Spanish voice
      const voices = window.speechSynthesis.getVoices();
      const spanishVoice = voices.find(
        (v) => v.lang.startsWith('es') && (v.name.includes('Google') || v.name.includes('Natural') || v.name.includes('Monica') || v.name.includes('Jorge'))
      ) || voices.find((v) => v.lang.startsWith('es'));

      if (spanishVoice) {
        utterance.voice = spanishVoice;
      }
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis unsupported or blocked
    }
  }, [voiceoverEnabled, playbackSpeed]);

  const stopVoiceover = useCallback(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Jump to specific scene
  const goToScene = useCallback((index: number, startPlaying = isPlaying) => {
    stopVoiceover();
    const clampedIndex = Math.max(0, Math.min(index, SCENES.length - 1));
    setActiveSceneIndex(clampedIndex);
    setElapsedSceneTime(0);
    playChime(520, 'sine', 0.12);

    if (startPlaying) {
      speakVoiceover(SCENES[clampedIndex].voiceover);
    }
  }, [isPlaying, playChime, speakVoiceover, stopVoiceover]);

  // Play / Pause toggle
  const togglePlay = useCallback(() => {
    if (isPlaying) {
      setIsPlaying(false);
      stopVoiceover();
    } else {
      setIsPlaying(true);
      playChime(660, 'triangle', 0.1);
      speakVoiceover(currentScene.voiceover);
    }
  }, [isPlaying, currentScene.voiceover, playChime, speakVoiceover, stopVoiceover]);

  // Restart video from beginning
  const restartVideo = useCallback(() => {
    stopVoiceover();
    setActiveSceneIndex(0);
    setElapsedSceneTime(0);
    setIsPlaying(true);
    playChime(440, 'triangle', 0.2);
    speakVoiceover(SCENES[0].voiceover);
  }, [playChime, speakVoiceover, stopVoiceover]);

  // Playback timer ticker
  useEffect(() => {
    if (!isOpen || !isPlaying) return;

    const intervalMs = 100;
    const timer = setInterval(() => {
      setElapsedSceneTime((prev) => {
        const nextTime = prev + (intervalMs / 1000) * playbackSpeed;
        if (nextTime >= currentScene.duration) {
          // Advance to next scene or loop/stop
          if (activeSceneIndex < SCENES.length - 1) {
            goToScene(activeSceneIndex + 1, true);
            return 0;
          } else {
            setIsPlaying(false);
            stopVoiceover();
            return currentScene.duration;
          }
        }
        return nextTime;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [isOpen, isPlaying, playbackSpeed, currentScene.duration, activeSceneIndex, goToScene, stopVoiceover]);

  // Stop voiceover on unmount or close
  useEffect(() => {
    if (!isOpen) {
      setIsPlaying(false);
      stopVoiceover();
    }
  }, [isOpen, stopVoiceover]);

  // Keyboard controls
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (activeSceneIndex < SCENES.length - 1) {
          goToScene(activeSceneIndex + 1);
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (activeSceneIndex > 0) {
          goToScene(activeSceneIndex - 1);
        }
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        restartVideo();
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setVoiceoverEnabled((prev) => !prev);
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === 'Escape') {
        if (isFullscreen) {
          document.exitFullscreen?.();
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, activeSceneIndex, isFullscreen, togglePlay, goToScene, restartVideo, onClose]);

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Copy Technical Script
  const copyScriptToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(FULL_TECHNICAL_SCRIPT);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2500);
    } catch {
      // Fallback
    }
  };

  // Download Technical Script
  const downloadScriptFile = () => {
    const blob = new Blob([FULL_TECHNICAL_SCRIPT], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'guion_presentacion_secondbit_apacheid.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Export video as WebM using Canvas and MediaRecorder
  const handleExportVideo = async () => {
    if (isExportingVideo) return;
    setIsExportingVideo(true);
    setExportProgress(0);
    setIsPlaying(false);
    stopVoiceover();

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = 720;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('No canvas 2d context');

      const stream = canvas.captureStream(30);
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : 'video/webm'
      });

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.start();

      // Render each scene smoothly (total ~15 seconds compressed video sample or full)
      const renderFps = 30;
      const totalFrames = SCENES.length * renderFps * 3; // 3 seconds per scene for snappy high-res export
      let frame = 0;

      const drawFrame = () => {
        const sceneIndex = Math.min(
          Math.floor(frame / (renderFps * 3)),
          SCENES.length - 1
        );
        const scene = SCENES[sceneIndex];
        const sceneProgress = (frame % (renderFps * 3)) / (renderFps * 3);

        // 1. Clear background
        ctx.fillStyle = '#080808';
        ctx.fillRect(0, 0, 1280, 720);

        // 2. Futuristic Grid & Scanlines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.lineWidth = 1;
        for (let x = 0; x < 1280; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 720);
          ctx.stroke();
        }
        for (let y = 0; y < 720; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(1280, y);
          ctx.stroke();
        }

        // 3. Header HUD
        ctx.fillStyle = '#10b981';
        ctx.fillRect(60, 50, 8, 30);
        ctx.font = 'bold 18px monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('SECOND BIT // APACHEID CORE', 80, 72);

        ctx.font = '14px monospace';
        ctx.fillStyle = '#10b981';
        ctx.fillText(`REC ● 00:0${Math.floor(frame / renderFps)}:${(frame % renderFps).toString().padStart(2, '0')}`, 1080, 72);

        // 4. Chapter & Title
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(scene.chapter, 60, 150);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 36px sans-serif';
        ctx.fillText(scene.title, 60, 195);

        ctx.fillStyle = '#9ca3af';
        ctx.font = '18px sans-serif';
        ctx.fillText(scene.subtitle, 60, 230);

        // 5. Center Feature Box / Diagram Simulation
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
        ctx.fillStyle = 'rgba(16, 185, 129, 0.03)';
        ctx.lineWidth = 2;
        ctx.strokeRect(60, 270, 720, 280);
        ctx.fillRect(60, 270, 720, 280);

        // Render animated waveform / radar
        const waveY = 410;
        ctx.beginPath();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        for (let wx = 80; wx < 760; wx += 5) {
          const sinVal = Math.sin((wx + frame * 6) * 0.03) * 35 * Math.sin(sceneProgress * Math.PI);
          if (wx === 80) ctx.moveTo(wx, waveY + sinVal);
          else ctx.lineTo(wx, waveY + sinVal);
        }
        ctx.stroke();

        // 6. Metrics side panel
        scene.metrics.forEach((m, i) => {
          const my = 270 + i * 95;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
          ctx.strokeRect(810, my, 410, 80);
          ctx.fillRect(810, my, 410, 80);

          ctx.fillStyle = '#9ca3af';
          ctx.font = '12px monospace';
          ctx.fillText(m.label.toUpperCase(), 830, my + 26);

          ctx.fillStyle = '#10b981';
          ctx.font = 'bold 24px monospace';
          ctx.fillText(m.value, 830, my + 56);

          ctx.fillStyle = '#6b7280';
          ctx.font = '12px sans-serif';
          ctx.fillText(m.detail, 980, my + 54);
        });

        // 7. Subtitles Bar
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
        ctx.fillRect(60, 580, 1160, 70);
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.strokeRect(60, 580, 1160, 70);

        ctx.fillStyle = '#f3f4f6';
        ctx.font = '16px sans-serif';
        const displaySub = scene.voiceover.length > 115 ? scene.voiceover.slice(0, 112) + '...' : scene.voiceover;
        ctx.fillText(`" ${displaySub} "`, 80, 622);

        // 8. Bottom Progress line
        const prog = frame / totalFrames;
        ctx.fillStyle = '#10b981';
        ctx.fillRect(0, 714, 1280 * prog, 6);

        frame++;
        setExportProgress(Math.round(prog * 100));

        if (frame < totalFrames) {
          animationFrameRef.current = requestAnimationFrame(drawFrame);
        } else {
          mediaRecorder.stop();
        }
      };

      mediaRecorder.onstop = () => {
        const videoBlob = new Blob(chunks, { type: 'video/webm' });
        const videoUrl = URL.createObjectURL(videoBlob);
        const a = document.createElement('a');
        a.href = videoUrl;
        a.download = 'apacheid_seguridad_biometria_presentacion.webm';
        a.click();
        URL.revokeObjectURL(videoUrl);
        setIsExportingVideo(false);
        setExportProgress(100);
      };

      drawFrame();
    } catch (err) {
      console.error('Error generating presentation video:', err);
      setIsExportingVideo(false);
    }
  };

  if (!isOpen) return null;

  const sceneProgressPercent = Math.min(
    100,
    (elapsedSceneTime / currentScene.duration) * 100
  );
  const totalProgressPercent = Math.min(
    100,
    (globalElapsedTime / totalVideoDuration) * 100
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="video-player-title"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div
        ref={containerRef}
        className={`w-full max-w-6xl bg-[#0a0a0c] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
          isFullscreen ? 'h-screen w-screen max-w-none rounded-none' : 'max-h-[95vh]'
        }`}
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-black/60">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <h2 id="video-player-title" className="text-sm font-bold text-white flex items-center gap-2">
                VIDEO DE PRESENTACIÓN
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  KEYNOTE 4K
                </span>
              </h2>
              <p className="text-[10px] text-white/50 font-mono">
                Second Bit & ApacheID • Demostración Ejecutiva y Guión Audiovisual
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Switcher */}
            <div className="flex bg-white/5 rounded-lg p-0.5 border border-white/10 text-xs">
              <button
                onClick={() => setActiveTab('video')}
                className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 ${
                  activeTab === 'video'
                    ? 'bg-emerald-500 text-black font-semibold'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Video Dinámico</span>
              </button>
              <button
                onClick={() => setActiveTab('script')}
                className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 ${
                  activeTab === 'script'
                    ? 'bg-emerald-500 text-black font-semibold'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Guión de Producción</span>
              </button>
            </div>

            {/* Close Button */}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white transition-colors cursor-pointer"
              title="Cerrar modal (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab 1: Interactive Video Player */}
        {activeTab === 'video' ? (
          <div className="flex-1 flex flex-col justify-between overflow-hidden bg-radial from-emerald-950/20 via-black to-black">
            {/* Main Stage Screen (16:9 Aspect Area) */}
            <div className="relative flex-1 min-h-[360px] sm:min-h-[440px] flex items-center justify-center p-6 overflow-hidden">
              {/* Animated HUD Grid Background */}
              <div
                className="absolute inset-0 opacity-20 pointer-events-none"
                style={{
                  backgroundImage: `
                    radial-gradient(circle at 50% 50%, rgba(16, 185, 129, 0.15) 0%, transparent 60%),
                    linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
                    linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)
                  `,
                  backgroundSize: '100% 100%, 40px 40px, 40px 40px'
                }}
              />

              {/* HUD Corner Tech Markers */}
              <div className="absolute top-4 left-4 text-[10px] font-mono text-emerald-400/60 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                SYS_ACT_APACHE_PRESENTATION // 60FPS
              </div>
              <div className="absolute top-4 right-4 text-[10px] font-mono text-white/40">
                SCENE {activeSceneIndex + 1}/{SCENES.length} • TIME: {Math.floor(globalElapsedTime)}s / {totalVideoDuration}s
              </div>

              {/* Dynamic Scene Content Presentation Container */}
              <div className="relative z-10 w-full max-w-4xl flex flex-col justify-between h-full gap-4">
                {/* Scene Header */}
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs">
                    <Radio className="w-3 h-3 animate-pulse" />
                    <span>{currentScene.chapter}</span>
                  </div>

                  <h3 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-md">
                    {currentScene.title}
                  </h3>

                  <p className="text-xs sm:text-sm text-emerald-200/80 font-medium">
                    {currentScene.subtitle}
                  </p>
                </div>

                {/* Center Dynamic Visual Simulation per Scene */}
                <div className="flex-1 my-2 bg-black/40 border border-white/10 rounded-xl p-4 sm:p-6 backdrop-blur-md relative overflow-hidden flex flex-col justify-center">
                  <div className="absolute top-0 right-0 p-3 opacity-10 text-emerald-400 pointer-events-none">
                    <Activity className="w-32 h-32" />
                  </div>

                  {/* Scene-Specific Diagram Visuals */}
                  {currentScene.diagramType === 'intro' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                        <Zap className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
                        <div className="text-xs font-bold text-white">Telemetría Proactiva</div>
                        <div className="text-[11px] text-white/50">Control y prevención instantánea</div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                        <Eye className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
                        <div className="text-xs font-bold text-white">Biometría Visión</div>
                        <div className="text-[11px] text-white/50">Morfometría y ADN visual</div>
                      </div>
                      <div className="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                        <ShieldCheck className="w-6 h-6 text-purple-400 mx-auto mb-2" />
                        <div className="text-xs font-bold text-white">Certificación Cripto</div>
                        <div className="text-[11px] text-white/50">Dossier PDF verificable</div>
                      </div>
                    </div>
                  )}

                  {currentScene.diagramType === 'centinela' && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-white/60">Eje Alpha (Giro)</span>
                          <span className="text-emerald-400">182.4° (Estable)</span>
                        </div>
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 w-3/4 animate-pulse" />
                        </div>
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-white/60">Eje Beta (Inclinación)</span>
                          <span className="text-amber-400">12.1°</span>
                        </div>
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-amber-500 w-1/3" />
                        </div>
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-white/60">Aceleración Vectorial</span>
                          <span className="text-emerald-300">1.02G (Gravedad Normal)</span>
                        </div>
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-cyan-400 w-1/4" />
                        </div>
                      </div>
                      <div className="w-28 h-28 rounded-full border-2 border-emerald-500/40 flex items-center justify-center relative shrink-0">
                        <div className="w-20 h-20 rounded-full border border-dashed border-white/20 animate-spin" />
                        <Activity className="w-8 h-8 text-emerald-400 absolute" />
                      </div>
                    </div>
                  )}

                  {currentScene.diagramType === 'vision' && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3 bg-cyan-950/20 border border-cyan-500/30 rounded-lg text-center">
                        <span className="text-[10px] text-cyan-300 font-mono">PUNTOS FACIALES</span>
                        <div className="text-lg font-bold text-white">6 / 6</div>
                        <span className="text-[10px] text-white/40">Trufa, Ojos, Orejas</span>
                      </div>
                      <div className="p-3 bg-cyan-950/20 border border-cyan-500/30 rounded-lg text-center">
                        <span className="text-[10px] text-cyan-300 font-mono">SIMETRÍA</span>
                        <div className="text-lg font-bold text-white">98.2%</div>
                        <span className="text-[10px] text-white/40">Bilateral Perfecta</span>
                      </div>
                      <div className="p-3 bg-cyan-950/20 border border-cyan-500/30 rounded-lg text-center">
                        <span className="text-[10px] text-cyan-300 font-mono">RINARIO</span>
                        <div className="text-lg font-bold text-white">Identificado</div>
                        <span className="text-[10px] text-white/40">Huella Única</span>
                      </div>
                      <div className="p-3 bg-cyan-950/20 border border-cyan-500/30 rounded-lg text-center">
                        <span className="text-[10px] text-cyan-300 font-mono">ADN VISUAL HASH</span>
                        <div className="text-xs font-mono font-bold text-emerald-400 mt-1 truncate">0x9F4C21B87...</div>
                        <span className="text-[10px] text-white/40">SHA-256 Foliado</span>
                      </div>
                    </div>
                  )}

                  {currentScene.diagramType === 'lineage' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-purple-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" />
                          ESTIMACIÓN DE CRUZA Y MESTIZAJE FENOTÍPICO
                        </span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 border border-purple-500/30">
                          Sumatoria: 100%
                        </span>
                      </div>
                      <div className="space-y-2">
                        <div>
                          <div className="flex justify-between text-xs text-white/80 font-mono mb-1">
                            <span>Pastor Alemán (Estructura craneal y stop)</span>
                            <span className="font-bold text-emerald-400">60%</span>
                          </div>
                          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 w-[60%]" />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs text-white/80 font-mono mb-1">
                            <span>Husky Siberiano (Manto y forma de ojos)</span>
                            <span className="font-bold text-cyan-400">40%</span>
                          </div>
                          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                            <div className="h-full bg-cyan-400 w-[40%]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentScene.diagramType === 'ecosystem' && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="p-3 bg-white/5 rounded-lg border border-white/10 flex-1">
                        <div className="text-xs font-bold text-white mb-1 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-emerald-400" />
                          Certificado Oficial PDF
                        </div>
                        <p className="text-[11px] text-white/60">
                          Documento zootécnico con firma digital, morfometría y código QR de auditoría instantánea.
                        </p>
                      </div>
                      <div className="p-3 bg-white/5 rounded-lg border border-white/10 flex-1">
                        <div className="text-xs font-bold text-white mb-1 flex items-center gap-1.5">
                          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                          Modo Offline PWA
                        </div>
                        <p className="text-[11px] text-white/60">
                          Operación garantizada en zonas rurales y de campo sin conexión a internet.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Scene Metrics Badges */}
                <div className="grid grid-cols-3 gap-2 sm:gap-4">
                  {currentScene.metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className="p-2 sm:p-3 rounded-lg bg-white/5 border border-white/10 flex flex-col justify-between"
                    >
                      <span className="text-[10px] text-white/50 font-mono uppercase tracking-wider">
                        {m.label}
                      </span>
                      <span className="text-base sm:text-xl font-bold font-mono text-emerald-400">
                        {m.value}
                      </span>
                      <span className="text-[10px] text-white/40 truncate">
                        {m.detail}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Closed Captions / Subtitles Strip */}
                {subtitlesEnabled && (
                  <div className="bg-black/80 border border-emerald-500/30 rounded-lg p-2.5 sm:p-3 shadow-inner">
                    <div className="text-[10px] text-emerald-400 font-mono uppercase tracking-widest mb-0.5 flex items-center gap-1">
                      <Volume2 className="w-3 h-3" />
                      SUBTÍTULOS / NARRACIÓN:
                    </div>
                    <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-sans">
                      &ldquo;{currentScene.voiceover}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Timeline & Player Control Console */}
            <div className="border-t border-white/10 bg-black/80 p-4 space-y-3">
              {/* Chapter Timeline Scrubbing Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-white/50">
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 font-bold">
                      {Math.floor(globalElapsedTime / 60)}:
                      {Math.floor(globalElapsedTime % 60).toString().padStart(2, '0')}
                    </span>
                    <span>/</span>
                    <span>
                      {Math.floor(totalVideoDuration / 60)}:
                      {Math.floor(totalVideoDuration % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {SCENES.map((s, idx) => (
                      <button
                        key={s.id}
                        onClick={() => goToScene(idx, isPlaying)}
                        className={`text-[10px] px-1.5 py-0.5 rounded cursor-pointer transition-all ${
                          idx === activeSceneIndex
                            ? 'bg-emerald-500 text-black font-bold'
                            : 'bg-white/5 text-white/40 hover:text-white'
                        }`}
                      >
                        Cap {s.id}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Progress Tracks */}
                <div className="relative w-full h-2.5 bg-white/10 rounded-full overflow-hidden flex cursor-pointer">
                  {SCENES.map((scene, idx) => {
                    const widthPercent = (scene.duration / totalVideoDuration) * 100;
                    let fill = 0;
                    if (idx < activeSceneIndex) fill = 100;
                    else if (idx === activeSceneIndex) fill = sceneProgressPercent;

                    return (
                      <div
                        key={scene.id}
                        onClick={() => goToScene(idx, isPlaying)}
                        style={{ width: `${widthPercent}%` }}
                        className="relative h-full border-r border-black/40 group"
                        title={scene.title}
                      >
                        <div
                          style={{ width: `${fill}%` }}
                          className={`h-full transition-all duration-100 ${
                            idx === activeSceneIndex
                              ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50'
                              : 'bg-emerald-600/70'
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Main Button Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {/* Previous Scene */}
                  <button
                    onClick={() => goToScene(activeSceneIndex - 1, isPlaying)}
                    disabled={activeSceneIndex === 0}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none text-white transition-colors cursor-pointer"
                    title="Capítulo anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>

                  {/* Play / Pause Toggle */}
                  <button
                    onClick={togglePlay}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-bold transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/20 cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>Reproducir</span>
                      </>
                    )}
                  </button>

                  {/* Next Scene */}
                  <button
                    onClick={() => goToScene(activeSceneIndex + 1, isPlaying)}
                    disabled={activeSceneIndex === SCENES.length - 1}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none text-white transition-colors cursor-pointer"
                    title="Siguiente capítulo"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>

                  {/* Restart */}
                  <button
                    onClick={restartVideo}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                    title="Reiniciar video desde el inicio (R)"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                {/* Right Options (Speed, Voiceover, Audio FX, Fullscreen, Video Export) */}
                <div className="flex items-center gap-2">
                  {/* Speed Selector */}
                  <div className="flex bg-white/5 rounded-lg p-0.5 border border-white/10 text-[11px] font-mono">
                    {[1, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        onClick={() => setPlaybackSpeed(spd)}
                        className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                          playbackSpeed === spd
                            ? 'bg-emerald-500/20 text-emerald-300 font-bold'
                            : 'text-white/40 hover:text-white'
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>

                  {/* Voiceover Narrator Toggle */}
                  <button
                    onClick={() => setVoiceoverEnabled((prev) => !prev)}
                    className={`p-2 rounded-lg border transition-all cursor-pointer ${
                      voiceoverEnabled
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-white/40'
                    }`}
                    title={voiceoverEnabled ? 'Voz en off activada (M)' : 'Voz en off silenciada (M)'}
                  >
                    {voiceoverEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>

                  {/* Subtitles Toggle */}
                  <button
                    onClick={() => setSubtitlesEnabled((prev) => !prev)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                      subtitlesEnabled
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-white/40'
                    }`}
                    title="Activar / Desactivar subtítulos"
                  >
                    CC
                  </button>

                  {/* Fullscreen Button */}
                  <button
                    onClick={toggleFullscreen}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                    title="Pantalla completa (F)"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>

                  {/* Render & Download Video File Button */}
                  <button
                    onClick={handleExportVideo}
                    disabled={isExportingVideo}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-emerald-500/20 hover:text-emerald-300 border border-white/15 text-white text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    title="Exportar y descargar video en formato .webm"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {isExportingVideo
                        ? `Exportando (${exportProgress}%)...`
                        : 'Descargar Video (.webm)'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Tab 2: Full Production Script & Storyboard */
          <div className="flex-1 p-6 overflow-y-auto space-y-6 bg-[#08080a]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-400" />
                  Guión Técnico de Producción Audiovisual (Broadcast Ready)
                </h3>
                <p className="text-xs text-white/50">
                  Estructura completa de plano por plano, locución exacta en español neutro, efectos de sonido y gráficos de pantalla.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={copyScriptToClipboard}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedScript ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">¡Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-white/60" />
                      <span>Copiar Guión</span>
                    </>
                  )}
                </button>

                <button
                  onClick={downloadScriptFile}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar (.txt)</span>
                </button>
              </div>
            </div>

            {/* Scene-by-Scene Storyboard Breakdown */}
            <div className="grid grid-cols-1 gap-4">
              {SCENES.map((scene) => (
                <div
                  key={scene.id}
                  className="p-4 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/30 transition-all space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-emerald-400 font-bold">
                      {scene.chapter} • Duración estimada: {scene.duration}s
                    </span>
                    <div className="flex items-center gap-1.5">
                      {scene.visualBadges.map((b, i) => (
                        <span
                          key={i}
                          className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-white/60 border border-white/5"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                  </div>

                  <h4 className="text-base font-bold text-white">
                    {scene.title} &mdash; <span className="text-sm font-normal text-white/60">{scene.subtitle}</span>
                  </h4>

                  <div className="bg-black/60 rounded-lg p-3 border border-white/5 space-y-1">
                    <div className="text-[10px] font-mono text-emerald-400/80 uppercase">
                      Locución Oficial (Español Neutro):
                    </div>
                    <p className="text-xs sm:text-sm text-white/90 italic leading-relaxed">
                      &ldquo;{scene.voiceover}&rdquo;
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono text-white/50">
                    <div>
                      <span className="text-white/30">Métrica A:</span> {scene.metrics[0]?.label} ({scene.metrics[0]?.value})
                    </div>
                    <div>
                      <span className="text-white/30">Métrica B:</span> {scene.metrics[1]?.label} ({scene.metrics[1]?.value})
                    </div>
                    <div>
                      <span className="text-white/30">Métrica C:</span> {scene.metrics[2]?.label} ({scene.metrics[2]?.value})
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Plain Script Raw View */}
            <div className="p-4 rounded-xl bg-black border border-white/10 space-y-2">
              <span className="text-xs font-mono text-white/50 uppercase">
                Texto Completo para Producción / Teleprompter:
              </span>
              <pre className="text-xs font-mono text-white/80 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto p-3 bg-white/5 rounded-lg border border-white/5">
                {FULL_TECHNICAL_SCRIPT}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PresentationVideoModal;
