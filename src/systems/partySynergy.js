// ═══════════════════════════════════════════════════════════
// PartySynergy — Fase 5
// ═══════════════════════════════════════════════════════════
//
// Calcula bonificaciones de party según la diversidad de roles,
// compatibilidad de órdenes, lealtad y afinidad de los aliados activos.
// Conecta la gestión de party con combate y economía.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { ALLY_ORDERS } from '../data/combat.js';

const ROLE_CATEGORIES = {
  fighter:  ['guerrero', 'luchador', 'cazador', 'campeón', 'asesino', 'soldado', 'justiciero', 'exterminador'],
  mage:     ['mago', 'maga', 'hechicero', 'erudito', 'sacerdote', 'clérigo', 'lector', 'arcanista'],
  rogue:    ['ladrón', 'sombra', 'espía', 'informante', 'explorador', 'pícaro'],
  support:  ['apoyo', 'curandero', 'médico', 'diplomático', 'recepcionista', 'soporte'],
  tank:     ['tanque', 'guardián', 'protector', 'escudo', 'defensor'],
  ranger:   ['arquero', 'francotirador', 'vigía', 'explorador', 'rastreador'],
};

/**
 * Devuelve la categoría de rol de un aliado a partir de su texto de rol.
 * @param {string} role
 * @returns {string|null}
 */
export function getRoleCategory(role) {
  if (!role || typeof role !== 'string') return null;
  const lower = role.toLowerCase();
  for (const [category, keywords] of Object.entries(ROLE_CATEGORIES)) {
    if (keywords.some(k => lower.includes(k))) return category;
  }
  return 'fighter'; // default
}

function average(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

/**
 * Calcula la sinergia de un grupo de aliados activos.
 * @param {object[]} allies
 * @returns {{damageMult:number, defenseMult:number, healMult:number, xpMult:number, goldMult:number, breakdown:object}}
 */
export function computePartySynergy(allies) {
  if (!allies || allies.length === 0) {
    return { damageMult: 1, defenseMult: 1, healMult: 1, xpMult: 1, goldMult: 1, breakdown: { diversity: 0, loyalty: 0, affinity: 0 } };
  }

  const categories = new Set();
  const orders = new Set();
  const loyalties = [];
  const affinities = [];

  for (const ally of allies) {
    categories.add(getRoleCategory(ally.role));
    orders.add(ally.defaultOrder || 'balanced');
    loyalties.push(typeof ally.loyalty === 'number' ? ally.loyalty : 0);
    affinities.push(typeof ally.affinity === 'number' ? ally.affinity : 0);
  }

  // Diversidad de roles: máximo bonus con 3+ roles distintos.
  const diversity = Math.min(categories.size, 3) / 3;

  // Complementariedad de órdenes: presencia de agresivo + defensivo/apoyo.
  const hasAggressive = orders.has('aggressive');
  const hasSupport = orders.has('support') || orders.has('defensive');
  const orderSynergy = hasAggressive && hasSupport ? 0.05 : 0;

  const avgLoyalty = average(loyalties);
  const avgAffinity = average(affinities);

  const loyaltyBonus = avgLoyalty >= 60 ? 0.05 : 0;
  const affinityBonus = avgAffinity >= 30 ? 0.05 : 0;

  const baseBonus = diversity * 0.10;

  const damageMult  = 1 + baseBonus + affinityBonus + orderSynergy;
  const defenseMult = 1 + baseBonus + loyaltyBonus;
  const healMult    = 1 + baseBonus + affinityBonus + orderSynergy;
  const xpMult      = 1 + baseBonus + loyaltyBonus;
  const goldMult    = 1 + baseBonus + affinityBonus;

  return {
    damageMult:  Math.round(damageMult  * 100) / 100,
    defenseMult: Math.round(defenseMult * 100) / 100,
    healMult:    Math.round(healMult    * 100) / 100,
    xpMult:      Math.round(xpMult      * 100) / 100,
    goldMult:    Math.round(goldMult    * 100) / 100,
    breakdown: {
      diversity: Math.round(diversity * 100),
      loyalty: Math.round(avgLoyalty),
      affinity: Math.round(avgAffinity),
      categories: Array.from(categories),
      orders: Array.from(orders),
    },
  };
}

/**
 * Calcula y almacena la sinergia actual en G.party.synergy.
 * @returns {object}
 */
export function refreshPartySynergy() {
  const active = (G.npcs || []).filter(n =>
    n.recruitStage === 'permanent' &&
    n.partyLocation === 'active' &&
    (!n.status || n.status === 'alive')
  );
  const synergy = computePartySynergy(active);
  if (!G.party || typeof G.party !== 'object') G.party = { active: [], reserve: [], compatibility: {}, synergy: {} };
  G.party.synergy = synergy;
  return synergy;
}

/**
 * Devuelve la sinergia actual, recalculándola si es necesario.
 * @returns {object}
 */
export function getPartySynergy() {
  if (!G.party?.synergy) return refreshPartySynergy();
  return G.party.synergy;
}

/**
 * Devuelve un resumen legible de la sinergia para UI.
 * @returns {string}
 */
export function describePartySynergy() {
  const s = getPartySynergy();
  const parts = [];
  if (s.damageMult > 1) parts.push(`+${Math.round((s.damageMult - 1) * 100)}% daño`);
  if (s.defenseMult > 1) parts.push(`+${Math.round((s.defenseMult - 1) * 100)}% defensa`);
  if (s.healMult > 1) parts.push(`+${Math.round((s.healMult - 1) * 100)}% curación`);
  if (s.xpMult > 1) parts.push(`+${Math.round((s.xpMult - 1) * 100)}% XP`);
  if (s.goldMult > 1) parts.push(`+${Math.round((s.goldMult - 1) * 100)}% oro`);
  if (parts.length === 0) return 'Sin bonificaciones de party todavía.';
  return `Sinergia: ${parts.join(', ')}`;
}

/**
 * Evalúa la compatibilidad entre dos NPCs (0-100).
 * @param {object} a
 * @param {object} b
 * @returns {number}
 */
export function computeCompatibility(a, b) {
  if (!a || !b) return 0;
  const catA = getRoleCategory(a.role);
  const catB = getRoleCategory(b.role);
  let score = 50;
  if (catA && catB) {
    if (catA === catB) score += 10;
    else if (
      (catA === 'tank' && catB === 'support') ||
      (catA === 'support' && catB === 'tank') ||
      (catA === 'fighter' && catB === 'support') ||
      (catA === 'support' && catB === 'fighter') ||
      (catA === 'mage' && catB === 'tank') ||
      (catA === 'tank' && catB === 'mage') ||
      (catA === 'rogue' && catB === 'fighter') ||
      (catA === 'fighter' && catB === 'rogue')
    ) score += 20;
    else score += 5;
  }
  const affDiff = Math.abs((a.affinity || 0) - (b.affinity || 0));
  score -= affDiff / 5;
  const loyDiff = Math.abs((a.loyalty || 0) - (b.loyalty || 0));
  score -= loyDiff / 10;
  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Recalcula la matriz de compatibilidad de la party.
 */
export function refreshCompatibility() {
  const permanent = (G.npcs || []).filter(n =>
    n.recruitStage === 'permanent' && (!n.status || n.status === 'alive')
  );
  const matrix = {};
  for (const a of permanent) {
    matrix[a.name] = {};
    for (const b of permanent) {
      if (a.name === b.name) continue;
      matrix[a.name][b.name] = computeCompatibility(a, b);
    }
  }
  if (!G.party || typeof G.party !== 'object') G.party = { active: [], reserve: [], compatibility: {}, synergy: {} };
  G.party.compatibility = matrix;
  return matrix;
}
