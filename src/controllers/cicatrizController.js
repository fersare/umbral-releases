// ═══════════════════════════════════════════════════════════
// CICATRIZ CONTROLLER
// ═══════════════════════════════════════════════════════════
//
// Inicialización y gestión de la historia "Cicatriz".
// Conecta NPCs, sistema de cicatrices y primera misión.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { CICATRIZ_NPCS } from '../data/cicatrizNpcs.js';
import { addOrUpdateNPC } from './partyController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { initCicatrizState, addScar } from '../systems/scarSystem.js';
import { acceptQuest } from './questController.js';

/**
 * Inicializa el estado específico de Cicatriz al comenzar la historia.
 */
export function initCicatrizStory() {
  if (G.storyId !== 'cicatriz') return;

  initCicatrizState();
  G.scars = 0;
  G.scarPower = 0;
  G.cicatrizFlags.scarMemories = [];
  G.cicatrizFlags.factionChoice = null;

  // Inyectar NPCs de la historia.
  for (const npc of CICATRIZ_NPCS) {
    addOrUpdateNPC({ ...npc });
  }

  // Asegurar zona inicial.
  G.zoneId = 'aldea_velcarn';

  // La primera cicatriz ya está: la que te permite resucitar.
  addScar({
    name: 'Primera Marca',
    description: 'La cicatriz original. Nadie sabe quién la hizo, ni por qué tú sigues vivo.',
    powerBonus: 2,
  });

  // Registrar inicio en WorldMemory.
  recordWorldEvent({
    type: 'story',
    tag: 'cicatriz_inicio',
    title: 'La Primera Marca',
    desc: `${G.playerName} despertó en Velcarn con una cicatriz que el mundo ya sabía leer.`,
    storyId: 'cicatriz',
  });

  // Ofrecer primera misión principal.
  const q = acceptQuest('investigar_cicatrices');
  if (q.ok) {
    G.quests.main = q.quest;
  }
}

/**
 * Devuelve el resumen de progreso de Cicatriz para UI.
 */
export function getCicatrizSummary() {
  return {
    scars: G.scars || 0,
    scarPower: G.scarPower || 0,
    flags: { ...(G.cicatrizFlags || {}) },
    ending: G.cicatrizFlags?.ending || null,
  };
}
