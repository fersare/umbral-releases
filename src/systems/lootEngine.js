// ═══════════════════════════════════════════════════════════
// LootEngine — Fase 5B
// ═══════════════════════════════════════════════════════════
//
// Aplica resultados de tablas de botín al estado del jugador.
// Convierte objetos de loot en items de inventario, oro o HP/MP.
// Devuelve un resumen legible para UI y notificaciones.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { showNotif } from '../ui/notifications.js';
import { addItem } from './inventoryManager.js';

/**
 * Aplica un array de resultados de loot y devuelve un resumen.
 * @param {object[]} lootResults
 * @returns {object[]} resumen de cada recompensa { type, text, item?, amount? }
 */
export function applyLoot(lootResults) {
  if (!Array.isArray(lootResults)) return [];
  const summary = [];

  for (const drop of lootResults) {
    if (!drop) continue;
    if (drop.type === 'gold') {
      G.gold = (G.gold || 0) + drop.amount;
      summary.push({ type: 'gold', text: `+${drop.amount} oro`, amount: drop.amount });
    } else if (drop.type === 'material') {
      addItem(drop.item);
      summary.push({ type: 'material', text: `${drop.item.icon} ${drop.item.qty}× ${drop.item.name}`, item: drop.item });
    } else if (drop.type === 'consumable') {
      addItem(drop.item);
      summary.push({ type: 'consumable', text: `${drop.item.icon} ${drop.item.name}${drop.item.qty > 1 ? ` ×${drop.item.qty}` : ''}`, item: drop.item });
    } else if (drop.type === 'equipment') {
      addItem(drop.item);
      summary.push({ type: 'equipment', text: `${drop.item.icon} ${drop.item.name} (+${drop.item.bonus} ${drop.item.stat.toUpperCase()})`, item: drop.item });
    }
  }

  if (summary.length) {
    const main = summary.slice(0, 3).map(s => s.text).join(', ');
    showNotif(`🎁 Botín: ${main}`, 'item');
  }

  return summary;
}

/**
 * Formatea un resumen de loot para mostrar en el story-box o overlay.
 * @param {object[]} summary
 * @returns {string}
 */
export function formatLootSummary(summary) {
  if (!summary.length) return 'No encontraste nada de valor.';
  return summary.map(s => s.text).join('\n');
}
