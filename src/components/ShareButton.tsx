import React, { useState } from 'react';
import { Share2, Check } from 'lucide-react';

export function ShareButton() {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: 'ApacheID · Identificador de Razas',
      text: 'Identificá la raza de tu mascota en segundos y guardá su ficha completa.',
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
      className={`min-h-[40px] px-3 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer border whitespace-nowrap shrink-0 ${
        copied
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
      }`}
      title="Compartir ApacheID"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="hidden sm:inline">Copiado</span>
        </>
      ) : (
        <>
          <Share2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="hidden sm:inline">Compartir</span>
        </>
      )}
    </button>
  );
}
