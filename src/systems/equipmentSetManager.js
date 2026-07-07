// ═══════════════════════════════════════════════════════════
// EquipmentSetManager — Fase 5C
// ═══════════════════════════════════════════════════════════
//
// Gestiona hasta 3 sets de equipo guardables.
// Responsabilidades:
// - Inicializar G.equipmentSets.
// - Guardar/cargar/borrar sets de equipo.
// - Calcular preview de stats con un set sin mutar estado.
//
// Un set es una instantánea de los 3 slots de G.equipment.
// Al cargar un set se mueve el equipo actual al inventario, se retiran
// del inventario los items del set y se equipan.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { showNotif } from '../ui/notifications.js';
import { applyEquipEffects, getEquipBonuses } from './equipment.js';
import { addItem, findItem, removeItem } from './inventoryManager.js';

export const MAX_SETS = 3;

const SLOTS = ['weapon', 'armor', 'accessory'];

/**
 * Asegura que el array de sets existe con la longitud correcta.
 */
export function initEquipmentSets() {
  if (!Array.isArray(G.equipmentSets)) {
    G.equipmentSets = [];
  }
  while (G.equipmentSets.length < MAX_SETS) {
    G.equipmentSets.push(null);
  }
  if (G.equipmentSets.length > MAX_SETS) {
    G.equipmentSets = G.equipmentSets.slice(0, MAX_SETS);
  }
}

/**
 * Devuelve el set en el índice dado (puede ser null).
 */
export function getEquipmentSet(index) {
  initEquipmentSets();
  if (!isValidIndex(index)) return null;
  return G.equipmentSets[index];
}

/**
 * Guarda el equipo actual en el índice indicado.
 */
export function saveEquipmentSet(index) {
  initEquipmentSets();
  if (!isValidIndex(index)) {
    return { ok: false, reason: 'Índice de set inválido.' };
  }

  const snapshot = {};
  let hasItem = false;
  for (const slot of SLOTS) {
    const item = G.equipment[slot];
    if (item) {
      snapshot[slot] = JSON.parse(JSON.stringify(item));
      hasItem = true;
    }
  }

  if (!hasItem) {
    return { ok: false, reason: 'No hay equipo para guardar.' };
  }

  G.equipmentSets[index] = snapshot;
  showNotif(`💾 Set ${index + 1} guardado.`, 'info');
  return { ok: true, set: snapshot };
}

/**
 * Carga el set guardado en el índice indicado.
 * Si un item del set ya no está en el inventario, se omite ese slot.
 */
export function loadEquipmentSet(index) {
  initEquipmentSets();
  if (!isValidIndex(index)) {
    return { ok: false, reason: 'Índice de set inválido.' };
  }

  const set = G.equipmentSets[index];
  if (!set) {
    return { ok: false, reason: `El set ${index + 1} está vacío.` };
  }

  for (const slot of SLOTS) {
    const saved = set[slot];
    if (!saved) continue;

    // Si el slot actual tiene un item, devolverlo al inventario primero
    const current = G.equipment[slot];
    if (current) {
      addItem(current);
      G.equipment[slot] = null;
    }

    // Buscar el item en el inventario por id; si no, por nombre+slot
    const found = findItem(saved.id);
    if (found && found.item.slot === slot) {
      removeItem(saved.id);
      G.equipment[slot] = { ...found.item };
    } else {
      const fallback = Object.values(G.inventory2 || {})
        .flat()
        .find(i => i.slot === slot && i.name === saved.name);
      if (fallback) {
        removeItem(fallback.id);
        G.equipment[slot] = { ...fallback };
      } else {
        showNotif(`⚠️ No se encontró ${saved.name} en el inventario.`, 'system');
      }
    }
  }

  applyEquipEffects();
  showNotif(`⚔️ Set ${index + 1} equipado.`, 'item');
  return { ok: true };
}

/**
 * Borra el set en el índice indicado.
 */
export function clearEquipmentSet(index) {
  initEquipmentSets();
  if (!isValidIndex(index)) {
    return { ok: false, reason: 'Índice de set inválido.' };
  }
  G.equipmentSets[index] = null;
  showNotif(`🗑️ Set ${index + 1} borrado.`, 'system');
  return { ok: true };
}

/**
 * Calcula los bonus de stats que tendría un set sin mutar G.equipment.
 */
export function getSetBonuses(set) {
  if (!set) return { str: 0, mag: 0, agi: 0, vit: 0 };
  const bonuses = { str: 0, mag: 0, agi: 0, vit: 0 };
  for (const slot of SLOTS) {
    const item = set[slot];
    if (!item || !item.stat || bonuses[item.stat] === undefined) continue;
    bonuses[item.stat] += item.bonus || 0;
  }
  return bonuses;
}

/**
 * Devuelve un preview completo de stats base + set.
 */
export function getSetStatsPreview(set) {
  const base = { str: G.str || 0, mag: G.mag || 0, agi: G.agi || 0, vit: G.vit || 0 };
  const bonuses = getSetBonuses(set);
  return {
    str: base.str + bonuses.str,
    mag: base.mag + bonuses.mag,
    agi: base.agi + bonuses.agi,
    vit: base.vit + bonuses.vit,
    bonuses,
    current: getEquipBonuses(),
  };
}

function isValidIndex(index) {
  return Number.isInteger(index) && index >= 0 && index < MAX_SETS;
}
