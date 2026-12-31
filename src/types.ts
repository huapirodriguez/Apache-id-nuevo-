export interface NormalizedPoint {
  x: number; // 0 to 100 percentage
  y: number; // 0 to 100 percentage
}

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
}

export interface BiometricLandmarks {
  face_box?: BoundingBox;
  left_eye?: NormalizedPoint;
  right_eye?: NormalizedPoint;
  nose_tip?: NormalizedPoint;
  mouth_center?: NormalizedPoint;
  left_ear_tip?: NormalizedPoint;
  right_ear_tip?: NormalizedPoint;
}

export interface ImageQualityMetrics {
  sharpness: 'optimal' | 'acceptable' | 'blurry';
  sharpnessScore: number; // 0 - 100
  brightness: 'optimal' | 'underexposed' | 'overexposed';
  brightnessScore: number; // 0 - 255
  contrastScore: number;
  resolution: string;
  preprocessed: boolean;
  turboMode?: boolean;
}

export interface BreedLineageItem {
  breed: string;
  percentage: number; // 0 to 100
  observable_traits?: string;
  photoUrl?: string;
  origin?: string;
}

export interface AnimalBiometricsResult {
  is_animal?: boolean;
  detection_status?: string;
  breed: string;
  animal_type?: string;
  is_mixed_breed?: boolean;
  lineage_breakdown?: BreedLineageItem[];
  lineage_summary?: string;
  coat_pattern?: string;
  rhinarium_analysis?: string;
  unique_marks: string[];
  facial_geometry: {
    symmetry: string;
    eye_distance: string;
    snout_profile: string;
  };
  landmarks?: BiometricLandmarks;
  precision_score: number;
  min_confidence_applied?: number;
  turbo_mode?: boolean;
  visual_dna_hash?: string;
  confidence_rating?: string;
  timestamp?: string;
  engine?: string;
  image_quality?: ImageQualityMetrics;
  care_guide?: {
    temperament: string;
    energy_level: string;
    care_tips: string[];
    ideal_size?: string;
  };
}

export interface OrientationData {
  alpha: number;
  beta: number;
  gamma: number;
}

export type ActiveTab = '2bits' | 'apacheid' | 'my-animals' | 'recommendations' | 'video';

export interface RegisteredAnimal {
  id: string;
  name: string; // Nombre propio asignado por el dueño
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  customOwnershipHash: string; // Hash único e inviolable de titularidad
  visualDnaHash: string;
  breed: string;
  isMixedBreed: boolean;
  lineageSummary?: string;
  lineageBreakdown?: BreedLineageItem[];
  uniqueMarks?: string[];
  photoUrl: string;
  registeredAt: string;
  notes?: string;
  age?: string;
  weight?: string;
  vaccines?: string;
  microchipId?: string;
  signature: string; // Firma criptográfica generada con la API Key del usuario
  certificateNumber?: string; // Número oficial de certificado (ej. DNI/1 o DNI/Nombre)
}

export interface SampleSubject {
  id: string;
  name: string;
  breed: string;
  previewUrl: string;
}

export interface UserPreferences {
  primaryInterest: string; // 'canine' | 'feline' | 'field_security' | 'iot_telemetry'
  categories: string[];
  alertSensitivity: 'standard' | 'high' | 'ultra';
  telemetryMode: 'balanced' | 'precision' | 'battery';
}

export interface UserInteractions {
  telemetryScans: number;
  biometricsAnalyses: number;
  alertsTriggered: number;
  viewedRecommendations: string[];
  bookmarkedItems: string[];
  lastActiveAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  role?: string;
  apiKey: string; // API Key propia y única de usuario para firmar registros
  authProvider?: 'google' | 'phone' | 'email';
  phoneNumber?: string;
  avatarUrl?: string;
  birthDate?: string; // Fecha de nacimiento (YYYY-MM-DD)
  identificationNumber?: string; // DNI, NIE, Pasaporte, Cédula de Identidad
  googleId?: string;
  googleEmail?: string;
  preferences: UserPreferences;
  interactions: UserInteractions;
}

export type RecommendationType = 'article' | 'product' | 'feature';

export interface RecommendationItem {
  id: string;
  title: string;
  type: RecommendationType;
  category: string;
  description: string;
  matchScore: number;
  matchReason: string;
  tags: string[];
  readTimeOrSpecs?: string;
  actionLabel: string;
  targetTab?: ActiveTab;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  user?: User;
  error?: string;
}

export type EventSeverity = 'critical' | 'warning' | 'info' | 'success';

export interface CentinelaEvent {
  id: string;
  timestamp: string;
  severity: EventSeverity;
  title: string;
  description: string;
  telemetry?: {
    alpha: number;
    beta: number;
    gamma: number;
  };
}
