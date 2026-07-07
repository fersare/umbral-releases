// ═══════════════════════════════════════════════════════════
// InventoryManager — Fase 5A
// ═══════════════════════════════════════════════════════════
//
// Controlador centralizado del inventario categorizado.
// Responsabilidades:
// - Asegurar la estructura inventory2.
// - Añadir, remover, equipar, desequipar y usar items.
// - Proveer resúmenes y búsquedas.
//
// No contiene UI; solo lógica de estado.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { showNotif } from '../ui/notifications.js';
import { applyEquipEffects } from './equipment.js';

export const INVENTORY_CATEGORIES = {
  weapons:    { id: 'weapons',    label: 'Armas',        icon: '⚔️', slot: 'weapon' },
  armors:     { id: 'armors',     label: 'Armaduras',    icon: '🛡️', slot: 'armor' },
  accessories:{ id: 'accessories',label: 'Accesorios',   icon: '💍', slot: 'accessory' },
  consumables:{ id: 'consumables',label: 'Consumibles',  icon: '🧪' },
  materials:  { id: 'materials',  label: 'Materiales',   icon: '🪨' },
  questItems: { id: 'questItems', label: 'Historia',     icon: '📜' },
  misc:       { id: 'misc',       label: 'Misc',         icon: '📦' },
};

/**
 * Asegura que inventory2 existe con todas las categorías.
 */
export function initInventory2() {
  if (!G.inventory2 || typeof G.inventory2 !== 'object') {
    G.inventory2 = {};
  }
  for (const key of Object.keys(INVENTORY_CATEGORIES)) {
    if (!Array.isArray(G.inventory2[key])) G.inventory2[key] = [];
  }
}

/**
 * Clasifica un item en una categoría según su slot u otros campos.
 * @param {object} item
 * @returns {string}
 */
export function classifyItem(item) {
  if (!item) return 'misc';
  if (item.category && INVENTORY_CATEGORIES[item.category]) return item.category;
  if (item.slot === 'weapon') return 'weapons';
  if (item.slot === 'armor') return 'armors';
  if (item.slot === 'accessory') return 'accessories';
  if (item.effect && ['heal','mp','bomb','antidote','buff'].includes(item.effect)) return 'consumables';
  if (item.qty !== undefined && !item.slot && !item.effect) return 'materials';
  if (item.quest || item.type === 'quest') return 'questItems';
  return 'misc';
}

/**
 * Añade un item al inventario.
 * @param {object} item
 * @returns {object} item con id asignado
 */
export function addItem(item) {
  initInventory2();
  const copy = { ...item };
  if (!copy.id) copy.id = `item_${Date.now()}_${Math.floor(Math.random()*1000)}`;
  const category = classifyItem(copy);
  copy.category = category;

  if (category === 'consumables' || category === 'materials') {
    const existing = G.inventory2[category].find(i =>
      i.name === copy.name && i.effect === copy.effect && i.id === copy.id
    );
    // Si es el mismo id, sumar cantidad; si no, apilar por nombre+efecto
    const stack = G.inventory2[category].find(i =>
      i.name === copy.name && i.effect === copy.effect && i.icon === copy.icon
    );
    if (stack) {
      stack.qty = (stack.qty || 1) + (copy.qty || 1);
      return stack;
    }
    if (copy.qty === undefined) copy.qty = 1;
  }

  G.inventory2[category].push(copy);
  return copy;
}

/**
 * Busca un item por id en cualquier categoría.
 * @param {string} itemId
 * @returns {{category:string, item:object, index:number}|null}
 */
export function findItem(itemId) {
  initInventory2();
  for (const [category, list] of Object.entries(G.inventory2)) {
    const idx = list.findIndex(i => i.id === itemId);
    if (idx !== -1) return { category, item: list[idx], index: idx };
  }
  return null;
}

/**
 * Remueve un item por id.
 * @param {string} itemId
 * @param {number} [qty] solo para apilables
 */
export function removeItem(itemId, qty = 1) {
  const found = findItem(itemId);
  if (!found) return false;
  const { category, index, item } = found;

  if ((category === 'consumables' || category === 'materials') && item.qty > qty) {
    item.qty -= qty;
    return true;
  }

  G.inventory2[category].splice(index, 1);
  return true;
}

/**
 * Equipa un item del inventario.
 * @param {string} itemId
 * @returns {{ok:boolean, reason?:string}}
 */
export function equipFromInventory(itemId) {
  initInventory2();
  const found = findItem(itemId);
  if (!found) return { ok: false, reason: 'Objeto no encontrado.' };

  const { item } = found;
  const slot = item.slot;
  if (!slot || !['weapon','armor','accessory'].includes(slot)) {
    return { ok: false, reason: 'No es un objeto equippable.' };
  }

  // Si hay un equipo previo, devolverlo al inventario
  const prev = G.equipment[slot];
  if (prev) {
    addItem(prev);
  }

  // Remover del inventario y equipar
  removeItem(itemId);
  G.equipment[slot] = { ...item };
  applyEquipEffects();

  showNotif(`${item.icon} Equipado: ${item.name}`, 'item');
  return { ok: true };
}

/**
 * Desequipa el item de un slot.
 * @param {string} slot
 */
export function unequipSlot(slot) {
  if (!['weapon','armor','accessory'].includes(slot)) return { ok: false, reason: 'Slot inválido.' };
  const item = G.equipment[slot];
  if (!item) return { ok: false, reason: 'No hay nada equipado.' };

  addItem(item);
  G.equipment[slot] = null;
  applyEquipEffects();
  showNotif(`⬇️ Desequipado: ${item.name}`, 'info');
  return { ok: true };
}

/**
 * Usa un consumible.
 * @param {string} itemId
 */
export function useConsumable(itemId) {
  initInventory2();
  const found = findItem(itemId);
  if (!found || found.category !== 'consumables') return { ok: false, reason: 'No es un consumible.' };

  const { item } = found;
  const effect = item.effect;
  const value = item.value || 0;

  if (effect === 'heal') G.hp = Math.min(G.maxHp, G.hp + value);
  else if (effect === 'mp') G.mp = Math.min(G.maxMp, G.mp + value);
  else if (effect === 'antidote') G.statusEffects = G.statusEffects.filter(s => s !== 'Envenenado');
  else return { ok: false, reason: 'Efecto desconocido.' };

  removeItem(itemId, 1);
  showNotif(`🧪 Usaste ${item.name}`, 'info');
  return { ok: true };
}

/**
 * Suelta un item (lo elimina).
 * @param {string} itemId
 */
export function dropItem(itemId) {
  const found = findItem(itemId);
  if (!found) return { ok: false, reason: 'Objeto no encontrado.' };
  removeItem(itemId);
  showNotif(`🗑️ Soltaste ${found.item.name}`, 'system');
  return { ok: true };
}

/**
 * Devuelve todos los items de una categoría, opcionalmente filtrados.
 * @param {string} category
 * @param {string} [filterText]
 * @returns {object[]}
 */
export function getItems(category, filterText = '') {
  initInventory2();
  const list = G.inventory2[category] || [];
  if (!filterText) return list;
  const t = filterText.toLowerCase();
  return list.filter(i => (i.name || '').toLowerCase().includes(t));
}

/**
 * Devuelve un resumen del inventario.
 */
export function getInventorySummary() {
  initInventory2();
  const summary = {};
  for (const key of Object.keys(INVENTORY_CATEGORIES)) {
    summary[key] = G.inventory2[key].length;
  }
  return summary;
}

/**
 * Migra items legacy de G.inventory a inventory2.
 */
export function migrateLegacyInventory() {
  initInventory2();
  if (!Array.isArray(G.inventory)) return;
  for (const item of G.inventory) {
    if (!item) continue;
    addItem(item);
  }
  G.inventory = [];
}
