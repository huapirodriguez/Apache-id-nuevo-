/**
 * Biblioteca de imágenes y descripciones amigables de razas para ApacheID.
 */
import shepadoodleImg from '../assets/images/shepadoodle_dog_1790366061065.jpg';
import corgiImg from '../assets/images/corgi_pembroke_sample_1795933076506.jpg';
import goldenImg from '../assets/images/golden_retriever_sample_1795933077790.jpg';
import tabbyCatImg from '../assets/images/tabby_cat_sample_1795933077923.jpg';
import arabianHorseImg from '../assets/images/arabian_horse_sample_1795933078099.jpg';
import { normalizeBreedName } from './breedNames.ts';

export interface BreedReferenceInfo {
  name: string;
  scientificName?: string;
  photoUrl: string;
  typicalTraits: string;
  origin: string;
}

export const BREED_REFERENCE_LIBRARY: Record<string, BreedReferenceInfo> = {
  'boyero de berna': {
    name: 'Boyero de Berna',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Pelaje largo tricolor (negro, blanco y tonos fuego), contextura fuerte y orejas caídas.',
    origin: 'Suiza'
  },
  caniche: {
    name: 'Caniche',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Pelaje rizado y suave que casi no se cae, hocico fino, ojos oscuros y porte elegante.',
    origin: 'Francia / Alemania'
  },
  'pointer ingles': {
    name: 'Pointer Inglés',
    photoUrl: goldenImg,
    typicalTraits: 'Cuerpo atlético y ágil, pelaje corto liso con manchas, orejas finas y cuello largo.',
    origin: 'Reino Unido'
  },
  'ovejero aleman': {
    name: 'Ovejero Alemán',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Orejas paradas triangulares, máscara oscura en el hocico, cuerpo firme y gran agilidad.',
    origin: 'Alemania'
  },
  'golden retriever': {
    name: 'Golden Retriever',
    photoUrl: goldenImg,
    typicalTraits: 'Pelaje dorado ondulado, expresión dulce, cabeza armónica y mirada cálida.',
    origin: 'Escocia'
  },
  'labrador retriever': {
    name: 'Labrador Retriever',
    photoUrl: goldenImg,
    typicalTraits: 'Pelaje corto y denso, cola gruesa y fuerte, cabeza ancha y expresión muy amigable.',
    origin: 'Canadá / Reino Unido'
  },
  'border collie': {
    name: 'Border Collie',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Pelaje medio bicolor o marmolado, mirada atenta, cuerpo ágil y orejas semierectas.',
    origin: 'Escocia / Inglaterra'
  },
  rottweiler: {
    name: 'Rottweiler',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Cuerpo robusto y compacto, pelaje negro con marcas color fuego bien definidas.',
    origin: 'Alemania'
  },
  'corgi gales': {
    name: 'Corgi Galés de Pembroke',
    photoUrl: corgiImg,
    typicalTraits: 'Patas cortas y cuerpo alargado, orejas grandes paradas y pelaje doble rojizo o tricolor.',
    origin: 'Gales'
  },
  beagle: {
    name: 'Beagle',
    photoUrl: corgiImg,
    typicalTraits: 'Pelaje tricolor corto, orejas largas y caídas, cola alegre con la punta blanca.',
    origin: 'Reino Unido'
  },
  boxer: {
    name: 'Bóxer',
    photoUrl: goldenImg,
    typicalTraits: 'Hocico corto y fuerte, cuerpo musculoso, pelaje leonado o atigrado con máscara oscura.',
    origin: 'Alemania'
  },
  'husky siberiano': {
    name: 'Husky Siberiano',
    photoUrl: corgiImg,
    typicalTraits: 'Pelaje doble espeso, máscara facial marcada, orejas paradas y ojos claros o de distinto color.',
    origin: 'Siberia'
  },
  salchicha: {
    name: 'Salchicha (Dachshund)',
    photoUrl: corgiImg,
    typicalTraits: 'Cuerpo largo y bajo con patas cortas, hocico alargado y orejas caídas.',
    origin: 'Alemania'
  },
  schnauzer: {
    name: 'Schnauzer',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Cejas y barba características, pelaje áspero sal y pimienta, negro o blanco.',
    origin: 'Alemania'
  },
  doberman: {
    name: 'Dóberman',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Figura estilizada y musculosa, pelaje corto brillante negro o marrón con marcas fuego.',
    origin: 'Alemania'
  },
  'bulldog frances': {
    name: 'Bulldog Francés',
    photoUrl: corgiImg,
    typicalTraits: 'Orejas grandes paradas, carita chata con arrugas suaves y cuerpo compacto.',
    origin: 'Francia'
  },
  'cocker spaniel': {
    name: 'Cocker Spaniel',
    photoUrl: goldenImg,
    typicalTraits: 'Orejas largas con flecos de pelo sedoso, mirada dulce y tamaño mediano.',
    origin: 'Reino Unido'
  },
  'yorkshire terrier': {
    name: 'Yorkshire Terrier',
    photoUrl: corgiImg,
    typicalTraits: 'Tamaño pequeño, pelo largo sedoso en tonos acero y dorado, orejas pequeñas paradas.',
    origin: 'Inglaterra'
  },
  'shih tzu': {
    name: 'Shih Tzu',
    photoUrl: corgiImg,
    typicalTraits: 'Pelaje largo y abundante, hocico corto y porte alegre de compañía.',
    origin: 'Tíbet / China'
  },
  pug: {
    name: 'Pug',
    photoUrl: corgiImg,
    typicalTraits: 'Cuerpo compacto, cara chata con pliegues, ojos grandes redondos y cola enroscada.',
    origin: 'China'
  },
  chihuahua: {
    name: 'Chihuahua',
    photoUrl: corgiImg,
    typicalTraits: 'Tamaño muy pequeño, cabeza redondeada, ojos expresivos y orejas grandes.',
    origin: 'México'
  },
  'pit bull terrier': {
    name: 'Pit Bull Terrier',
    photoUrl: goldenImg,
    typicalTraits: 'Cuerpo atlético y musculoso, pelaje corto brillante y cabeza ancha.',
    origin: 'Reino Unido / EE. UU.'
  },
  'dogo argentino': {
    name: 'Dogo Argentino',
    photoUrl: goldenImg,
    typicalTraits: 'Pelaje corto blanco puro, porte fuerte y musculoso, gran agilidad.',
    origin: 'Argentina'
  },
  'galgo': {
    name: 'Galgo',
    photoUrl: goldenImg,
    typicalTraits: 'Cuerpo muy esbelto y aerodinámico, patas largas y hocico fino.',
    origin: 'España / Reino Unido'
  },
  'gato comun europeo': {
    name: 'Gato Común Europeo',
    photoUrl: tabbyCatImg,
    typicalTraits: 'Pelaje corto (a menudo atigrado con una “M” en la frente), cuerpo ágil y ojos expresivos.',
    origin: 'Europa'
  },
  'gato siames': {
    name: 'Gato Siamés',
    photoUrl: tabbyCatImg,
    typicalTraits: 'Pelaje claro con cara, orejas, patas y cola oscuras, y ojos azules intensos.',
    origin: 'Tailandia'
  },
  'gato persa': {
    name: 'Gato Persa',
    photoUrl: tabbyCatImg,
    typicalTraits: 'Pelaje largo y esponjoso, cara redondeada y carácter tranquilo.',
    origin: 'Irán (Persia)'
  },
  'maine coon': {
    name: 'Maine Coon',
    photoUrl: tabbyCatImg,
    typicalTraits: 'Tamaño grande, cola muy tupida y mechones de pelo en las puntas de las orejas.',
    origin: 'EE. UU.'
  },
  'caballo arabe': {
    name: 'Caballo Árabe',
    photoUrl: arabianHorseImg,
    typicalTraits: 'Perfil levemente curvado, cuello arqueado, ojos grandes y porte elegante.',
    origin: 'Península Arábiga'
  },
  'caballo criollo': {
    name: 'Caballo Criollo',
    photoUrl: arabianHorseImg,
    typicalTraits: 'Cuerpo resistente y proporcionado, gran aguante y adaptación al campo.',
    origin: 'Sudamérica'
  }
};

/**
 * Busca la mejor ficha de referencia para un nombre de raza dado.
 */
export function getBreedReference(breedName: string): BreedReferenceInfo {
  const normalized = normalizeBreedName(breedName, { forBreakdown: true });
  if (!breedName || normalized === 'Raza por confirmar') {
    return {
      name: 'Raza por confirmar',
      photoUrl: shepadoodleImg,
      typicalTraits: 'Rasgos mezclados de distintas razas.',
      origin: 'Diverso'
    };
  }

  const clean = normalized
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  for (const [key, info] of Object.entries(BREED_REFERENCE_LIBRARY)) {
    if (clean.includes(key) || key.includes(clean)) {
      return info;
    }
  }

  if (clean.includes('berna') || clean.includes('bernese') || clean.includes('boyero')) {
    return BREED_REFERENCE_LIBRARY['boyero de berna'];
  }
  if (clean.includes('caniche') || clean.includes('poodle')) {
    return BREED_REFERENCE_LIBRARY.caniche;
  }
  if (clean.includes('pointer')) {
    return BREED_REFERENCE_LIBRARY['pointer ingles'];
  }
  if (clean.includes('ovejero') || clean.includes('pastor') || clean.includes('shepherd')) {
    return BREED_REFERENCE_LIBRARY['ovejero aleman'];
  }
  if (clean.includes('golden')) {
    return BREED_REFERENCE_LIBRARY['golden retriever'];
  }
  if (clean.includes('labrador')) {
    return BREED_REFERENCE_LIBRARY['labrador retriever'];
  }
  if (clean.includes('collie')) {
    return BREED_REFERENCE_LIBRARY['border collie'];
  }
  if (clean.includes('corgi')) {
    return BREED_REFERENCE_LIBRARY['corgi gales'];
  }
  if (clean.includes('salchicha') || clean.includes('dachshund') || clean.includes('teckel')) {
    return BREED_REFERENCE_LIBRARY.salchicha;
  }
  if (clean.includes('siames')) {
    return BREED_REFERENCE_LIBRARY['gato siames'];
  }
  if (clean.includes('persa')) {
    return BREED_REFERENCE_LIBRARY['gato persa'];
  }
  if (clean.includes('gato') || clean.includes('cat') || clean.includes('felino')) {
    return BREED_REFERENCE_LIBRARY['gato comun europeo'];
  }
  if (clean.includes('criollo') && clean.includes('caballo')) {
    return BREED_REFERENCE_LIBRARY['caballo criollo'];
  }
  if (clean.includes('caballo') || clean.includes('equino') || clean.includes('horse')) {
    return BREED_REFERENCE_LIBRARY['caballo arabe'];
  }

  return {
    name: normalized,
    photoUrl: goldenImg,
    typicalTraits: `Rasgos físicos característicos de ${normalized}.`,
    origin: 'Referencia general'
  };
}
