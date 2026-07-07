// ═══════════════════════════════════════════════════════════
// FACciones de UMBRAL
// ═══════════════════════════════════════════════════════════
//
// Definición de facciones del mundo, sus territorios, relaciones
// y efectos en economía y reputación.
// ═══════════════════════════════════════════════════════════

/**
 * Facciones del mundo de Umbral.
 */
export const FACTIONS = {
  gremio_aventureros: {
    id: 'gremio_aventureros',
    name: 'Gremio de Aventureros',
    icon: '🛡️',
    color: '#5dade2',
    desc: 'Organización que regula misiones y rangos de aventureros.',
    territories: ['vaeldor'],
    enemyFactions: ['secta_umbral'],
    allyFactions: ['corona_aldenmoor'],
  },
  corona_aldenmoor: {
    id: 'corona_aldenmoor',
    name: 'Corona de Aldenmoor',
    icon: '👑',
    color: '#f1c40f',
    desc: 'El reino de reyes y maldiciones ancestrales.',
    territories: ['aldenmoor'],
    enemyFactions: ['cazadores_cicatriz'],
    allyFactions: ['gremio_aventureros'],
  },
  templos_aeturnis: {
    id: 'templos_aeturnis',
    name: 'Templos de Aeturnis',
    icon: '⛪',
    color: '#9b59b6',
    desc: 'Sacerdotes y políticos divinos que manejan el poder de los dioses.',
    territories: ['aeturnis'],
    enemyFactions: ['secta_umbral'],
    allyFactions: [],
  },
  cazadores_cicatriz: {
    id: 'cazadores_cicatriz',
    name: 'Cazadores de Cicatriz',
    icon: '🔪',
    color: '#c0392b',
    desc: 'Mercenarios que cazan a los marcados y venden sus cicatrices.',
    territories: ['velcarn'],
    enemyFactions: ['corona_aldenmoor', 'gremio_aventureros', 'marcados_velcarn'],
    allyFactions: [],
  },
  marcados_velcarn: {
    id: 'marcados_velcarn',
    name: 'Marcados de Velcarn',
    icon: '🩸',
    color: '#884444',
    desc: 'Supervivientes marcados que resisten al comercio y a los cazadores.',
    territories: ['velcarn'],
    enemyFactions: ['cazadores_cicatriz'],
    allyFactions: [],
  },
  secta_umbral: {
    id: 'secta_umbral',
    name: 'Secta del Umbral',
    icon: '👁️',
    color: '#2c3e50',
    desc: 'Aquellos que buscan abrir la puerta del final.',
    territories: ['vaelith', 'rupturadas'],
    enemyFactions: ['gremio_aventureros', 'templos_aeturnis'],
    allyFactions: [],
  },
  eruditos_vaelith: {
    id: 'eruditos_vaelith',
    name: 'Eruditos de Vaelith',
    icon: '📚',
    color: '#9b72cf',
    desc: 'Estudian los Ecos y los invocados anteriores.',
    territories: ['vaelith'],
    enemyFactions: ['secta_umbral'],
    allyFactions: [],
  },
  comerciantes_libres: {
    id: 'comerciantes_libres',
    name: 'Comerciantes Libres',
    icon: '⚖️',
    color: '#e67e22',
    desc: 'Red de mercaderes independientes que operan entre regiones.',
    territories: ['vaeldor', 'velcarn', 'mireth'],
    enemyFactions: [],
    allyFactions: [],
  },
  resistencia_umbral: {
    id: 'resistencia_umbral',
    name: 'Resistencia del Umbral',
    icon: '🕯️',
    color: '#34495e',
    desc: 'Células clandestinas que operan bajo la Ley del Héroe.',
    territories: ['rupturadas'],
    enemyFactions: ['ley_heroe'],
    allyFactions: ['supervivientes'],
  },
  ley_heroe: {
    id: 'ley_heroe',
    name: 'Ley del Héroe',
    icon: '⚜️',
    color: '#c0392b',
    desc: 'Régimen establecido por el Héroe Tirano tras la Ruptura.',
    territories: ['rupturadas'],
    enemyFactions: ['resistencia_umbral', 'supervivientes'],
    allyFactions: ['secta_umbral'],
  },
  supervivientes: {
    id: 'supervivientes',
    name: 'Supervivientes de la Ruptura',
    icon: '🏚️',
    color: '#7f8c8d',
    desc: 'Pueblos y refugiados que vivieron el evento SSS+ sin ser invocados.',
    territories: ['rupturadas'],
    enemyFactions: ['ley_heroe'],
    allyFactions: ['resistencia_umbral'],
  },
  umbral: {
    id: 'umbral',
    name: 'El Umbral',
    icon: '🌑',
    color: '#1a1a2e',
    desc: 'La entidad o fenómeno que conecta mundos. No es una facción convencional.',
    territories: ['rupturadas', 'vaelith'],
    enemyFactions: [],
    allyFactions: [],
  },
  invocados: {
    id: 'invocados',
    name: 'Invocados',
    icon: '🌀',
    color: '#8e44ad',
    desc: 'Agrupación informal de seres traídos desde otros mundos.',
    territories: ['vaeldor', 'aldenmoor', 'velcarn', 'mireth', 'aeturnis', 'vaelith'],
    enemyFactions: [],
    allyFactions: [],
  },
  justicieros_dios: {
    id: 'justicieros_dios',
    name: 'Justicieros del Dios Caído',
    icon: '⚖️',
    color: '#f1c40f',
    desc: 'Veneran al dios caído y esperan su regreso.',
    territories: ['aeturnis'],
    enemyFactions: ['exterminadores_dios'],
    allyFactions: ['templos_aeturnis'],
  },
  aliados_sombra: {
    id: 'aliados_sombra',
    name: 'Alianza de Sombra',
    icon: '🤝',
    color: '#9b72cf',
    desc: 'Enemigos de la Corona de Aldenmoor que apoyan al portador de la maldición por sus propias razones.',
    territories: ['aldenmoor'],
    enemyFactions: ['corona_aldenmoor'],
    allyFactions: [],
  },
  temerosos_dios: {
    id: 'temerosos_dios',
    name: 'Temerosos del Dios Caído',
    icon: '🕯️',
    color: '#95a5a6',
    desc: 'Temen el retorno del dios y creen que traerá destrucción.',
    territories: ['aeturnis'],
    enemyFactions: ['justicieros_dios'],
    allyFactions: [],
  },
  exterminadores_dios: {
    id: 'exterminadores_dios',
    name: 'Exterminadores del Dios Caído',
    icon: '💀',
    color: '#7f1d1d',
    desc: 'Cazan todo rastro del dios caído para evitar su regreso.',
    territories: ['aeturnis'],
    enemyFactions: ['justicieros_dios'],
    allyFactions: ['templos_aeturnis'],
  },
};

/**
 * Devuelve una facción por id.
 * @param {string} factionId
 * @returns {object|undefined}
 */
export function getFaction(factionId) {
  return FACTIONS[factionId];
}

/**
 * Devuelve las facciones que controlan una región.
 * @param {string} regionId
 * @returns {object[]}
 */
export function getFactionsByRegion(regionId) {
  return Object.values(FACTIONS).filter(f => f.territories.includes(regionId));
}

/**
 * Devuelve la facción dominante de una región (la primera que reclama el territorio).
 * @param {string} regionId
 * @returns {object|undefined}
 */
export function getDominantFaction(regionId) {
  return getFactionsByRegion(regionId)[0];
}

/**
 * Relación entre facciones.
 * @param {string} aId
 * @param {string} bId
 * @returns {number} -1 enemigas, 0 neutrales, 1 aliadas
 */
export function getFactionsRelation(aId, bId) {
  if (aId === bId) return 1;
  const a = getFaction(aId);
  if (!a) return 0;
  if (a.allyFactions.includes(bId)) return 1;
  if (a.enemyFactions.includes(bId)) return -1;
  return 0;
}
