import type { RecommendationItem } from '../types.ts';

export const RECOMMENDATION_CATALOG: RecommendationItem[] = [
  // Articles
  {
    id: 'art-inertial-impact',
    title: 'Protocolos de Detección de Impacto Inercial Triaxial',
    type: 'article',
    category: 'Seguridad & Telemetría',
    description: 'Análisis de derivadas de aceleración y filtrado Kalman para mitigar falsos positivos en caídas bruscas y accidentes.',
    matchScore: 95,
    matchReason: 'Recomendado por actividad en monitoreo giroscópico 2BITS',
    tags: ['inercial', '2bits', 'impacto', 'seguridad', 'field_security'],
    readTimeOrSpecs: '6 min de lectura • Whitepaper Nexus',
    actionLabel: 'Leer Protocolo',
    targetTab: '2bits'
  },
  {
    id: 'art-facial-symmetry-canine',
    title: 'Simetría Facial y Distancia Inter-ocular en Cánidos',
    type: 'article',
    category: 'Biometría Animal',
    description: 'Modelos computacionales para cálculo de ratios proporcionales faciales y extracción de firmas de ADN visual no invasivas.',
    matchScore: 92,
    matchReason: 'Sugerido por tus análisis biométricos en ApacheID',
    tags: ['biometria', 'canine', 'apacheid', 'vision', 'ia'],
    readTimeOrSpecs: '8 min de lectura • Journal VetAI',
    actionLabel: 'Explorar Estudio',
    targetTab: 'apacheid'
  },
  {
    id: 'art-feline-craniofacial',
    title: 'Mapeo Morfológico Craneofacial y Rosetas en Felinos',
    type: 'article',
    category: 'Biometría Animal',
    description: 'Segmentación de patrones de pelaje y conformación ósea en felinos domésticos y silvestres con tolerancia a oclusiones.',
    matchScore: 88,
    matchReason: 'Basado en interés por especies felinas y reconocimiento visual',
    tags: ['biometria', 'feline', 'apacheid', 'vision'],
    readTimeOrSpecs: '5 min de lectura • Paper Técnico',
    actionLabel: 'Ver Publicación',
    targetTab: 'apacheid'
  },
  {
    id: 'art-lora-sat-telemetry',
    title: 'Enlace Híbrido Satelital Iridium & Nodos LoRaWAN',
    type: 'article',
    category: 'Conectividad Extrema',
    description: 'Estrategias de encriptación y compresión de telemetría para transmisión de paquetes críticos en áreas sin cobertura móvil.',
    matchScore: 84,
    matchReason: 'Relevante para operaciones tácticas de campo y telemetría remota',
    tags: ['iot_telemetry', 'satelital', 'hardware', 'field_security'],
    readTimeOrSpecs: '10 min de lectura • Guía Táctica',
    actionLabel: 'Consultar Guía',
    targetTab: '2bits'
  },

  // Products
  {
    id: 'prod-imu-q90',
    title: 'Sensor Inercial Cuántico 2BITS Q-90',
    type: 'product',
    category: 'Hardware Táctico',
    description: 'IMU triaxial de 1000Hz con coprocesador de IA en el borde (Edge AI) para inferencia instantánea de impactos y choques.',
    matchScore: 94,
    matchReason: 'Complemento de hardware directo para el motor Centinela 2BITS',
    tags: ['hardware', 'inercial', '2bits', 'impacto', 'iot_telemetry'],
    readTimeOrSpecs: '1000 Hz IMU / 3.2 mW / Certificación IP68',
    actionLabel: 'Ver Especificaciones',
    targetTab: '2bits'
  },
  {
    id: 'prod-biocam-pro',
    title: 'Cámara Espectral ApacheID BioCam Pro',
    type: 'product',
    category: 'Óptica & Visión',
    description: 'Sistema estéreo dual RGB + NIR (infrarrojo cercano) para captura biométrica animal a distancia sin perturbar al espécimen.',
    matchScore: 91,
    matchReason: 'Potencia el Agente Visión con captura de alta fidelidad óptica',
    tags: ['hardware', 'biometria', 'apacheid', 'vision', 'canine', 'feline'],
    readTimeOrSpecs: 'Sensor Sony Starvis 4K / Lente 50mm f/1.4',
    actionLabel: 'Revisar Ficha',
    targetTab: 'apacheid'
  },
  {
    id: 'prod-smart-harness',
    title: 'Arnés Táctico K9 Nexus Smart Collar',
    type: 'product',
    category: 'Dispositivos Portátiles',
    description: 'Arnés de alta resistencia con telemetría biomecánica continua, botón SOS y baliza satelital integrada con Second Bit.',
    matchScore: 89,
    matchReason: 'Ideal para perros de trabajo y rescate con telemetría en tiempo real',
    tags: ['hardware', 'canine', 'field_security', 'inercial'],
    readTimeOrSpecs: 'Autonomía 45 días / GPS RTK Submétrica',
    actionLabel: 'Detalles de Producto',
    targetTab: '2bits'
  },

  // Features
  {
    id: 'feat-impact-simulation',
    title: 'Inyector de Anomalías & Choque Inercial',
    type: 'feature',
    category: 'Herramienta de Diagnóstico',
    description: 'Simula choques mecánicos y caídas críticas para probar el protocolo de alerta temprana y cuenta regresiva de 10s.',
    matchScore: 96,
    matchReason: 'Destacado por pruebas de resiliencia y calibración del giroscopio',
    tags: ['2bits', 'inercial', 'impacto', 'feature', 'field_security'],
    readTimeOrSpecs: 'Módulo Activo en Agente Centinela',
    actionLabel: 'Probar Simulador',
    targetTab: '2bits'
  },
  {
    id: 'feat-visual-dna-hash',
    title: 'Extractor Criptográfico de ADN Visual',
    type: 'feature',
    category: 'Módulo de Reconocimiento',
    description: 'Genera un hash SHA-256 / Blake3 inmutable derivado de las marcas y morfología facial analizadas por Gemini.',
    matchScore: 93,
    matchReason: 'Basado en tus consultas al motor biométrico ApacheID',
    tags: ['apacheid', 'biometria', 'vision', 'ia', 'feature'],
    readTimeOrSpecs: 'Módulo Activo en Agente Visión',
    actionLabel: 'Analizar Espécimen',
    targetTab: 'apacheid'
  },
  {
    id: 'feat-spatial-gyroscope-3d',
    title: 'Visualizador Espacial 3D Cuaterniónico',
    type: 'feature',
    category: 'Telemetría Visual',
    description: 'Renderizado interactivo del vector de inclinación en tres dimensiones con lectura continua de ángulos Alpha, Beta y Gamma.',
    matchScore: 90,
    matchReason: 'Recomendado para inspección angular detallada en pantalla completa',
    tags: ['2bits', 'inercial', 'feature'],
    readTimeOrSpecs: 'Render Vectorial SVG/CSS3 60fps',
    actionLabel: 'Abrir Telemetría 3D',
    targetTab: '2bits'
  }
];
