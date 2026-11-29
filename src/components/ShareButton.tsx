import React, { useState } from 'react';
import { Share2, Check } from 'lucide-react';

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: 'ApacheID · Biometría Animal',
      text: 'Identificación biométrica de animales y cruzas con IA Gemini 4.',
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

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <button
      id="btn-share-app"
      type="button"
      onClick={handleShare}
      className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border whitespace-nowrap shrink-0 ${
        copied
          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
          : 'bg-[#0F141D] hover:bg-slate-800/80 border-slate-800 hover:border-slate-700 text-slate-200'
      }`}
      title="Compartir enlace de la aplicación"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="hidden sm:inline">Copiado</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="hidden sm:inline">Compartir</span>
        </>
      )}
    </button>
  );
}
