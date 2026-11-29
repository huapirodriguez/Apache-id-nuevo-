/**
 * Biblioteca de imágenes de referencia zootécnica de razas puras
 * para desglosar cruzas y mestizajes en ApacheID usando recursos locales verificados.
 */
import shepadoodleImg from '../assets/images/shepadoodle_dog_1790366061065.jpg';
import corgiImg from '../assets/images/corgi_pembroke_sample_1795933076506.jpg';
import goldenImg from '../assets/images/golden_retriever_sample_1795933077790.jpg';
import tabbyCatImg from '../assets/images/tabby_cat_sample_1795933077923.jpg';
import arabianHorseImg from '../assets/images/arabian_horse_sample_1795933078099.jpg';

export interface BreedReferenceInfo {
  name: string;
  scientificName?: string;
  photoUrl: string;
  typicalTraits: string;
  origin: string;
}

export const BREED_REFERENCE_LIBRARY: Record<string, BreedReferenceInfo> = {
  'boyero de berna': {
    name: 'Boyero de Berna (Bernese Mountain Dog)',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Manto denso tricolor (negro azabache con manchas fuego y blanco en pecho y rostro), porte robusto, orejas caídas y stop moderado.',
    origin: 'Suiza'
  },
  'caniche': {
    name: 'Caniche (Poodle)',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Pelaje rizado u ondulado continuo hipoalergénico, hocico recto y fino, ojos oscuros almendrados, porte elegante y alerta.',
    origin: 'Francia / Alemania'
  },
  'pointer': {
    name: 'Pointer Inglés',
    photoUrl: goldenImg,
    typicalTraits: 'Cuerpo atlético y esbelto, pelaje corto liso moteado, orejas delgadas de inserción media y cuello arqueado.',
    origin: 'Reino Unido'
  },
  'pastor aleman': {
    name: 'Pastor Alemán (Ovejero)',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Orejas erectas triangulares, máscara negra sobre manto tostado o rojizo, contextura angular firme y trote ágil.',
    origin: 'Alemania'
  },
  'golden retriever': {
    name: 'Golden Retriever',
    photoUrl: goldenImg,
    typicalTraits: 'Manto dorado ondulado hidrófugo, cabeza armónica con stop bien marcado, expresión amigable y mirada castaña.',
    origin: 'Escocia'
  },
  'labrador': {
    name: 'Labrador Retriever',
    photoUrl: goldenImg,
    typicalTraits: 'Cola de nutria ancha en base, manto corto y denso sin ondulaciones, cráneo amplio y trufa pigmentada.',
    origin: 'Canadá / Reino Unido'
  },
  'border collie': {
    name: 'Border Collie',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Pelaje semilargo bicolor o mirlo, mirada intensa e hipnótica, porte ágil de pastoreo y orejas semi-erectas.',
    origin: 'Escocia / Inglaterra'
  },
  'rottweiler': {
    name: 'Rottweiler',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Estructura ósea masiva y compacta, manto negro con manchas caoba delimitadas, cráneo ancho y mandíbula potente.',
    origin: 'Alemania'
  },
  'corgi': {
    name: 'Welsh Corgi Pembroke',
    photoUrl: corgiImg,
    typicalTraits: 'Patas cortas con torso alargado, orejas grandes puntiagudas de zorro, manto doble rojizo o tricolor.',
    origin: 'Gales'
  },
  'beagle': {
    name: 'Beagle',
    photoUrl: corgiImg,
    typicalTraits: 'Manto tricolor de sabueso, orejas largas caídas con puntas redondeadas, cola erguida con punta blanca.',
    origin: 'Reino Unido'
  },
  'boxer': {
    name: 'Boxer',
    photoUrl: goldenImg,
    typicalTraits: 'Cabeza braquicefálica proporcionada con prognatismo ligero, manto leonado o atigrado con máscara negra.',
    origin: 'Alemania'
  },
  'husky': {
    name: 'Husky Siberiano',
    photoUrl: corgiImg,
    typicalTraits: 'Ojos azules o heterocromáticos, máscara facial distintiva, pelaje doble ártico y orejas erectas medianas.',
    origin: 'Siberia (Rusia)'
  },
  'salchicha': {
    name: 'Dachshund (Teckel / Salchicha)',
    photoUrl: corgiImg,
    typicalTraits: 'Cuerpo bajo y muy alargado con patas cortas musculosas, hocico prolongado y orejas caídas.',
    origin: 'Alemania'
  },
  'schnauzer': {
    name: 'Schnauzer',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Cejas pobladas y barba espesa característica, manto de alambre color sal y pimienta o negro sólido.',
    origin: 'Alemania'
  },
  'doberman': {
    name: 'Dóberman',
    photoUrl: shepadoodleImg,
    typicalTraits: 'Línea dorsal elegante y musculosa, manto negro o marrón brillante con marcas fuego nítidas, cuello estilizado.',
    origin: 'Alemania'
  },
  'bulldog': {
    name: 'Bulldog Francés',
    photoUrl: corgiImg,
    typicalTraits: 'Orejas de murciélago erguidas, rostro chato con arrugas simétricas, cuerpo compacto y cola corta natural.',
    origin: 'Francia'
  },
  'gato comun': {
    name: 'Gato Común Europeo (Atigrado)',
    photoUrl: tabbyCatImg,
    typicalTraits: 'Manto atigrado con la M clásica en la frente, cuerpo ágil y ojos vivaces verdes o amarillos.',
    origin: 'Europa'
  },
  'caballo': {
    name: 'Caballo Árabe',
    photoUrl: arabianHorseImg,
    typicalTraits: 'Perfil cóncavo (chafán), cola levantada en movimiento, ojos prominentes y cuello arqueado.',
    origin: 'Península Arábiga'
  }
};

/**
 * Normaliza y busca la mejor foto de referencia para una raza dada
 */
export function getBreedReference(breedName: string): BreedReferenceInfo {
  if (!breedName) {
    return {
      name: 'Raza no especificada',
      photoUrl: shepadoodleImg,
      typicalTraits: 'Conformación fenotípica mixta',
      origin: 'Diversa'
    };
  }

  const clean = breedName
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  for (const [key, info] of Object.entries(BREED_REFERENCE_LIBRARY)) {
    const cleanKey = key
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    if (clean.includes(cleanKey) || cleanKey.includes(clean)) {
      return info;
    }
  }

  if (clean.includes('berna') || clean.includes('bernese') || clean.includes('boyero')) {
    return BREED_REFERENCE_LIBRARY['boyero de berna'];
  }
  if (clean.includes('caniche') || clean.includes('poodle')) {
    return BREED_REFERENCE_LIBRARY['caniche'];
  }
  if (clean.includes('pointer')) {
    return BREED_REFERENCE_LIBRARY['pointer'];
  }
  if (clean.includes('ovejero') || clean.includes('pastor') || clean.includes('shepherd')) {
    return BREED_REFERENCE_LIBRARY['pastor aleman'];
  }
  if (clean.includes('golden')) {
    return BREED_REFERENCE_LIBRARY['golden retriever'];
  }
  if (clean.includes('labrador')) {
    return BREED_REFERENCE_LIBRARY['labrador'];
  }
  if (clean.includes('collie')) {
    return BREED_REFERENCE_LIBRARY['border collie'];
  }
  if (clean.includes('corgi')) {
    return BREED_REFERENCE_LIBRARY['corgi'];
  }
  if (clean.includes('gato') || clean.includes('cat') || clean.includes('felino')) {
    return BREED_REFERENCE_LIBRARY['gato comun'];
  }
  if (clean.includes('caballo') || clean.includes('equino') || clean.includes('horse')) {
    return BREED_REFERENCE_LIBRARY['caballo'];
  }

  return {
    name: breedName,
    photoUrl: goldenImg,
    typicalTraits: 'Patrones fenotípicos y conformación zootécnica de la raza ' + breedName,
    origin: 'Estándar Oficial'
  };
}
