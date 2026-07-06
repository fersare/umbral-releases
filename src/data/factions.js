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
    enemyFactions: ['corona_aldenmoor', 'gremio_aventureros'],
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
