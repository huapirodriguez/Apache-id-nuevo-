/**
 * Normalizador de nombres de razas en español cotidiano y consistente.
 * Compatible con navegador (Vite) y servidor (Node.js strip-types).
 */

export interface LineageBreakdownItemInput {
  breed?: string;
  percentage?: number;
  observable_traits?: string;
  photoUrl?: string;
  origin?: string;
}

const stripAccents = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

/**
 * Mapa de alias (inglés, jerga, variantes o nombres compuestos) -> nombre limpio en español.
 * Las claves deben estar en minúsculas y sin tildes.
 */
const EXACT_BREED_ALIASES: Record<string, string> = {
  // Cruzas populares con nombre comercial en inglés
  shepadoodle: 'Cruza de Ovejero Alemán y Caniche',
  goldendoodle: 'Cruza de Golden Retriever y Caniche',
  labradoodle: 'Cruza de Labrador Retriever y Caniche',
  cockapoo: 'Cruza de Cocker Spaniel y Caniche',
  maltipoo: 'Cruza de Bichón Maltés y Caniche',
  cavapoo: 'Cruza de Cavalier King Charles y Caniche',
  pomsky: 'Cruza de Pomerania y Husky Siberiano',
  puggle: 'Cruza de Pug y Beagle',
  schnoodle: 'Cruza de Schnauzer y Caniche',
  yorkipoo: 'Cruza de Yorkshire Terrier y Caniche',
  bernese_doodle: 'Cruza de Boyero de Berna y Caniche',
  bernedoodle: 'Cruza de Boyero de Berna y Caniche',
  aussiedoodle: 'Cruza de Pastor Australiano y Caniche',
  chiweenie: 'Cruza de Chihuahua y Salchicha',
  morkie: 'Cruza de Bichón Maltés y Yorkshire Terrier',
  chug: 'Cruza de Chihuahua y Pug',

  // Perros — nombres en español claros y naturales
  'german shepherd': 'Ovejero Alemán',
  'german shepherd dog': 'Ovejero Alemán',
  'pastor aleman': 'Ovejero Alemán',
  'ovejero aleman': 'Ovejero Alemán',
  ovejero: 'Ovejero Alemán',
  alsatian: 'Ovejero Alemán',

  poodle: 'Caniche',
  'standard poodle': 'Caniche Estándar',
  'caniche estandar': 'Caniche Estándar',
  'miniature poodle': 'Caniche Mini',
  'caniche mini': 'Caniche Mini',
  'caniche miniatura': 'Caniche Mini',
  'toy poodle': 'Caniche Toy',
  'caniche toy': 'Caniche Toy',
  caniche: 'Caniche',

  'bernese mountain dog': 'Boyero de Berna',
  'boyero de berna': 'Boyero de Berna',
  bernese: 'Boyero de Berna',

  'golden retriever': 'Golden Retriever',
  golden: 'Golden Retriever',

  'labrador retriever': 'Labrador Retriever',
  labrador: 'Labrador Retriever',
  lab: 'Labrador Retriever',

  'pembroke welsh corgi': 'Corgi Galés de Pembroke',
  'welsh corgi pembroke': 'Corgi Galés de Pembroke',
  'cardigan welsh corgi': 'Corgi Galés de Cardigan',
  'welsh corgi cardigan': 'Corgi Galés de Cardigan',
  'welsh corgi': 'Corgi Galés',
  corgi: 'Corgi Galés',

  dachshund: 'Salchicha (Dachshund)',
  teckel: 'Salchicha (Dachshund)',
  'perro salchicha': 'Salchicha (Dachshund)',
  salchicha: 'Salchicha (Dachshund)',
  'miniature dachshund': 'Salchicha Mini',

  'french bulldog': 'Bulldog Francés',
  frenchie: 'Bulldog Francés',
  'bulldog frances': 'Bulldog Francés',
  'english bulldog': 'Bulldog Inglés',
  'british bulldog': 'Bulldog Inglés',
  'bulldog ingles': 'Bulldog Inglés',
  bulldog: 'Bulldog',

  'siberian husky': 'Husky Siberiano',
  husky: 'Husky Siberiano',
  'alaskan malamute': 'Malamute de Alaska',
  malamute: 'Malamute de Alaska',
  samoyed: 'Samoyedo',
  samoyedo: 'Samoyedo',

  'border collie': 'Border Collie',
  'rough collie': 'Collie de Pelo Largo',
  collie: 'Border Collie',
  'australian shepherd': 'Pastor Australiano',
  'pastor australiano': 'Pastor Australiano',
  'belgian malinois': 'Pastor Belga Malinois',
  malinois: 'Pastor Belga Malinois',
  'shetland sheepdog': 'Pastor de Shetland',
  'old english sheepdog': 'Bobtail',
  bobtail: 'Bobtail',
  'white swiss shepherd': 'Ovejero Blanco Suizo',
  'pastor blanco suizo': 'Ovejero Blanco Suizo',

  boxer: 'Bóxer',
  doberman: 'Dóberman',
  dobermann: 'Dóberman',
  'doberman pinscher': 'Dóberman',
  rottweiler: 'Rottweiler',
  beagle: 'Beagle',
  'basset hound': 'Basset Hound',
  bloodhound: 'Sabueso de San Huberto',
  'english pointer': 'Pointer Inglés',
  pointer: 'Pointer Inglés',
  'german shorthaired pointer': 'Braco Alemán',
  weimaraner: 'Braco de Weimar',
  vizsla: 'Braco Húngaro',
  'irish setter': 'Setter Irlandés',
  'english setter': 'Setter Inglés',

  'yorkshire terrier': 'Yorkshire Terrier',
  yorkshire: 'Yorkshire Terrier',
  yorkie: 'Yorkshire Terrier',
  'jack russell terrier': 'Jack Russell Terrier',
  'jack russell': 'Jack Russell Terrier',
  'parson russell terrier': 'Parson Russell Terrier',
  'fox terrier': 'Fox Terrier',
  'bull terrier': 'Bull Terrier',
  'west highland white terrier': 'West Highland Terrier',
  westie: 'West Highland Terrier',
  'scottish terrier': 'Terrier Escocés',
  'boston terrier': 'Boston Terrier',
  'american pit bull terrier': 'Pit Bull Terrier',
  pitbull: 'Pit Bull Terrier',
  'pit bull': 'Pit Bull Terrier',
  'american staffordshire terrier': 'Staffordshire Terrier Americano',
  amstaff: 'Staffordshire Terrier Americano',
  'staffordshire bull terrier': 'Staffordshire Bull Terrier',
  'american bully': 'American Bully',

  'shih tzu': 'Shih Tzu',
  'lhasa apso': 'Lhasa Apso',
  'bichon frise': 'Bichón Frisé',
  maltese: 'Bichón Maltés',
  maltes: 'Bichón Maltés',
  'bichon maltes': 'Bichón Maltés',
  chihuahua: 'Chihuahua',
  pomeranian: 'Pomerania',
  pomerania: 'Pomerania',
  pug: 'Pug',
  carlino: 'Pug',
  pekingese: 'Pequinés',
  pequines: 'Pequinés',
  papillon: 'Papillón',
  'miniature pinscher': 'Pinscher Miniatura',
  'pinscher miniatura': 'Pinscher Miniatura',
  'cavalier king charles spaniel': 'Cavalier King Charles',
  'cavalier king charles': 'Cavalier King Charles',
  'english cocker spaniel': 'Cocker Spaniel Inglés',
  'american cocker spaniel': 'Cocker Spaniel Americano',
  'cocker spaniel': 'Cocker Spaniel',
  cocker: 'Cocker Spaniel',
  'english springer spaniel': 'Springer Spaniel Inglés',

  'schnauzer': 'Schnauzer',
  'miniature schnauzer': 'Schnauzer Miniatura',
  'standard schnauzer': 'Schnauzer Estándar',
  'giant schnauzer': 'Schnauzer Gigante',

  'great dane': 'Gran Danés',
  'dogo aleman': 'Gran Danés',
  'gran danes': 'Gran Danés',
  'dogo argentino': 'Dogo Argentino',
  'cane corso': 'Cane Corso',
  'neapolitan mastiff': 'Mastín Napolitano',
  mastiff: 'Mastín Inglés',
  'saint bernard': 'San Bernardo',
  'san bernardo': 'San Bernardo',
  'newfoundland': 'Terranova',
  terranova: 'Terranova',
  'great pyrenees': 'Gran Pirineo',
  'chow chow': 'Chow Chow',
  'shar pei': 'Shar Pei',
  'akita inu': 'Akita Inu',
  akita: 'Akita Inu',
  'shiba inu': 'Shiba Inu',
  shiba: 'Shiba Inu',
  'basenji': 'Basenji',
  dalmatian: 'Dálmata',
  dalmata: 'Dálmata',
  'rhodesian ridgeback': 'Crestado Rodesiano',
  greyhound: 'Galgo Inglés',
  'spanish greyhound': 'Galgo Español',
  'galgo espanol': 'Galgo Español',
  galgo: 'Galgo',
  whippet: 'Whippet',
  'italian greyhound': 'Galgo Italiano',
  'afghan hound': 'Leurel Afgano',
  'cimarron uruguayo': 'Cimarrón Uruguayo',
  'perro sin pelo del peru': 'Perro sin Pelo del Perú',
  xoloitzcuintli: 'Xoloitzcuintle',
  'brazilian terrier': 'Terrier Brasileño',
  'fila brasileiro': 'Fila Brasileño',
  'brazilian mastiff': 'Fila Brasileño',

  // Mestizos y etiquetas genéricas
  'mixed breed': 'Mestizo',
  'mixed-breed': 'Mestizo',
  mutt: 'Mestizo',
  mongrel: 'Mestizo',
  criollo: 'Mestizo',
  'mestizo dominante': 'Mestizo',
  'raza pura identificada': 'Raza principal',
  'cruza secundaria': 'Otra raza no definida',
  'cruza secundaria / indeterminada': 'Otra raza no definida',
  'indeterminada': 'Otra raza no definida',
  'especie no identificada': 'No pudimos identificar la raza',
  'falso positivo / confianza insuficiente': 'No pudimos identificar la raza',
  'raza no especificada': 'Raza por confirmar',

  // Gatos
  'domestic shorthair': 'Gato Común Europeo',
  'domestic short hair': 'Gato Común Europeo',
  'european shorthair': 'Gato Común Europeo',
  'gato comun europeo': 'Gato Común Europeo',
  'gato atigrado europeo': 'Gato Común Europeo',
  'gato atigrado': 'Gato Común Europeo',
  'tabby cat': 'Gato Común Europeo',
  tabby: 'Gato Común Europeo',
  'gato comun': 'Gato Común Europeo',
  'domestic longhair': 'Gato de Pelo Largo',
  'domestic long hair': 'Gato de Pelo Largo',
  'siamese': 'Gato Siamés',
  'siamese cat': 'Gato Siamés',
  'siames': 'Gato Siamés',
  'persian': 'Gato Persa',
  'persian cat': 'Gato Persa',
  'persa': 'Gato Persa',
  'maine coon': 'Maine Coon',
  'bengal': 'Gato Bengalí',
  'bengal cat': 'Gato Bengalí',
  'bengali': 'Gato Bengalí',
  'ragdoll': 'Ragdoll',
  'british shorthair': 'Británico de Pelo Corto',
  'american shorthair': 'Americano de Pelo Corto',
  'scottish fold': 'Scottish Fold',
  sphynx: 'Gato Esfinge',
  'russian blue': 'Azul Ruso',
  'norwegian forest cat': 'Bosque de Noruega',
  'birman': 'Sagrado de Birmania',
  'abyssinian': 'Gato Abisinio',
  'exotic shorthair': 'Exótico de Pelo Corto',
  'bombay cat': 'Gato Bombay',
  'calico': 'Gato Calicó',
  'calico cat': 'Gato Calicó',
  tuxedo: 'Gato Bicolor',
  'tuxedo cat': 'Gato Bicolor',

  // Caballos y otros
  arabian: 'Caballo Árabe',
  'arabian horse': 'Caballo Árabe',
  'caballo arabe': 'Caballo Árabe',
  'caballo criollo': 'Caballo Criollo',
  'quarter horse': 'Cuarto de Milla',
  'american quarter horse': 'Cuarto de Milla',
  'cuarto de milla': 'Cuarto de Milla',
  thoroughbred: 'Pura Sangre Inglés',
  'pura sangre ingles': 'Pura Sangre Inglés',
  friesian: 'Caballo Frisón',
  'friesian horse': 'Caballo Frisón',
  andalusian: 'Pura Raza Española',
  'pura raza espanola': 'Pura Raza Española',
  appaloosa: 'Caballo Appaloosa',
  mustang: 'Caballo Mustang',
  percheron: 'Caballo Percherón',
  clydesdale: 'Caballo Clydesdale',
  'shetland pony': 'Poni Shetland',
  pony: 'Poni',
  poni: 'Poni'
};

/**
 * Normaliza un término individual de raza (sin separadores de cruza).
 */
function normalizeSingleBreed(raw: string): string {
  let cleaned = raw
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/^(raza|especie|posible|probable|aparente|predominio de)\s*:\s*/i, '')
    .replace(/^(posible|probable)\s+/i, '');

  if (!cleaned) return '';

  const key = stripAccents(cleaned);
  if (EXACT_BREED_ALIASES[key]) {
    return EXACT_BREED_ALIASES[key];
  }

  // Quitar paréntesis redundantes en inglés ej: "Boyero de Berna (Bernese Mountain Dog)"
  // Conserva "(Dachshund)" cuando aporta claridad junto a "Salchicha".
  const parenMatch = cleaned.match(/^([^()]+?)\s*\(([^()]+)\)$/);
  if (parenMatch) {
    const mainPart = parenMatch[1].trim();
    const insidePart = parenMatch[2].trim();
    const mainKey = stripAccents(mainPart);
    const insideKey = stripAccents(insidePart);

    if (EXACT_BREED_ALIASES[mainKey]) {
      return EXACT_BREED_ALIASES[mainKey];
    }
    if (EXACT_BREED_ALIASES[insideKey]) {
      return EXACT_BREED_ALIASES[insideKey];
    }
    // Si la parte de afuera ya está en español y la de adentro parece solo traducción inglesa, usar la de afuera.
    if (mainPart.length >= 3) {
      cleaned = mainPart;
    }
  }

  const finalKey = stripAccents(cleaned);
  if (EXACT_BREED_ALIASES[finalKey]) {
    return EXACT_BREED_ALIASES[finalKey];
  }

  // Correcciones puntuales de tildes comunes en nombres en español
  cleaned = cleaned
    .replace(/\baleman\b/gi, 'Alemán')
    .replace(/\bfrances\b/gi, 'Francés')
    .replace(/\bingles\b/gi, 'Inglés')
    .replace(/\bgales\b/gi, 'Galés')
    .replace(/\bespanol\b/gi, 'Español')
    .replace(/\bmaltes\b/gi, 'Maltés')
    .replace(/\bpequines\b/gi, 'Pequinés')
    .replace(/\bportugues\b/gi, 'Portugués')
    .replace(/\bbelga\b/gi, 'Belga')
    .replace(/\bdoberman\b/gi, 'Dóberman')
    .replace(/\bboxer\b/gi, 'Bóxer')
    .replace(/\bfrise\b/gi, 'Frisé')
    .replace(/\bbichon\b/gi, 'Bichón')
    .replace(/\bestandar\b/gi, 'Estándar')
    .replace(/\bsiames\b/gi, 'Siamés')
    .replace(/\bbengali\b/gi, 'Bengalí')
    .replace(/\barabe\b/gi, 'Árabe')
    .replace(/\bfrison\b/gi, 'Frisón')
    .replace(/\bpercheron\b/gi, 'Percherón');

  // Si vino todo en minúsculas o mayúsculas, aplicar Capitalización Natural
  const lettersOnly = cleaned.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g, '');
  if (lettersOnly && (cleaned === cleaned.toLowerCase() || cleaned === cleaned.toUpperCase())) {
    const lowercaseWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'con', 'sin']);
    cleaned = cleaned
      .toLowerCase()
      .split(' ')
      .map((word, index) => {
        if (!word) return word;
        if (index > 0 && lowercaseWords.has(word)) return word;
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');
  }

  return cleaned;
}

/**
 * Normaliza cualquier nombre de raza (pura o cruza) al formato limpio de ApacheID.
 * Ejemplos:
 * - "Cruza: German Shepherd x Poodle" -> "Cruza de Ovejero Alemán y Caniche"
 * - "Ovejero cruza Caniche (Shepadoodle)" -> "Cruza de Ovejero Alemán y Caniche"
 * - "Boyero de Berna (Bernese Mountain Dog)" -> "Boyero de Berna"
 * - "Domestic Shorthair / Tabby" -> "Gato Común Europeo"
 */
export function normalizeBreedName(
  raw: string,
  options?: { isMixed?: boolean; forBreakdown?: boolean }
): string {
  if (!raw || !raw.trim()) {
    return options?.forBreakdown ? 'Otra raza no definida' : 'Raza por confirmar';
  }

  const trimmed = raw.trim().replace(/\s+/g, ' ');
  const key = stripAccents(trimmed);

  // Casos especiales de no-detección / error
  if (
    key.includes('falso positivo') ||
    key.includes('confianza insuficiente') ||
    key.includes('no pudimos identificar')
  ) {
    return 'No pudimos identificar la raza';
  }
  if (key.includes('no detectamos una mascota') || key.includes('no es un animal')) {
    return 'No detectamos una mascota';
  }

  // Coincidencia exacta directa (incluye Shepadoodle, Goldendoodle, etc.)
  if (EXACT_BREED_ALIASES[key]) {
    const mapped = EXACT_BREED_ALIASES[key];
    if (options?.forBreakdown && mapped.startsWith('Cruza de ')) {
      return mapped.replace(/^Cruza de /, '');
    }
    return mapped;
  }

  // Quitar prefijos como "Cruza:" o "Mestizo de" o "Cruce entre"
  let body = trimmed
    .replace(/^(cruza|cruce|mezcla|mix)\s*:\s*/i, '')
    .replace(/^(cruza|cruce|mezcla)\s+(de|entre)\s+/i, '')
    .replace(/^mestizo\s+(de|con rasgos de)\s+/i, '');

  const hadCrossSuffix = /\s+(cruza|cruce|mezcla|mix)$/i.test(body);
  body = body.replace(/\s+(cruza|cruce|mezcla|mix)$/i, '').trim();

  const hadCrossPrefix = body !== trimmed || hadCrossSuffix;

  // Quitar un alias en inglés entre paréntesis al final de una cruza ej: "Ovejero cruza Caniche (Shepadoodle)"
  const trailingCrossAlias = body.match(/^(.+?)\s*\(([A-Za-z\s-]+)\)$/);
  if (trailingCrossAlias) {
    const insideKey = stripAccents(trailingCrossAlias[2]);
    if (EXACT_BREED_ALIASES[insideKey]?.startsWith('Cruza de ')) {
      body = trailingCrossAlias[1].trim();
    }
  }

  // Si es una cruza escrita con separadores ("x", "/", "cruza", "y")
  const splitParts = body
    .split(/\s+(?:x|X|\/|cruza(?:\s+con)?|cruce(?:\s+con)?|y)\s+/)
    .map((p) => normalizeSingleBreed(p))
    .filter((p) => p && p !== 'Mestizo');

  // Si había "/" pegado sin espacios (ej. "Golden/Labrador")
  const finalParts =
    splitParts.length >= 2
      ? splitParts
      : body.includes('/')
        ? body
            .split('/')
            .map((p) => normalizeSingleBreed(p))
            .filter((p) => p && p !== 'Mestizo')
        : splitParts;

  // Deduplicar preservando orden (ej. "Domestic Shorthair / Tabby" -> ["Gato Común Europeo"])
  const uniqueParts = Array.from(new Set(finalParts));

  if (uniqueParts.length === 1) {
    const single = uniqueParts[0];
    if (options?.forBreakdown) return single;
    if ((hadCrossPrefix || options?.isMixed) && single !== 'Mestizo' && !single.startsWith('Cruza de ')) {
      return `Cruza de ${single}`;
    }
    return single;
  }

  if (uniqueParts.length >= 2) {
    if (options?.forBreakdown) {
      return uniqueParts[0];
    }
    if (uniqueParts.length === 2) {
      return `Cruza de ${uniqueParts[0]} y ${uniqueParts[1]}`;
    }
    const last = uniqueParts[uniqueParts.length - 1];
    return `Cruza de ${uniqueParts.slice(0, -1).join(', ')} y ${last}`;
  }

  const fallback = normalizeSingleBreed(body);
  return fallback || (options?.forBreakdown ? 'Otra raza no definida' : 'Mestizo');
}

/**
 * Normaliza los elementos de lineage_breakdown y evita duplicados o nombres técnicos.
 */
export function normalizeLineageBreakdown(
  items: LineageBreakdownItemInput[] | undefined,
  mainBreed: string,
  isMixed: boolean
): Array<{
  breed: string;
  percentage: number;
  observable_traits?: string;
  photoUrl?: string;
  origin?: string;
}> {
  if (!Array.isArray(items) || items.length === 0) {
    if (isMixed) {
      const cleanedParts = mainBreed
        .replace(/^Cruza de\s+/i, '')
        .split(/\s+y\s+|,\s*/)
        .map((p) => normalizeSingleBreed(p))
        .filter((p) => p && p !== 'Mestizo');

      if (cleanedParts.length >= 2) {
        return [
          { breed: cleanedParts[0], percentage: 55, observable_traits: 'Rasgos faciales y contextura general' },
          { breed: cleanedParts[1], percentage: 45, observable_traits: 'Tipo de pelaje y proporciones del cuerpo' }
        ];
      }
      return [
        { breed: normalizeBreedName(mainBreed, { forBreakdown: true }), percentage: 65, observable_traits: 'Rasgos más visibles en cara y pelaje' },
        { breed: 'Otra raza no definida', percentage: 35, observable_traits: 'Características mezcladas en cuerpo y porte' }
      ];
    }

    return [
      {
        breed: normalizeBreedName(mainBreed, { forBreakdown: true }),
        percentage: 100,
        observable_traits: 'Rasgos típicos de esta raza'
      }
    ];
  }

  let total = 0;
  const normalized = items.map((item) => {
    const pct = Math.max(1, Math.min(100, Math.round(Number(item.percentage) || 0)));
    total += pct;
    const rawName = String(item.breed || '').trim();
    const cleanedName = normalizeBreedName(rawName, { forBreakdown: true });
    return {
      breed: cleanedName === 'Mestizo' ? 'Otra raza no definida' : cleanedName,
      percentage: pct,
      observable_traits: item.observable_traits ? String(item.observable_traits).trim() : undefined,
      photoUrl: item.photoUrl,
      origin: item.origin
    };
  });

  if (total > 0 && total !== 100 && normalized.length > 0) {
    const diff = 100 - total;
    normalized[0].percentage = Math.max(1, normalized[0].percentage + diff);
  }

  return normalized;
}
