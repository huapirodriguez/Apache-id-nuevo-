import React, { useState } from 'react';
import { Share2, Check, Copy } from 'lucide-react';

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: 'ApacheID v2.0 - Second Bit',
      text: 'Identificación Biométrica de Animales y Cruzas con IA Gemini 3.8. Registrá y certificá a tu mascota en la red ApacheID.',
      url: shareUrl
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err: any) {
        if (err.name === 'AbortError') return;
      }
    }

    // Fallback: clipboard copy
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback manual prompt
      window.prompt('Copiá el enlace para compartir:', shareUrl);
    }
  };

  return (
    <button
      id="btn-share-app"
      onClick={handleShare}
      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer border ${
        copied
          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
          : 'bg-white/5 hover:bg-white/10 border-white/15 text-white/80 hover:text-white'
      }`}
      title="Compartir enlace de la aplicación"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-bold text-[11px]">¡Enlace copiado!</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-[11px]">Compartir</span>
        </>
      )}
    </button>
  );
}
