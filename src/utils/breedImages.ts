/**
 * Biblioteca de imágenes de referencia zootécnica de razas puras
 * para desglosar cruzas y mestizajes en ApacheID.
 */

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
    photoUrl: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Manto denso tricolor (negro azabache con manchas fuego y blanco en pecho y rostro), porte robusto, orejas caídas y stop moderado.',
    origin: 'Suiza'
  },
  'caniche': {
    name: 'Caniche (Poodle)',
    photoUrl: 'https://images.unsplash.com/photo-1576201836106-db1758fd1c97?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Pelaje rizado u ondulado continuo hipoalergénico, hocico recto y fino, ojos oscuros almendrados, porte elegante y alerta.',
    origin: 'Francia / Alemania'
  },
  'pointer': {
    name: 'Pointer Inglés',
    photoUrl: 'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Cuerpo atlético y esbelto, pelaje corto liso moteado, orejas delgadas de inserción media y cuello arqueado.',
    origin: 'Reino Unido'
  },
  'pastor aleman': {
    name: 'Pastor Alemán (Ovejero)',
    photoUrl: 'https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Orejas erectas triangulares, máscara negra sobre manto tostado o rojizo, contextura angular firme y trote ágil.',
    origin: 'Alemania'
  },
  'golden retriever': {
    name: 'Golden Retriever',
    photoUrl: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Manto dorado ondulado hidrófugo, cabeza armónica con stop bien marcado, expresión amigable y mirada castaña.',
    origin: 'Escocia'
  },
  'labrador': {
    name: 'Labrador Retriever',
    photoUrl: 'https://images.unsplash.com/photo-1591769225440-811ad7d6eab2?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Cola de nutria ancha en base, manto corto y denso sin ondulaciones, cráneo amplio y trufa pigmentada.',
    origin: 'Canadá / Reino Unido'
  },
  'border collie': {
    name: 'Border Collie',
    photoUrl: 'https://images.unsplash.com/photo-1503256207526-0d5d80fa2f47?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Pelaje semilargo bicolor o mirlo, mirada intensa e hipnótica, porte ágil de pastoreo y orejas semi-erectas.',
    origin: 'Escocia / Inglaterra'
  },
  'rottweiler': {
    name: 'Rottweiler',
    photoUrl: 'https://images.unsplash.com/photo-1567752881298-894bb81f9379?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Estructura ósea masiva y compacta, manto negro con manchas caoba delimitadas, cráneo ancho y mandíbula potente.',
    origin: 'Alemania'
  },
  'corgi': {
    name: 'Welsh Corgi Pembroke',
    photoUrl: 'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Patas cortas con torso alargado, orejas grandes puntiagudas de zorro, manto doble rojizo o tricolor.',
    origin: 'Gales'
  },
  'beagle': {
    name: 'Beagle',
    photoUrl: 'https://images.unsplash.com/photo-1505628346881-b72b27e84530?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Manto tricolor de sabueso, orejas largas caídas con puntas redondeadas, cola erguida con punta blanca.',
    origin: 'Reino Unido'
  },
  'boxer': {
    name: 'Boxer',
    photoUrl: 'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Cabeza braquicefálica proporcionada con prognatismo ligero, manto leonado o atigrado con máscara negra.',
    origin: 'Alemania'
  },
  'husky': {
    name: 'Husky Siberiano',
    photoUrl: 'https://images.unsplash.com/photo-1605568427561-40dd23c2acea?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Ojos azules o heterocromáticos, máscara facial distintiva, pelaje doble ártico y orejas erectas medianas.',
    origin: 'Siberia (Rusia)'
  },
  'salchicha': {
    name: 'Dachshund (Teckel / Salchicha)',
    photoUrl: 'https://images.unsplash.com/photo-1612195583950-b8fd34c87093?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Cuerpo bajo y muy alargado con patas cortas musculosas, hocico prolongado y orejas caídas.',
    origin: 'Alemania'
  },
  'schnauzer': {
    name: 'Schnauzer',
    photoUrl: 'https://images.unsplash.com/photo-1596492784531-6e6eb5ea9993?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Cejas pobladas y barba espesa característica, manto de alambre color sal y pimienta o negro sólido.',
    origin: 'Alemania'
  },
  'doberman': {
    name: 'Dóberman',
    photoUrl: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Línea dorsal elegante y musculosa, manto negro o marrón brillante con marcas fuego nítidas, cuello estilizado.',
    origin: 'Alemania'
  },
  'bulldog': {
    name: 'Bulldog Francés',
    photoUrl: 'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Orejas de murciélago erguidas, rostro chato con arrugas simétricas, cuerpo compacto y cola corta natural.',
    origin: 'Francia'
  },
  'gato comun': {
    name: 'Gato Común Europeo (Atigrado)',
    photoUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Manto atigrado con la M clásica en la frente, cuerpo ágil y ojos vivaces verdes o amarillos.',
    origin: 'Europa'
  },
  'caballo': {
    name: 'Caballo Árabe',
    photoUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80',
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
      photoUrl: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=600&auto=format&fit=crop&q=80',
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

  // Búsquedas por palabras clave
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

  // Fallback con imagen canina pura de alta calidad
  return {
    name: breedName,
    photoUrl: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&auto=format&fit=crop&q=80',
    typicalTraits: 'Patrones fenotípicos y conformación zootécnica de la raza ' + breedName,
    origin: 'Estándar Oficial'
  };
}
