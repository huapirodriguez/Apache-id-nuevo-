import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  BookOpen,
  Cpu,
  Sliders,
  Bookmark,
  ExternalLink,
  ChevronRight,
  Target,
  CheckCircle2,
  X,
  Layers,
  Dog,
  Cat,
  Shield,
  Radio,
  Clock,
  Compass,
  Eye,
  Activity,
  RotateCcw,
  UserCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RecommendationItem, RecommendationType, ActiveTab } from '../types';
import { computeRecommendations } from '../lib/recommendations';

interface RecommendationsViewProps {
  onNavigateTab: (tab: ActiveTab) => void;
}

export default function RecommendationsView({ onNavigateTab }: RecommendationsViewProps) {
  const { user, isAuthenticated, updatePreferences, trackInteraction } = useAuth();
  const [selectedType, setSelectedType] = useState<'all' | RecommendationType | 'bookmarks'>('all');
  const [activeModalItem, setActiveModalItem] = useState<RecommendationItem | null>(null);
  const [showAuditModal, setShowAuditModal] = useState(false);

  // Compute recommendations dynamically based on user state
  const recommendations = useMemo(() => {
    return computeRecommendations(user?.preferences, user?.interactions, {
      limit: 4,
      type: selectedType
    });
  }, [user?.preferences, user?.interactions, selectedType]);

  const handlePrimaryInterestChange = async (interest: string) => {
    await updatePreferences({ primaryInterest: interest });
  };

  const handleToggleCategory = async (category: string) => {
    const current = user?.preferences?.categories || [];
    const next = current.includes(category)
      ? current.filter((c) => c !== category)
      : [...current, category];
    await updatePreferences({ categories: next });
  };

  const handleToggleBookmark = async (itemId: string) => {
    await trackInteraction('bookmark_item', itemId);
  };

  const handleActionClick = async (item: RecommendationItem) => {
    await trackInteraction('view_recommendation', item.id);
    if (item.type === 'feature' && item.targetTab) {
      onNavigateTab(item.targetTab);
    } else {
      setActiveModalItem(item);
    }
  };

  const isBookmarked = (itemId: string) => {
    return user?.interactions?.bookmarkedItems?.includes(itemId) || false;
  };

  const isViewed = (itemId: string) => {
    return user?.interactions?.viewedRecommendations?.includes(itemId) || false;
  };

  const handleResetInteractions = async () => {
    await trackInteraction('reset_interactions');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      className="space-y-8"
    >
      {/* Top Banner */}
      <div className="bg-[#141414] border border-white/10 rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Motor Inteligente de Sugerencias Second Bit</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Recomendaciones Adaptativas
            </h2>
            <p className="text-sm text-white/60 leading-relaxed">
              Sugerencias personalizadas de artículos técnicos, hardware táctico y características operativas calculadas en tiempo real según tus interacciones y preferencias declaradas.
            </p>
          </div>

          {/* User Telemetry Activity Pill */}
          <div className="bg-black/60 border border-white/10 rounded-xl p-4 flex flex-col gap-2 min-w-[260px] shadow-lg">
            <div className="text-[10px] uppercase tracking-wider font-mono text-white/40 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Activity className="w-3 h-3 text-emerald-400" />
                Telemetría de Interacción
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="bg-white/5 rounded-lg p-1.5 border border-white/5">
                <div className="text-base font-bold text-emerald-400 font-mono">
                  {user?.interactions?.telemetryScans ?? 0}
                </div>
                <div className="text-[9px] text-white/50">Scans 2BITS</div>
              </div>
              <div className="bg-white/5 rounded-lg p-1.5 border border-white/5">
                <div className="text-base font-bold text-emerald-400 font-mono">
                  {user?.interactions?.biometricsAnalyses ?? 0}
                </div>
                <div className="text-[9px] text-white/50">Biometrías</div>
              </div>
              <div className="bg-white/5 rounded-lg p-1.5 border border-white/5">
                <div className="text-base font-bold text-amber-400 font-mono">
                  {user?.interactions?.alertsTriggered ?? 0}
                </div>
                <div className="text-[9px] text-white/50">Alertas</div>
              </div>
            </div>

            <button
              id="btn-audit-interactions"
              onClick={() => setShowAuditModal(true)}
              className="mt-1 text-[10px] text-white/50 hover:text-emerald-400 font-mono flex items-center justify-center gap-1 py-1 rounded bg-white/5 hover:bg-white/10 transition-colors cursor-pointer border border-white/5"
            >
              <span>Auditoría de Interacciones</span>
              <ChevronRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* Preferences & Filter Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Stated Preferences */}
        <div className="lg:col-span-1 bg-[#141414] border border-white/10 rounded-2xl p-5 space-y-6">
          <div className="flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>Preferencias Declaradas</span>
          </div>

          {/* Primary Focus */}
          <div className="space-y-2.5">
            <label className="text-[11px] uppercase tracking-wider text-white/50 font-mono block">
              Enfoque Principal
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'canine', label: 'Cánidos', icon: Dog },
                { id: 'feline', label: 'Felinos', icon: Cat },
                { id: 'field_security', label: 'Seguridad', icon: Shield },
                { id: 'iot_telemetry', label: 'Telemetría', icon: Radio }
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = user?.preferences?.primaryInterest === item.id;
                return (
                  <button
                    key={item.id}
                    id={`pref-interest-${item.id}`}
                    onClick={() => handlePrimaryInterestChange(item.id)}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-medium transition-all text-left cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400'
                        : 'bg-white/5 border-white/5 text-white/60 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Topics */}
          <div className="space-y-2.5">
            <label className="text-[11px] uppercase tracking-wider text-white/50 font-mono block">
              Temas de Interés
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'biometria', label: 'Biometría' },
                { id: 'inercial', label: 'Inercial' },
                { id: 'impacto', label: 'Impacto' },
                { id: 'hardware', label: 'Hardware' },
                { id: 'satelital', label: 'Satelital' }
              ].map((cat) => {
                const active = user?.preferences?.categories?.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    id={`pref-cat-${cat.id}`}
                    onClick={() => handleToggleCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                      active
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-white/5 border-white/5 text-white/40 hover:text-white/70'
                    }`}
                  >
                    #{cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real-time hint */}
          <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-[11px] text-white/50 space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Ponderación Dinámica</span>
            </div>
            <p>
              Modificar estos parámetros re-evalúa de inmediato las ponderaciones de relevancia sin recargar.
            </p>
          </div>
        </div>

        {/* Right Column: Recommendations Feed */}
        <div className="lg:col-span-3 space-y-4">
          {/* Filter Type Pills */}
          <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10 flex-wrap">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'article', label: 'Artículos', icon: BookOpen },
                { id: 'product', label: 'Productos', icon: Cpu },
                { id: 'feature', label: 'Funciones', icon: Layers },
                {
                  id: 'bookmarks',
                  label: `Guardados (${user?.interactions?.bookmarkedItems?.length || 0})`,
                  icon: Bookmark
                }
              ].map((tab) => (
                <button
                  key={tab.id}
                  id={`filter-rec-${tab.id}`}
                  onClick={() => setSelectedType(tab.id as any)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
                    selectedType === tab.id
                      ? 'bg-emerald-500 text-black font-semibold shadow-md shadow-emerald-500/20'
                      : 'text-white/60 hover:text-white'
                  }`}
                >
                  {tab.icon && <tab.icon className="w-3.5 h-3.5" />}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="text-xs font-mono text-white/40">
              Mostrando {recommendations.length} sugerencias prioritarias
            </div>
          </div>

          {/* Empty state when filtering */}
          {recommendations.length === 0 ? (
            <div className="bg-[#141414] border border-white/10 rounded-2xl p-12 text-center space-y-4">
              <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto text-white/40">
                <Bookmark className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-white">No hay elementos en esta sección</h4>
                <p className="text-xs text-white/50 max-w-sm mx-auto leading-relaxed">
                  {selectedType === 'bookmarks'
                    ? 'No tienes sugerencias guardadas aún. Haz clic en el ícono de marcador en cualquier tarjeta para fijarla en este apartado.'
                    : 'No se encontraron sugerencias con los filtros seleccionados.'}
                </p>
              </div>
              {selectedType === 'bookmarks' && (
                <button
                  onClick={() => setSelectedType('all')}
                  className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 cursor-pointer"
                >
                  Ver Todas las Sugerencias
                </button>
              )}
            </div>
          ) : (
            /* Cards List */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {recommendations.map((item) => {
                const bookmarked = isBookmarked(item.id);
                const viewed = isViewed(item.id);

                return (
                  <div
                    key={item.id}
                    id={`rec-card-${item.id}`}
                    className="bg-[#141414] border border-white/10 hover:border-emerald-500/40 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all hover:bg-white/[0.02] group"
                  >
                    <div className="space-y-3">
                      {/* Header tags & match badge */}
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${
                              item.type === 'article'
                                ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                : item.type === 'product'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            }`}
                          >
                            {item.type === 'article'
                              ? 'Artículo'
                              : item.type === 'product'
                              ? 'Producto'
                              : 'Función'}
                          </span>
                          <span className="text-[11px] text-white/40 font-mono">
                            {item.category}
                          </span>
                          {viewed && (
                            <span className="text-[10px] text-emerald-400/90 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded flex items-center gap-1 font-mono">
                              <Eye className="w-3 h-3" />
                              Visto
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-[11px] font-mono font-bold">
                          <Compass className="w-3 h-3" />
                          <span>{item.matchScore}% Coincidencia</span>
                        </div>
                      </div>

                      {/* Title & Description */}
                      <div>
                        <h3 className="text-base font-bold text-white group-hover:text-emerald-400 transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-xs text-white/60 mt-1 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      {/* Why Recommended Badge */}
                      <div className="p-2.5 bg-black/40 border border-white/5 rounded-xl flex items-start gap-2">
                        <Target className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                        <p className="text-[11px] text-white/70 leading-snug">
                          <span className="font-semibold text-white/90">Sugerido porque:</span>{' '}
                          {item.matchReason}
                        </p>
                      </div>
                    </div>

                    {/* Card Bottom: Specs & Action Button */}
                    <div className="pt-3 border-t border-white/5 flex items-center justify-between gap-3">
                      <div className="text-[11px] text-white/40 flex items-center gap-1.5 font-mono truncate">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.readTimeOrSpecs}</span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          id={`btn-bookmark-${item.id}`}
                          onClick={() => handleToggleBookmark(item.id)}
                          className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                            bookmarked
                              ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                              : 'bg-white/5 border-white/5 text-white/40 hover:text-white'
                          }`}
                          title={bookmarked ? 'Guardado en marcadores' : 'Guardar sugerencia'}
                        >
                          <Bookmark className="w-3.5 h-3.5" fill={bookmarked ? 'currentColor' : 'none'} />
                        </button>

                        <button
                          id={`btn-action-${item.id}`}
                          onClick={() => handleActionClick(item)}
                          className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-md shadow-emerald-500/10"
                        >
                          <span>{item.actionLabel}</span>
                          {item.type === 'feature' ? (
                            <ChevronRight className="w-3.5 h-3.5" />
                          ) : (
                            <ExternalLink className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Technical Dossier / Specs Detail Modal */}
      <AnimatePresence>
        {activeModalItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="absolute inset-0" onClick={() => setActiveModalItem(null)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#111111] border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl z-10"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                    {activeModalItem.category} • Ficha Técnica
                  </span>
                  <h3 className="text-lg font-bold text-white">{activeModalItem.title}</h3>
                </div>
                <button
                  onClick={() => setActiveModalItem(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 text-sm text-white/70">
                <p className="leading-relaxed">{activeModalItem.description}</p>
                <div className="bg-white/5 border border-white/5 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-mono text-white/40 uppercase tracking-wider">
                    Detalles y Parámetros
                  </div>
                  <div className="text-xs text-white font-mono">{activeModalItem.readTimeOrSpecs}</div>
                  <div className="text-xs text-emerald-400">
                    Puntaje de afinidad con tu perfil: {activeModalItem.matchScore}%
                  </div>
                </div>
              </div>

              <div className="pt-2 flex justify-between items-center gap-3">
                <button
                  onClick={() => handleToggleBookmark(activeModalItem.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 border cursor-pointer ${
                    isBookmarked(activeModalItem.id)
                      ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                      : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  <Bookmark
                    className="w-3.5 h-3.5"
                    fill={isBookmarked(activeModalItem.id) ? 'currentColor' : 'none'}
                  />
                  <span>
                    {isBookmarked(activeModalItem.id) ? 'Guardado' : 'Guardar en Marcadores'}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveModalItem(null)}
                    className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs hover:bg-white/15 cursor-pointer"
                  >
                    Cerrar
                  </button>
                  {activeModalItem.targetTab && (
                    <button
                      onClick={() => {
                        const tab = activeModalItem.targetTab;
                        setActiveModalItem(null);
                        if (tab) onNavigateTab(tab);
                      }}
                      className="px-4 py-2 rounded-xl bg-emerald-500 text-black font-bold text-xs hover:bg-emerald-400 cursor-pointer"
                    >
                      Ir a la Función
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interaction Audit & Telemetry Modal */}
      <AnimatePresence>
        {showAuditModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="absolute inset-0" onClick={() => setShowAuditModal(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative w-full max-w-lg bg-[#111111] border border-white/15 rounded-2xl p-6 space-y-6 shadow-2xl z-10"
            >
              <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-400">
                    <Activity className="w-4 h-4" />
                    <span>Auditoría de Interacciones del Operador</span>
                  </div>
                  <h3 className="text-lg font-bold text-white">Registro de Actividad y Telemetría</h3>
                </div>
                <button
                  onClick={() => setShowAuditModal(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Operator details */}
              <div className="p-3 bg-white/5 rounded-xl border border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <UserCheck className="w-4 h-4 text-emerald-400" />
                  <div>
                    <div className="text-xs font-bold text-white">{user?.name}</div>
                    <div className="text-[10px] text-white/40 font-mono">{user?.email}</div>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                    isAuthenticated
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-white/5 text-white/50 border-white/10'
                  }`}
                >
                  {isAuthenticated ? 'Sesión Autenticada' : 'Modo Operador Invitado'}
                </span>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <div className="text-[10px] font-mono text-white/40 uppercase">Scans Inerciales 2BITS</div>
                  <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                    {user?.interactions?.telemetryScans ?? 0}
                  </div>
                  <div className="text-[10px] text-white/40 mt-0.5">Muestreos de giroscopio</div>
                </div>

                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <div className="text-[10px] font-mono text-white/40 uppercase">Biometrías ApacheID</div>
                  <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                    {user?.interactions?.biometricsAnalyses ?? 0}
                  </div>
                  <div className="text-[10px] text-white/40 mt-0.5">Análisis ópticos por IA</div>
                </div>

                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <div className="text-[10px] font-mono text-white/40 uppercase">Alertas de Impacto</div>
                  <div className="text-xl font-bold font-mono text-amber-400 mt-1">
                    {user?.interactions?.alertsTriggered ?? 0}
                  </div>
                  <div className="text-[10px] text-white/40 mt-0.5">Anomalías &gt;70° registradas</div>
                </div>

                <div className="p-3 bg-black/40 border border-white/5 rounded-xl">
                  <div className="text-[10px] font-mono text-white/40 uppercase">Marcadores Guardados</div>
                  <div className="text-xl font-bold font-mono text-blue-400 mt-1">
                    {user?.interactions?.bookmarkedItems?.length ?? 0}
                  </div>
                  <div className="text-[10px] text-white/40 mt-0.5">Elementos en favoritos</div>
                </div>
              </div>

              {/* Viewed Items List */}
              <div className="p-3 bg-black/40 border border-white/5 rounded-xl space-y-1.5 text-xs">
                <div className="text-[10px] font-mono text-white/40 uppercase flex justify-between">
                  <span>Recomendaciones Inspeccionadas ({user?.interactions?.viewedRecommendations?.length || 0})</span>
                  <span>{user?.interactions?.lastActiveAt ? new Date(user.interactions.lastActiveAt).toLocaleTimeString('es-AR') : ''}</span>
                </div>
                {user?.interactions?.viewedRecommendations && user.interactions.viewedRecommendations.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {user.interactions.viewedRecommendations.map((id) => (
                      <span key={id} className="text-[10px] font-mono bg-white/5 px-2 py-0.5 rounded text-white/70 border border-white/5">
                        {id}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-white/40 italic">Ninguna recomendación inspeccionada aún.</div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="flex justify-between items-center pt-2 border-t border-white/10">
                <button
                  id="btn-reset-interactions"
                  onClick={handleResetInteractions}
                  className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-red-400 text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer Métricas</span>
                </button>

                <button
                  onClick={() => setShowAuditModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 text-white text-xs hover:bg-white/15 cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
