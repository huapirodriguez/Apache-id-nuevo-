import type { RecommendationItem, UserPreferences, UserInteractions, RecommendationType } from '../types.ts';
import { RECOMMENDATION_CATALOG } from '../data/recommendationCatalog.ts';

export interface RecommendationFilterOptions {
  limit?: number; // Default 3-5 items
  type?: 'all' | RecommendationType | 'bookmarks';
}

export function computeRecommendations(
  preferences?: UserPreferences | null,
  interactions?: UserInteractions | null,
  options: RecommendationFilterOptions = {}
): RecommendationItem[] {
  const limit = Math.max(3, Math.min(5, options.limit || 4));
  const filterType = options.type || 'all';

  const defaultPreferences: UserPreferences = {
    primaryInterest: 'canine',
    categories: ['biometria', 'inercial'],
    alertSensitivity: 'standard',
    telemetryMode: 'balanced'
  };

  const defaultInteractions: UserInteractions = {
    telemetryScans: 0,
    biometricsAnalyses: 0,
    alertsTriggered: 0,
    viewedRecommendations: [],
    bookmarkedItems: [],
    lastActiveAt: new Date().toISOString()
  };

  const currentPrefs = preferences || defaultPreferences;
  const currentInteractions = interactions || defaultInteractions;

  // Score each item from catalog
  const scoredItems = RECOMMENDATION_CATALOG.map((item) => {
    let score = 50; // Base relevance
    let specificReason: string | null = null;

    // 1. Check stated primary interest
    if (currentPrefs.primaryInterest && item.tags.includes(currentPrefs.primaryInterest)) {
      score += 25;
      if (!specificReason) {
        specificReason = `Basado en tu preferencia declarada: ${
          currentPrefs.primaryInterest === 'canine'
            ? 'Fauna Canina'
            : currentPrefs.primaryInterest === 'feline'
            ? 'Fauna Felina'
            : currentPrefs.primaryInterest === 'field_security'
            ? 'Seguridad Táctica'
            : 'Telemetría IoT'
        }`;
      }
    }

    // 2. Check stated category tags
    if (currentPrefs.categories && currentPrefs.categories.length > 0) {
      const matchingCats = currentPrefs.categories.filter((cat) => item.tags.includes(cat));
      score += matchingCats.length * 8;
      if (!specificReason && matchingCats.length > 0) {
        specificReason = `Coincide con tus categorías de interés: ${matchingCats.join(', ')}`;
      }
    }

    // 3. User interaction history: biometrics analyses
    if (currentInteractions.biometricsAnalyses > 0 && item.tags.includes('biometria')) {
      const bonus = Math.min(25, currentInteractions.biometricsAnalyses * 6);
      score += bonus;
      if (currentInteractions.biometricsAnalyses >= 2) {
        specificReason = `Sugerido por tus ${currentInteractions.biometricsAnalyses} análisis biométricos en ApacheID`;
      }
    }

    // 4. User interaction history: telemetry scans
    if (currentInteractions.telemetryScans > 0 && item.tags.includes('inercial')) {
      const bonus = Math.min(25, currentInteractions.telemetryScans * 5);
      score += bonus;
      if (!specificReason && currentInteractions.telemetryScans >= 2) {
        specificReason = `Sugerido por tus ${currentInteractions.telemetryScans} calibraciones giroscópicas 2BITS`;
      }
    }

    // 5. User interaction history: alerts triggered
    if (currentInteractions.alertsTriggered > 0 && item.tags.includes('impacto')) {
      score += 20;
      specificReason = `Priorizado tras registrarse ${currentInteractions.alertsTriggered} alerta(s) de inclinación crítica`;
    }

    // 6. Sensitivity adjustments
    if (currentPrefs.alertSensitivity === 'ultra' && item.tags.includes('impacto')) {
      score += 10;
    }

    // Ensure score is bounded realistically between 75 and 99
    const normalizedScore = Math.min(99, Math.max(76, score));

    return {
      ...item,
      matchScore: normalizedScore,
      matchReason: specificReason || item.matchReason
    };
  });

  // Filter by requested type if applicable
  const filtered =
    filterType === 'all'
      ? scoredItems
      : filterType === 'bookmarks'
      ? scoredItems.filter((it) => (currentInteractions.bookmarkedItems || []).includes(it.id))
      : scoredItems.filter((it) => it.type === filterType);

  // Sort descending by match score
  filtered.sort((a, b) => b.matchScore - a.matchScore);

  // Return items according to filter (bookmarks can return all bookmarked items)
  return filterType === 'bookmarks' ? filtered : filtered.slice(0, limit);
}
