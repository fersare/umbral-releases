// ═══════════════════════════════════════════════════════════
// ForgeController
// ═══════════════════════════════════════════════════════════
//
// Controlador de forja: creación, mejora y reparación de equipo.
// Conecta materiales de caza/recolección con equipo usable.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import {
  FORGE_RECIPES,
  QUALITY_TIERS,
  EQUIPMENT_SLOTS,
  getRecipe,
  getQualityTier,
  getAvailableRecipes,
} from '../data/forge.js';
import { showNotif } from '../ui/notifications.js';

/**
 * Inicializa el estado de forja si no existe.
 */
export function initForge() {
  if (!G.forge || typeof G.forge !== 'object') {
    G.forge = {
      recipesKnown: Object.keys(FORGE_RECIPES),
      totalCrafts: 0,
      bestQuality: 'common',
    };
  }
  if (!Array.isArray(G.forge.recipesKnown)) {
    G.forge.recipesKnown = Object.keys(FORGE_RECIPES);
  }
}

/**
 * Calcula el bonus de forja según mejoras del hogar activo.
 * @returns {number}
 */
function getForgeBonus() {
  if (!G.housing?.upgradesByProperty) return 0;
  const active = G.housing.activeProperty;
  if (!active) return 0;
  const upgrades = G.housing.upgradesByProperty[active] || [];
  if (upgrades.includes('forge')) return 0.15;
  return 0;
}

/**
 * Cuenta cuántas unidades de un material tiene el jugador.
 * @param {string} materialId
 * @returns {number}
 */
function getMaterialQty(materialId) {
  const mats = G.inventory2?.materials || [];
  const found = mats.find(m => m.id === materialId);
  return found?.qty || 0;
}

/**
 * Consume una cantidad de material.
 * @param {string} materialId
 * @param {number} qty
 */
function consumeMaterial(materialId, qty) {
  const mats = G.inventory2?.materials || [];
  const idx = mats.findIndex(m => m.id === materialId);
  if (idx === -1) return;
  mats[idx].qty -= qty;
  if (mats[idx].qty <= 0) mats.splice(idx, 1);
}

/**
 * Verifica si se puede craftear una receta.
 * @param {string} recipeId
 * @returns {{ok:boolean, reason?:string}}
 */
export function canCraft(recipeId) {
  initForge();
  const recipe = getRecipe(recipeId);
  if (!recipe) return { ok: false, reason: 'Receta desconocida.' };

  if (G.level < recipe.level) {
    return { ok: false, reason: `Necesitas nivel ${recipe.level}.` };
  }

  if (!G.forge.recipesKnown.includes(recipeId)) {
    return { ok: false, reason: 'No conoces esta receta.' };
  }

  if (G.gold < recipe.gold) {
    return { ok: false, reason: `Necesitas ${recipe.gold}g.` };
  }

  for (const [matId, qty] of Object.entries(recipe.materials)) {
    if (getMaterialQty(matId) < qty) {
      const missing = qty - getMaterialQty(matId);
      return { ok: false, reason: `Faltan ${missing}× ${matId}.` };
    }
  }

  return { ok: true };
}

/**
 * Crea un objeto de equipo a partir de una receta.
 * @param {string} recipeId
 * @returns {{ok:boolean, reason?:string, item?:object}}
 */
export function craftItem(recipeId) {
  initForge();
  const check = canCraft(recipeId);
  if (!check.ok) return { ok: false, reason: check.reason };

  const recipe = getRecipe(recipeId);

  // Consumir recursos
  for (const [matId, qty] of Object.entries(recipe.materials)) {
    consumeMaterial(matId, qty);
  }
  G.gold -= recipe.gold;

  // Calidad: base aleatoria + bonus de forja + nivel
  const roll = Math.random();
  const forgeBonus = getForgeBonus();
  const levelBonus = Math.min(0.20, G.level * 0.01);
  const score = Math.min(0.99, roll + forgeBonus + levelBonus);
  const quality = getQualityTier(score);

  const slotInfo = EQUIPMENT_SLOTS[recipe.slot];
  const bonus = Math.max(1, Math.floor(recipe.baseBonus * quality.bonusMult));

  const item = {
    id: `${recipeId}_${Date.now()}`,
    name: `${quality.label} ${recipe.name}`,
    icon: recipe.icon,
    slot: recipe.slot,
    stat: slotInfo.stat,
    bonus,
    quality: quality.id,
    qColor: quality.color,
    qLabel: quality.label,
    desc: recipe.desc,
    effect: null,
  };

  // Guardar en inventario
  if (!G.inventory2) G.inventory2 = { weapons: [], armors: [], accessories: [], materials: [], consumables: [], questItems: [], misc: [] };
  const slotKey = recipe.slot === 'weapon' ? 'weapons' : recipe.slot === 'armor' ? 'armors' : 'accessories';
  G.inventory2[slotKey].push(item);

  // Estadísticas de forja
  G.forge.totalCrafts++;
  const qualityOrder = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  if (qualityOrder.indexOf(quality.id) > qualityOrder.indexOf(G.forge.bestQuality)) {
    G.forge.bestQuality = quality.id;
  }

  showNotif(`🔨 Forjaste ${item.name} (+${bonus} ${slotInfo.stat.toUpperCase()})`, 'item');
  return { ok: true, item };
}

/**
 * Mejora un equipo existente gastando materiales y oro.
 * @param {string} itemId
 * @returns {{ok:boolean, reason?:string, item?:object}}
 */
export function upgradeItem(itemId) {
  initForge();
  if (!G.inventory2) return { ok: false, reason: 'No hay inventario.' };

  const allItems = [
    ...G.inventory2.weapons,
    ...G.inventory2.armors,
    ...G.inventory2.accessories,
  ];
  const item = allItems.find(i => i.id === itemId);
  if (!item) return { ok: false, reason: 'Objeto no encontrado.' };

  const costGold = 30 + item.bonus * 5;
  const costMaterials = { mineral_hierro: 2, piedra_preciosa: 1 };

  if (G.gold < costGold) return { ok: false, reason: `Necesitas ${costGold}g.` };
  for (const [matId, qty] of Object.entries(costMaterials)) {
    if (getMaterialQty(matId) < qty) return { ok: false, reason: `Faltan materiales para mejorar.` };
  }

  G.gold -= costGold;
  for (const [matId, qty] of Object.entries(costMaterials)) {
    consumeMaterial(matId, qty);
  }

  const upgradeGain = roll(1, 3) + (getForgeBonus() > 0 ? 1 : 0);
  item.bonus += upgradeGain;

  showNotif(`⬆️ ${item.name} mejorado (+${upgradeGain})`, 'item');
  return { ok: true, item, upgradeGain };
}

/**
 * Repara un equipo dañado (placeholder; actualmente recupera durabilidad virtual).
 * @param {string} itemId
 * @returns {{ok:boolean, reason?:string}}
 */
export function repairItem(itemId) {
  initForge();
  const allItems = [
    ...(G.inventory2?.weapons || []),
    ...(G.inventory2?.armors || []),
    ...(G.inventory2?.accessories || []),
  ];
  const item = allItems.find(i => i.id === itemId);
  if (!item) return { ok: false, reason: 'Objeto no encontrado.' };

  const cost = Math.max(10, Math.floor(item.bonus * 2));
  if (G.gold < cost) return { ok: false, reason: `Necesitas ${cost}g.` };

  G.gold -= cost;
  item.durability = 100;
  showNotif(`🔧 ${item.name} reparado.`, 'info');
  return { ok: true };
}

/**
 * Lista recetas disponibles para el jugador.
 * @returns {object[]}
 */
export function listCraftableRecipes() {
  initForge();
  return getAvailableRecipes(G.level).map(r => ({
    ...r,
    canCraft: canCraft(r.id).ok,
    missingMaterials: Object.entries(r.materials).filter(([matId, qty]) => getMaterialQty(matId) < qty),
  }));
}

/**
 * Devuelve resumen de la forja del jugador.
 * @returns {object}
 */
export function getForgeSummary() {
  initForge();
  return {
    totalCrafts: G.forge.totalCrafts,
    bestQuality: G.forge.bestQuality,
    recipesKnown: G.forge.recipesKnown.length,
    forgeBonus: getForgeBonus(),
  };
}

function roll(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
