import React, { useState } from 'react';
import { PresentationVideoModal } from './PresentationVideoModal';
import {
  Film,
  Play,
  FileText,
  Sparkles,
  Download,
  Share2,
  Check,
  Maximize2,
  Cpu,
  ShieldCheck,
  Zap,
  Activity,
  Award
} from 'lucide-react';

export default function VideoPresentationView() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Second Bit & ApacheID - Video de Presentación',
          text: 'Conoce el ecosistema de telemetría inercial proactiva y biometría animal con IA.',
          url: window.location.href
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {
      // Fallback
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero Showcase Banner */}
      <div className="relative rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-black to-[#0a0a0c] p-6 sm:p-10 overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono text-xs">
            <Film className="w-3.5 h-3.5" />
            <span>KEYNOTE AUDIOVISUAL & DEMOSTRACIÓN OFICIAL</span>
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Video de Presentación{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
              Second Bit & ApacheID
            </span>
          </h2>

          <p className="text-sm sm:text-base text-white/70 leading-relaxed">
            Explora la demostración cinematográfica interactiva con locución en off en español, telemetría triaxial en tiempo real, mapeo morfométrico y estimación de cruza zootécnica. Incluye generador de video para descarga directa y guión técnico de producción.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              id="btn-launch-presentation-video"
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm transition-all flex items-center gap-2.5 shadow-xl shadow-emerald-500/30 hover:scale-[1.02] cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Reproducir Video Keynote</span>
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="px-5 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-medium text-sm transition-all flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-emerald-400" />
              <span>Ver Guión de Producción</span>
            </button>

            <button
              onClick={handleShare}
              className="p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white transition-all cursor-pointer"
              title="Compartir enlace"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Video Thumbnail Preview Card */}
        <div className="mt-8 relative rounded-xl border border-white/15 overflow-hidden bg-black/60 shadow-inner group cursor-pointer"
             onClick={() => setIsModalOpen(true)}>
          <div className="aspect-video w-full max-h-[380px] bg-gradient-to-t from-black via-black/40 to-transparent flex items-center justify-center relative">
            {/* Tech Grid Pattern */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage: 'radial-gradient(circle at center, rgba(16,185,129,0.3) 0, transparent 70%), linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)',
                backgroundSize: '100% 100%, 30px 30px, 30px 30px'
              }}
            />

            {/* Glowing Big Play Button */}
            <div className="relative z-10 w-20 h-20 rounded-full bg-emerald-500/90 text-black flex items-center justify-center shadow-2xl shadow-emerald-500/50 group-hover:scale-110 group-hover:bg-emerald-400 transition-transform">
              <Play className="w-9 h-9 fill-current ml-1" />
            </div>

            {/* Bottom HUD Bar */}
            <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black via-black/80 to-transparent flex items-center justify-between text-xs font-mono text-white/80">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>01:08 MIN • 5 CAPÍTULOS • 4K UHD</span>
              </div>
              <span className="text-emerald-400 font-bold group-hover:underline flex items-center gap-1">
                Abrir Reproductor <Maximize2 className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Chapters & Storyboard Summary */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            Estructura de Capítulos del Video de Presentación
          </h3>
          <span className="text-xs font-mono text-white/40">5 Escenas Clave</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card 1 */}
          <div
            onClick={() => setIsModalOpen(true)}
            className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/30 transition-all cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-emerald-400 font-bold">ESCENA 01</span>
              <span className="text-white/40">00:00 - 00:12</span>
            </div>
            <h4 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
              Ecosistema Integral
            </h4>
            <p className="text-xs text-white/60 leading-relaxed">
              Introducción a Second Bit y ApacheID, arquitectura dual de telemetría de campo y biometría zootécnica de vanguardia.
            </p>
          </div>

          {/* Card 2 */}
          <div
            onClick={() => setIsModalOpen(true)}
            className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-amber-500/30 transition-all cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-amber-400 font-bold">ESCENA 02</span>
              <span className="text-white/40">00:12 - 00:26</span>
            </div>
            <h4 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
              Agente Centinela IoT
            </h4>
            <p className="text-xs text-white/60 leading-relaxed">
              Monitoreo giroscópico triaxial, detección de choques mecánicos y caídas severas con respuesta automática en 80ms.
            </p>
          </div>

          {/* Card 3 */}
          <div
            onClick={() => setIsModalOpen(true)}
            className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-cyan-500/30 transition-all cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-cyan-400 font-bold">ESCENA 03</span>
              <span className="text-white/40">00:26 - 00:41</span>
            </div>
            <h4 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
              Agente Visión ApacheID
            </h4>
            <p className="text-xs text-white/60 leading-relaxed">
              Mapeo facial con 6 puntos de referencia, análisis biométrico del rinario (huella nasal) y generación de ADN visual SHA-256.
            </p>
          </div>

          {/* Card 4 */}
          <div
            onClick={() => setIsModalOpen(true)}
            className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-purple-500/30 transition-all cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-purple-400 font-bold">ESCENA 04</span>
              <span className="text-white/40">00:41 - 00:55</span>
            </div>
            <h4 className="text-base font-bold text-white group-hover:text-purple-300 transition-colors">
              Detección de Cruza y Linaje
            </h4>
            <p className="text-xs text-white/60 leading-relaxed">
              Clasificación de pureza versus mestizaje, estimación porcentual de hasta cuatro razas y análisis fenotípico zootécnico.
            </p>
          </div>

          {/* Card 5 */}
          <div
            onClick={() => setIsModalOpen(true)}
            className="p-5 rounded-xl bg-white/5 border border-white/10 hover:border-emerald-500/30 transition-all cursor-pointer space-y-2 group"
          >
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-emerald-400 font-bold">ESCENA 05</span>
              <span className="text-white/40">00:55 - 01:08</span>
            </div>
            <h4 className="text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
              Certificación Oficial & PWA
            </h4>
            <p className="text-xs text-white/60 leading-relaxed">
              Generación de dossier foliado en PDF con validación instantánea por código QR y funcionamiento sin conexión garantizado.
            </p>
          </div>

          {/* Action Card */}
          <div
            onClick={() => setIsModalOpen(true)}
            className="p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-col justify-between cursor-pointer hover:bg-emerald-500/20 transition-all"
          >
            <div>
              <span className="text-xs font-mono text-emerald-400 font-bold">EXPORTACIÓN</span>
              <h4 className="text-base font-bold text-white mt-1">Descarga en Video (.webm)</h4>
              <p className="text-xs text-white/60 mt-1">
                Genera y exporta un archivo de video compilado con animación a 30 FPS listo para presentaciones.
              </p>
            </div>
            <div className="pt-3 flex items-center gap-2 text-xs font-bold text-emerald-400">
              <Download className="w-4 h-4" />
              <span>Abrir Exportador</span>
            </div>
          </div>
        </div>
      </div>

      {/* Video Modal Component */}
      <PresentationVideoModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}
