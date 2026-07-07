// ═══════════════════════════════════════════════════════════
// PROPIEDADES DE UMBRAL
// ═══════════════════════════════════════════════════════════
//
// Definición maestra de propiedades comprables y alquilables.
// Aplica a todas las historias de Umbral; los crossovers no usan este sistema.
// Cada propiedad está vinculada a una zona del mapa mundial.
// ═══════════════════════════════════════════════════════════

/**
 * Tipos de propiedad y sus características base.
 */
export const PROPERTY_TYPES = {
  camp: {
    id: 'camp',
    label: 'Campamento provisional',
    icon: '⛺',
    canOwn: false,
    canRent: false,
    baseStorage: 10,
    baseRestBonus: 0.05,
    upgradeSlots: 1,
    desc: 'Un lugar donde descansar. No es tuyo, pero por ahora es suficiente.',
  },
  room: {
    id: 'room',
    label: 'Cuarto alquilado',
    icon: '🛏️',
    canOwn: false,
    canRent: false,
    baseStorage: 20,
    baseRestBonus: 0.15,
    upgradeSlots: 1,
    desc: 'Una habitación en una posada. Mejor que el suelo, pero sigue siendo ajena.',
  },
  house: {
    id: 'house',
    label: 'Casa',
    icon: '🏠',
    canOwn: true,
    canRent: true,
    baseStorage: 50,
    baseRestBonus: 0.25,
    upgradeSlots: 3,
    desc: 'Una casa modesta dentro de una población. Espacio, privacidad y potencial.',
  },
  rural: {
    id: 'rural',
    label: 'Propiedad rural',
    icon: '🌾',
    canOwn: true,
    canRent: true,
    baseStorage: 60,
    baseRestBonus: 0.20,
    upgradeSlots: 4,
    desc: 'Tierra fuera de la ciudad. Barata de expandir, cerca de caza y hierbas.',
  },
  fortress: {
    id: 'fortress',
    label: 'Fortaleza',
    icon: '🏰',
    canOwn: true,
    canRent: false,
    baseStorage: 200,
    baseRestBonus: 0.40,
    upgradeSlots: 6,
    desc: 'Una base verdadera. Forja, barracones, defensas y eventos propios.',
  },
};

/**
 * Mejoras aplicables a las propiedades.
 */
export const PROPERTY_UPGRADES = {
  forge: {
    id: 'forge',
    name: 'Taller de forja',
    icon: '🔨',
    cost: 500,
    type: 'house',
    effect: { type: 'craftBonus', value: 0.15 },
    desc: 'Permite forjar y reparar equipo con bonus de calidad.',
  },
  garden: {
    id: 'garden',
    name: 'Huerto de hierbas',
    icon: '🌿',
    cost: 300,
    type: 'rural',
    effect: { type: 'dailyHerbs', value: 3 },
    desc: 'Genera hierbas cada día si hay alguien cuidándolo.',
  },
  study: {
    id: 'study',
    name: 'Estudio',
    icon: '📚',
    cost: 400,
    type: 'house',
    effect: { type: 'researchSpeed', value: 0.20 },
    desc: 'Acelera investigaciones y revelaciones de pistas.',
  },
  barracks: {
    id: 'barracks',
    name: 'Barracones',
    icon: '🛡️',
    cost: 800,
    type: 'fortress',
    effect: { type: 'allyCapacity', value: 2 },
    desc: 'Permite albergar más aliados y entrenarlos.',
  },
  trophy_room: {
    id: 'trophy_room',
    name: 'Sala de trofeos',
    icon: '🏆',
    cost: 600,
    type: 'house',
    effect: { type: 'moraleBonus', value: 5 },
    desc: 'Recuerdos de victorias. Mejora la moral del grupo.',
  },
  storage: {
    id: 'storage',
    name: 'Almacén expandido',
    icon: '📦',
    cost: 250,
    type: 'any',
    effect: { type: 'storageBonus', value: 30 },
    desc: 'Aumenta el espacio de almacenamiento de la propiedad.',
  },
  kitchen: {
    id: 'kitchen',
    name: 'Cocina',
    icon: '🍳',
    cost: 350,
    type: 'any',
    effect: { type: 'restBonus', value: 0.10 },
    desc: 'La comida caliente mejora la recuperación al descansar.',
  },
  ward: {
    id: 'ward',
    name: 'Guarda mágica',
    icon: '🔮',
    cost: 700,
    type: 'fortress',
    effect: { type: 'defenseBonus', value: 20 },
    desc: 'Protege la propiedad de eventos hostiles y saqueos.',
  },
  travel_portal: {
    id: 'travel_portal',
    name: 'Portal de viaje',
    icon: '🌀',
    cost: 1000,
    type: 'any',
    effect: { type: 'fastTravel', value: true },
    desc: 'Desbloquea viaje rápido desde esta propiedad a cualquier zona descubierta.',
  },
};

/**
 * Propiedades disponibles en el mundo.
 * @type {Object.<string, {id:string, zoneId:string, name:string, type:string, price:number, rent:number, upgrades:string[], desc:string}>}
 */
export const PROPERTIES = {
  // ── VAELITH ──
  posada_vaelith: {
    id: 'posada_vaelith',
    zoneId: 'ciudad_vaelith',
    name: 'Habitación de la Posada del Eco',
    type: 'room',
    price: 150,
    rent: 0,
    upgrades: [],
    desc: 'Un cuarto pequeño sobre el mercado. Se escuchan susurros de los seis anteriores.',
  },
  casa_vaelith_baja: {
    id: 'casa_vaelith_baja',
    zoneId: 'ciudad_vaelith',
    name: 'Casa del Barrio Bajo',
    type: 'house',
    price: 1200,
    rent: 8,
    upgrades: ['forge', 'study', 'storage', 'kitchen', 'travel_portal'],
    desc: 'Casa modesta cerca del templo. Buena para un invocado que planea quedarse.',
  },
  finca_bosque_ecos: {
    id: 'finca_bosque_ecos',
    zoneId: 'bosque_ecos',
    name: 'Claro del Bosque de los Ecos',
    type: 'rural',
    price: 900,
    rent: 5,
    upgrades: ['garden', 'storage', 'kitchen'],
    desc: 'Un claro protegido por árboles viejos. Los ecos parecen más lejos aquí.',
  },

  // ── VAELDOR ──
  cuarto_posada_miredan: {
    id: 'cuarto_posada_miredan',
    zoneId: 'miredan',
    name: 'Cuarto de la Posada de Miredan',
    type: 'room',
    price: 80,
    rent: 0,
    upgrades: [],
    desc: 'Una cama, una ventana que no cierra bien y olor a pan.',
  },
  casa_miredan: {
    id: 'casa_miredan',
    zoneId: 'miredan',
    name: 'Casa de Piedra de Miredan',
    type: 'house',
    price: 800,
    rent: 6,
    upgrades: ['forge', 'storage', 'kitchen', 'trophy_room', 'travel_portal'],
    desc: 'Paredes gruesas, techo de paja reparado, y espacio suficiente para un taller.',
  },
  cuarto_gremio: {
    id: 'cuarto_gremio',
    zoneId: 'gremio_miredan',
    name: 'Camarote del Gremio',
    type: 'room',
    price: 200,
    rent: 0,
    upgrades: [],
    desc: 'Pequeño pero seguro. Incluye acceso al tablón de misiones.',
  },
  casa_arethon: {
    id: 'casa_arethon',
    zoneId: 'ciudad_arethon',
    name: 'Casa en Arethon',
    type: 'house',
    price: 2500,
    rent: 18,
    upgrades: ['forge', 'study', 'storage', 'kitchen', 'trophy_room', 'travel_portal'],
    desc: 'Una casa de ciudad con espacio para aliados y proyectos.',
  },
  granja_vaeldor: {
    id: 'granja_vaeldor',
    zoneId: 'bosque_vaeldor',
    name: 'Granja Abandonada del Bosque',
    type: 'rural',
    price: 1100,
    rent: 7,
    upgrades: ['garden', 'storage', 'kitchen'],
    desc: 'Una granja en ruinas que algún aventurero de rango D desocupó.',
  },

  // ── AETERNIS ──
  cuarto_templo_sorvael: {
    id: 'cuarto_templo_sorvael',
    zoneId: 'templo_sorvael',
    name: 'Celda del Templo de Sorvael',
    type: 'room',
    price: 100,
    rent: 0,
    upgrades: [],
    desc: 'Una celda limpia. Los sacerdotes no saben qué eres, pero aceptan donativos.',
  },
  casa_mortales: {
    id: 'casa_mortales',
    zoneId: 'ciudad_mortales',
    name: 'Casa en la Ciudad de los Mortales',
    type: 'house',
    price: 1800,
    rent: 12,
    upgrades: ['study', 'storage', 'kitchen', 'trophy_room', 'travel_portal'],
    desc: 'Una casa entre gente que te teme, te venera o quiere destruirte.',
  },

  // ── OTROS ──
  torre_aistair: {
    id: 'torre_aistair',
    zoneId: 'aistair_portal',
    name: 'Celda de la Torre de Aistair',
    type: 'room',
    price: 50,
    rent: 0,
    upgrades: [],
    desc: 'No es una celda de prisión, pero tampoco es un hogar. Es donde esperas entre pisos.',
  },
};

/**
 * Obtiene una propiedad por id.
 * @param {string} propertyId
 * @returns {object|undefined}
 */
export function getProperty(propertyId) {
  return PROPERTIES[propertyId];
}

/**
 * Obtiene todas las propiedades de una zona.
 * @param {string} zoneId
 * @returns {object[]}
 */
export function getPropertiesByZone(zoneId) {
  return Object.values(PROPERTIES).filter(p => p.zoneId === zoneId);
}

/**
 * Obtiene propiedades por tipo.
 * @param {string} type
 * @returns {object[]}
 */
export function getPropertiesByType(type) {
  return Object.values(PROPERTIES).filter(p => p.type === type);
}

/**
 * Devuelve el tipo de propiedad.
 * @param {string} typeId
 * @returns {object|undefined}
 */
export function getPropertyType(typeId) {
  return PROPERTY_TYPES[typeId];
}

/**
 * Devuelve una mejora por id.
 * @param {string} upgradeId
 * @returns {object|undefined}
 */
export function getUpgrade(upgradeId) {
  return PROPERTY_UPGRADES[upgradeId];
}

/**
 * Devuelve las mejoras aplicables a un tipo de propiedad.
 * @param {string} typeId
 * @returns {object[]}
 */
export function getUpgradesForType(typeId) {
  return Object.values(PROPERTY_UPGRADES).filter(u =>
    u.type === 'any' || u.type === typeId
  );
}
