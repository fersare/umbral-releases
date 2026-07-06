// ═══════════════════════════════════════════════════════════
// DATOS DE FORJA
// ═══════════════════════════════════════════════════════════
//
// Recetas, materiales y niveles de calidad para el sistema de forja.
// La forja conecta caza/recolección con equipo usable.
// ═══════════════════════════════════════════════════════════

/**
 * Niveles de calidad de equipo forjado.
 */
export const QUALITY_TIERS = {
  common:    { id: 'common',    label: 'Común',     color: '#aaaaaa', bonusMult: 1.0,  priceMult: 1.0 },
  uncommon:  { id: 'uncommon',  label: 'Poco común', color: '#2ecc71', bonusMult: 1.15, priceMult: 1.3 },
  rare:      { id: 'rare',      label: 'Raro',      color: '#3498db', bonusMult: 1.35, priceMult: 1.8 },
  epic:      { id: 'epic',      label: 'Épico',     color: '#9b59b6', bonusMult: 1.65, priceMult: 2.6 },
  legendary: { id: 'legendary', label: 'Legendario', color: '#f1c40f', bonusMult: 2.1,  priceMult: 4.0 },
};

/**
 * Tipos de equipo y el stat principal que mejoran.
 */
export const EQUIPMENT_SLOTS = {
  weapon:     { id: 'weapon',     label: 'Arma',      stat: 'str' },
  armor:      { id: 'armor',      label: 'Armadura',  stat: 'vit' },
  accessory:  { id: 'accessory',  label: 'Accesorio', stat: 'mag' },
};

/**
 * Recetas de forja.
 * @type {Object.<string, {id:string, name:string, icon:string, slot:string, level:number, materials:Object.<string,number>, gold:number, baseBonus:number, desc:string}>}
 */
export const FORGE_RECIPES = {
  // ── Armas ──
  espada_hierro: {
    id: 'espada_hierro',
    name: 'Espada de Hierro',
    icon: '⚔️',
    slot: 'weapon',
    level: 1,
    materials: { mineral_hierro: 3, madera_comun: 2 },
    gold: 50,
    baseBonus: 4,
    desc: 'Hoja sencilla pero confiable.',
  },
  hacha_bestia: {
    id: 'hacha_bestia',
    name: 'Hacha de Colmillo',
    icon: '🪓',
    slot: 'weapon',
    level: 3,
    materials: { colmillo_afilado: 3, madera_roble: 2, piel_lobo: 2 },
    gold: 120,
    baseBonus: 8,
    desc: 'El peso de los colmillos le da mordida extra.',
  },
  varita_eco: {
    id: 'varita_eco',
    name: 'Varita de Eco',
    icon: '🪄',
    slot: 'weapon',
    level: 5,
    materials: { esencia_arcana: 2, madera_roble: 3, pergamino_magico: 1 },
    gold: 250,
    baseBonus: 12,
    desc: 'Resuena con los ecos del mundo.',
  },

  // ── Armaduras ──
  armadura_cuero: {
    id: 'armadura_cuero',
    name: 'Armadura de Cuero',
    icon: '🛡️',
    slot: 'armor',
    level: 1,
    materials: { piel_lobo: 3, cuero_grueso: 2 },
    gold: 60,
    baseBonus: 3,
    desc: 'Protección ligera que no entorpece el movimiento.',
  },
  coraza_bestia: {
    id: 'coraza_bestia',
    name: 'Coraza de Bestia',
    icon: '🛡️',
    slot: 'armor',
    level: 4,
    materials: { piel_bestia: 4, hierro_crudo: 3, cuero_grueso: 2 },
    gold: 180,
    baseBonus: 9,
    desc: 'Pieles reforzadas con placas de metal endurecido.',
  },

  // ── Accesorios ──
  amuleto_sueno: {
    id: 'amuleto_sueno',
    name: 'Amuleto del Sueño',
    icon: '📿',
    slot: 'accessory',
    level: 2,
    materials: { hierba_sueño: 3, piedra_preciosa: 1 },
    gold: 90,
    baseBonus: 5,
    desc: 'Calma la mente y amplifica la reserva mágica.',
  },
  anillo_eco: {
    id: 'anillo_eco',
    name: 'Anillo de Eco',
    icon: '💍',
    slot: 'accessory',
    level: 6,
    materials: { eco_final: 1, piedra_preciosa: 2, esencia_arcana: 2 },
    gold: 400,
    baseBonus: 14,
    desc: 'Un eco atrapado en metal. Poco común y peligroso.',
  },
};

/**
 * Devuelve una receta por id.
 * @param {string} recipeId
 * @returns {object|undefined}
 */
export function getRecipe(recipeId) {
  return FORGE_RECIPES[recipeId];
}

/**
 * Devuelve todas las recetas que el jugador puede intentar según su nivel.
 * @param {number} playerLevel
 * @returns {object[]}
 */
export function getAvailableRecipes(playerLevel = 1) {
  return Object.values(FORGE_RECIPES).filter(r => r.level <= playerLevel);
}

/**
 * Devuelve recetas por tipo de slot.
 * @param {string} slot
 * @returns {object[]}
 */
export function getRecipesBySlot(slot) {
  return Object.values(FORGE_RECIPES).filter(r => r.slot === slot);
}

/**
 * Devuelve el tier de calidad según una puntuación de 0–1.
 * @param {number} score
 * @returns {object}
 */
export function getQualityTier(score) {
  if (score >= 0.95) return QUALITY_TIERS.legendary;
  if (score >= 0.85) return QUALITY_TIERS.epic;
  if (score >= 0.70) return QUALITY_TIERS.rare;
  if (score >= 0.50) return QUALITY_TIERS.uncommon;
  return QUALITY_TIERS.common;
}
