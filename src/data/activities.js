// ═══════════════════════════════════════════════════════════
// ACTIVIDADES DEL MODO LIBRE
// ═══════════════════════════════════════════════════════════
//
// Definición de actividades disponibles en el modo libre de UMBRAL.
// Cada actividad tiene requisitos de zona, costes y recompensas.
// Las tablas de botín y recursos se usan desde controllers/activitiesController.js.
// ═══════════════════════════════════════════════════════════

/**
 * Tipos de actividad del modo libre.
 */
export const ACTIVITY_TYPES = {
  hunt: {
    id: 'hunt',
    name: 'Cazar',
    icon: '🏹',
    desc: 'Rastrea y enfrenta bestias de la zona para obtener materiales.',
    allowedZoneTypes: ['wild', 'dungeon', 'resource'],
    timeCost: 60,
    dangerScale: true,
  },
  gather: {
    id: 'gather',
    name: 'Recolectar',
    icon: '🌿',
    desc: 'Busca hierbas, minerales y materiales según los recursos de la zona.',
    allowedZoneTypes: ['wild', 'resource', 'ruins'],
    timeCost: 45,
    dailyLimitPerZone: 3,
  },
  explore_ruins: {
    id: 'explore_ruins',
    name: 'Explorar ruinas',
    icon: '🏚️',
    desc: 'Adéntrate en ruinas y estructuras antiguas. Riesgo, botín y pistas.',
    allowedZoneTypes: ['dungeon', 'ruins'],
    timeCost: 90,
    dailyLimitPerZone: 2,
  },
  guard: {
    id: 'guard',
    name: 'Hacer guardia',
    icon: '🛡️',
    desc: 'Patrulla una zona segura para ganar oro y reputación.',
    allowedZoneTypes: ['city', 'hub'],
    timeCost: 60,
    dailyLimitPerZone: 2,
  },
  train: {
    id: 'train',
    name: 'Entrenar',
    icon: '⚔️',
    desc: 'Mejora tus atributos físicos o mágicos con práctica intensa.',
    allowedZoneTypes: ['city', 'hub', 'wild', 'fortress'],
    timeCost: 60,
  },
  talk: {
    id: 'talk',
    name: 'Conversar',
    icon: '🗣️',
    desc: 'Interactúa con NPCs locales para información, afinidad o misiones.',
    allowedZoneTypes: ['city', 'hub', 'wild'],
    timeCost: 30,
  },
  trade: {
    id: 'trade',
    name: 'Comerciar',
    icon: '⚖️',
    desc: 'Compra y vende bienes con precios dinámicos por zona.',
    allowedZoneTypes: ['city', 'hub', 'market'],
    timeCost: 30,
  },
  investigate: {
    id: 'investigate',
    name: 'Investigar',
    icon: '🔍',
    desc: 'Acumula pistas sobre misterios de la zona o la historia.',
    allowedZoneTypes: ['city', 'hub', 'wild', 'dungeon', 'ruins'],
    timeCost: 60,
    dailyLimitPerZone: 2,
  },
  rest: {
    id: 'rest',
    name: 'Descansar',
    icon: '⛺',
    desc: 'Recupera HP y MP. El bonus depende de tu hogar activo.',
    allowedZoneTypes: ['any'],
    timeCost: 30,
  },
  meditate: {
    id: 'meditate',
    name: 'Meditar',
    icon: '🧘',
    desc: 'Entrena tu mente para ganar XP y expandir tu MP máximo.',
    allowedZoneTypes: ['any'],
    timeCost: 45,
  },
};

/**
 * Tabla de bestias por nivel de peligro de zona.
 * Usada para generar encuentros de caza.
 */
export const HUNT_BEASTS = {
  low: [
    { name: 'Lobo hambriento', title: 'Bestia del bosque', avatar: '🐺', hp: 60, atk: 12, pattern: 'beast', drops: ['piel_lobo', 'colmillo_afilado', 'carne'] },
    { name: 'Jabalí', title: 'Bestia del bosque', avatar: '🐗', hp: 80, atk: 14, pattern: 'beast', drops: ['cuero_grueso', 'carne', 'colmillo_jabali'] },
    { name: 'Goblin', title: 'Criatura menor', avatar: '👺', hp: 50, atk: 10, pattern: 'default', drops: ['hierro_crudo', 'cuero_goblin'] },
  ],
  mid: [
    { name: 'Oso pardo', title: 'Depredador del bosque', avatar: '🐻', hp: 140, atk: 22, pattern: 'beast', drops: ['piel_oso', 'carne', 'garra_osa'] },
    { name: 'Bestia sombría', title: 'Criatura corrupta', avatar: '🦇', hp: 120, atk: 24, pattern: 'dark', drops: ['piel_bestia', 'esencia_oscura'] },
    { name: 'Elemental de piedra', title: 'Guardián menor', avatar: '🗿', hp: 180, atk: 18, pattern: 'default', drops: ['piedra_elemental', 'mineral_hierro'] },
  ],
  high: [
    { name: 'Vientogris', title: 'Alfa de la manada', avatar: '🐺', hp: 280, atk: 38, pattern: 'beast', drops: ['piel_alfa', 'colmillo_alfa', 'carne'] },
    { name: 'Gárgola antigua', title: 'Guardián de ruinas', avatar: '🦇', hp: 320, atk: 34, pattern: 'dark', drops: ['piedra_antigua', 'fragmento_ruptura'] },
    { name: 'Bestia de magma', title: 'Criatura ígnea', avatar: '🔥', hp: 300, atk: 40, pattern: 'fire', drops: ['escama_magma', 'obsidiana_vorn'] },
  ],
};

/**
 * Tabla de materiales recolectables por tipo de recurso de zona.
 */
export const GATHER_TABLES = {
  madera: [
    { id: 'madera_comun', name: 'Madera común', icon: '🪵', qty: [2, 5] },
    { id: 'madera_roble', name: 'Madera de roble', icon: '🌳', qty: [1, 2] },
  ],
  hierbas: [
    { id: 'hierba_silvestre', name: 'Hierba silvestre', icon: '🌿', qty: [2, 4] },
    { id: 'hierba_sueño', name: 'Hierba del sueño', icon: '💤', qty: [1, 2] },
    { id: 'seta_luminosa', name: 'Seta luminosa', icon: '🍄', qty: [1, 1] },
  ],
  mineral_hierro: [
    { id: 'mineral_hierro', name: 'Mineral de hierro', icon: '⛏️', qty: [1, 3] },
    { id: 'piedra_preciosa', name: 'Piedra preciosa', icon: '💎', qty: [1, 1] },
  ],
  piel_lobo: [
    { id: 'piel_lobo', name: 'Piel de lobo', icon: '🐺', qty: [1, 1] },
  ],
  default: [
    { id: 'ramitas', name: 'Ramitas', icon: '🌿', qty: [2, 4] },
    { id: 'piedras', name: 'Piedras lisas', icon: '🪨', qty: [2, 3] },
  ],
};

/**
 * Eventos de exploración de ruinas.
 */
export const RUIN_EVENTS = [
  { type: 'loot', weight: 35, desc: 'Encuentras un cofre sellado.', gold: [20, 60] },
  { type: 'clue', weight: 25, desc: 'Descubres una inscripción que conecta con tu historia.', clues: 1 },
  { type: 'trap', weight: 20, desc: 'Un mecanismo antiguo se activa.', damagePct: 0.15 },
  { type: 'combat', weight: 20, desc: 'Algo sigue vivo entre las piedras.', dangerBonus: 1 },
];

/**
 * Eventos de guardia.
 */
export const GUARD_EVENTS = [
  { type: 'quiet', weight: 40, desc: 'La guardia transcurre sin incidentes.', gold: [5, 10] },
  { type: 'help', weight: 25, desc: 'Un ciudadano te pide ayuda.', gold: [10, 20], reputation: 1 },
  { type: 'thief', weight: 20, desc: 'Atrapas a un ladrón.', gold: [15, 30] },
  { type: 'brawl', weight: 15, desc: 'Una pelea se sale de control.', combat: true },
];

/**
 * Devuelve la definición de una actividad.
 * @param {string} activityId
 * @returns {object|undefined}
 */
export function getActivity(activityId) {
  return ACTIVITY_TYPES[activityId];
}

/**
 * Devuelve las actividades permitidas en un tipo de zona.
 * @param {string} zoneType
 * @returns {object[]}
 */
export function getActivitiesForZoneType(zoneType) {
  return Object.values(ACTIVITY_TYPES).filter(a =>
    a.allowedZoneTypes.includes('any') || a.allowedZoneTypes.includes(zoneType)
  );
}
