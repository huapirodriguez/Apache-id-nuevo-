import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { UserRecord } from './authService.ts';

export interface RegisteredAnimalRecord {
  id: string;
  name: string; // Nombre propio asignado por el dueño (ej. "Apache", "Luna")
  ownerId: string;
  ownerName: string;
  ownerEmail: string;
  customOwnershipHash: string; // Hash único e inviolable de titularidad
  visualDnaHash: string;
  breed: string;
  isMixedBreed: boolean;
  lineageSummary?: string;
  lineageBreakdown?: Array<{
    breed: string;
    percentage: number;
    observable_traits?: string;
  }>;
  uniqueMarks?: string[];
  photoUrl: string;
  registeredAt: string;
  notes?: string;
  age?: string;
  weight?: string;
  vaccines?: string;
  microchipId?: string;
  signature: string; // Firma criptográfica generada con la API Key del usuario
  certificateNumber?: string; // Número oficial de titularidad (DNI/1 o DNI/Nombre)
}

const DATA_DIR = path.join(process.cwd(), 'data');
const ANIMALS_FILE = path.join(DATA_DIR, 'registered_animals.json');

function ensureStorage(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(ANIMALS_FILE)) {
      // Seed default demonstration registered animal for the demo operator
      const demoAnimal: RegisteredAnimalRecord = {
        id: 'pet_apache_shepadoodle_01',
        name: 'Apache',
        ownerId: 'usr_operador_nexus',
        ownerName: 'Operador Nexus #01',
        ownerEmail: 'operador@secondbit.io',
        customOwnershipHash: 'APACHE-OWNER-7E9B41F0A8C2D3',
        visualDnaHash: '0x8F4A2B9C7E1D3F05',
        breed: 'Ovejero cruza Caniche (Shepadoodle)',
        isMixedBreed: true,
        lineageSummary: 'Mestizo con predominio fenotípico de Pastor Alemán (Ovejero) en estructura craneal y Caniche estándar en pelaje hipoalergénico.',
        lineageBreakdown: [
          { breed: 'Pastor Alemán (Ovejero)', percentage: 55, observable_traits: 'Estructura craneal mesocéfala y stop moderado' },
          { breed: 'Caniche Estándar (Poodle)', percentage: 45, observable_traits: 'Pelaje ensortijado de doble capa e inserción auricular' }
        ],
        uniqueMarks: [
          'Manto ondulado bicoloreado crema y carbón',
          'Trufa negra pigmentada con queratina densa',
          'Máscara facial simétrica con stop pronunciado'
        ],
        photoUrl: '/assets/images/shepadoodle_dog_1790366061065.jpg',
        registeredAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        notes: 'Ejemplar canino de servicio y rastreo. Animal declarado y protegido bajo protocolo biométrico Second Bit.',
        microchipId: 'SB-CHIP-982000412891',
        signature: 'sig_hmac_7fa89012cd4e56b8912a77'
      };
      fs.writeFileSync(ANIMALS_FILE, JSON.stringify([demoAnimal], null, 2), 'utf-8');
    }
  } catch (err) {
    console.error('Failed to initialize animal storage:', err);
  }
}

export function readRegisteredAnimals(): RegisteredAnimalRecord[] {
  ensureStorage();
  try {
    const raw = fs.readFileSync(ANIMALS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function writeRegisteredAnimals(animals: RegisteredAnimalRecord[]): void {
  ensureStorage();
  fs.writeFileSync(ANIMALS_FILE, JSON.stringify(animals, null, 2), 'utf-8');
}

/**
 * Genera un Hash Criptográfico Único de Titularidad
 * Combina la identidad del dueño, nombre elegido por el dueño, ADN visual y timestamp.
 */
export function generateOwnershipHash(
  ownerId: string,
  petName: string,
  visualDnaHash: string
): string {
  const seed = `${ownerId}:${petName.trim().toUpperCase()}:${visualDnaHash || 'NODNA'}:${Date.now()}:${crypto.randomBytes(4).toString('hex')}`;
  const hex = crypto.createHash('sha256').update(seed).digest('hex').toUpperCase();
  // Formato distintivo y legible de ApacheID
  return `APACHE-OWNER-${hex.slice(0, 16)}`;
}

/**
 * Firma el registro con la API Key del usuario
 */
export function signOwnership(
  userApiKey: string,
  petName: string,
  ownershipHash: string
): string {
  const keyToUse = userApiKey || 'default_sec_nexus_key';
  return (
    'sig_' +
    crypto
      .createHmac('sha256', keyToUse)
      .update(`${petName}:${ownershipHash}`)
      .digest('hex')
      .slice(0, 24)
  );
}

/**
 * Registra un animal a nombre del usuario
 */
export function registerPetOwnership(
  owner: UserRecord,
  payload: {
    name: string;
    photoUrl: string;
    breed: string;
    isMixedBreed?: boolean;
    visualDnaHash?: string;
    lineageSummary?: string;
    lineageBreakdown?: Array<{
      breed: string;
      percentage: number;
      observable_traits?: string;
    }>;
    uniqueMarks?: string[];
    notes?: string;
    age?: string;
    weight?: string;
    vaccines?: string;
    microchipId?: string;
  }
): RegisteredAnimalRecord {
  const trimmedName = (payload.name || '').trim();
  if (!trimmedName) {
    throw new Error('Debes asignarle un nombre propio a tu animal para registrar la titularidad.');
  }

  if (!payload.photoUrl) {
    throw new Error('Es necesario incluir el fotograma/fotografía del animal para registrar su ADN visual.');
  }

  const customOwnershipHash = generateOwnershipHash(
    owner.id,
    trimmedName,
    payload.visualDnaHash || 'VISUAL_DNA_SCAN'
  );

  const signature = signOwnership(owner.apiKey, trimmedName, customOwnershipHash);

  // Generar el número oficial de certificado: DNI/1 o DNI/Nombre
  const existingOwnerAnimals = readRegisteredAnimals().filter((a) => a.ownerId === owner.id);
  const animalIndex = existingOwnerAnimals.length + 1;
  const personId = owner.identificationNumber?.trim() || owner.id.replace('usr_', '').toUpperCase();
  const safePetName = trimmedName.toUpperCase().replace(/\s+/g, '_');
  // Número de identificación de la persona / 1 (o / Nombre del animal)
  const certificateNumber = `${personId}/${animalIndex}/${safePetName}`;

  const newAnimal: RegisteredAnimalRecord = {
    id: `pet_${crypto.randomBytes(10).toString('hex')}`,
    name: trimmedName,
    ownerId: owner.id,
    ownerName: owner.name,
    ownerEmail: owner.email,
    customOwnershipHash,
    certificateNumber,
    visualDnaHash: payload.visualDnaHash || '0x' + crypto.randomBytes(8).toString('hex').toUpperCase(),
    breed: payload.breed || 'Especie / Raza Identificada',
    isMixedBreed: payload.isMixedBreed ?? false,
    lineageSummary: payload.lineageSummary,
    lineageBreakdown: payload.lineageBreakdown,
    uniqueMarks: payload.uniqueMarks || [],
    photoUrl: payload.photoUrl,
    registeredAt: new Date().toISOString(),
    notes: payload.notes?.trim() || undefined,
    age: payload.age?.trim() || undefined,
    weight: payload.weight?.trim() || undefined,
    vaccines: payload.vaccines?.trim() || undefined,
    microchipId: payload.microchipId?.trim() || undefined,
    signature
  };

  const animals = readRegisteredAnimals();
  animals.unshift(newAnimal);
  writeRegisteredAnimals(animals);

  return newAnimal;
}

/**
 * Retorna los animales registrados de un propietario
 */
export function getAnimalsByOwner(ownerId: string): RegisteredAnimalRecord[] {
  const animals = readRegisteredAnimals();
  return animals.filter((a) => a.ownerId === ownerId);
}

/**
 * Verifica un animal por su hash único de titularidad
 */
export function verifyAnimalByHash(hash: string): RegisteredAnimalRecord | null {
  if (!hash) return null;
  const cleanHash = hash.trim().toUpperCase();
  const animals = readRegisteredAnimals();
  const found = animals.find(
    (a) =>
      a.customOwnershipHash.toUpperCase() === cleanHash ||
      a.visualDnaHash.toUpperCase() === cleanHash
  );
  return found || null;
}

export function updateRegisteredAnimal(
  animalId: string,
  ownerId: string,
  updates: {
    name?: string;
    photoUrl?: string;
    age?: string;
    weight?: string;
    vaccines?: string;
    notes?: string;
    microchipId?: string;
  }
): RegisteredAnimalRecord | null {
  const animals = readRegisteredAnimals();
  const index = animals.findIndex((a) => a.id === animalId && a.ownerId === ownerId);
  if (index === -1) return null;

  const current = animals[index];
  const nextName = typeof updates.name === 'string' && updates.name.trim() ? updates.name.trim() : current.name;
  const nextPhoto = typeof updates.photoUrl === 'string' && updates.photoUrl.trim() ? updates.photoUrl.trim() : current.photoUrl;

  const updated: RegisteredAnimalRecord = {
    ...current,
    name: nextName,
    photoUrl: nextPhoto,
    age: updates.age !== undefined ? updates.age.trim() || undefined : current.age,
    weight: updates.weight !== undefined ? updates.weight.trim() || undefined : current.weight,
    vaccines: updates.vaccines !== undefined ? updates.vaccines.trim() || undefined : current.vaccines,
    notes: updates.notes !== undefined ? updates.notes.trim() || undefined : current.notes,
    microchipId: updates.microchipId !== undefined ? updates.microchipId.trim() || undefined : current.microchipId
  };

  animals[index] = updated;
  writeRegisteredAnimals(animals);
  return updated;
}

/**
 * Elimina un animal registrado (solo por su propietario)
 */
export function deleteRegisteredAnimal(animalId: string, ownerId: string): boolean {
  const animals = readRegisteredAnimals();
  const index = animals.findIndex((a) => a.id === animalId && a.ownerId === ownerId);
  if (index === -1) return false;
  animals.splice(index, 1);
  writeRegisteredAnimals(animals);
  return true;
}
