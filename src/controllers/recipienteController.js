// ═══════════════════════════════════════════════════════════
// RECIPIENTE CONTROLLER
// ═══════════════════════════════════════════════════════════
//
// Inicialización y gestión de la historia "El Recipiente".
// Conecta NPCs, ecos de WorldMemory y el sistema de carga del Umbral.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { RECIPIENTE_NPCS } from '../data/recipienteNpcs.js';
import { addOrUpdateNPC } from './partyController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { initRecipienteState, syncUmbralCharge, getAvailableEndings } from '../systems/recipienteChargeSystem.js';
import { acceptQuest } from './questController.js';

/**
 * Inicializa el estado específico de El Recipiente.
 * Se llama desde applyStoryModifiers cuando la historia comienza.
 */
export function initRecipienteStory() {
  if (G.storyId !== 'recipiente') return;

  initRecipienteState();
  syncUmbralCharge();

  // Inyectar NPCs de la historia
  for (const npc of RECIPIENTE_NPCS) {
    addOrUpdateNPC({ ...npc });
  }

  // Asegurar que se comienza en la Grieta Temporal
  G.zoneId = 'grieta_tiempo';

  // Registrar inicio en WorldMemory
  recordWorldEvent({
    type: 'story',
    tag: 'recipiente_inicio',
    title: 'Despertar del Recipiente',
    desc: `${G.playerName} despertó en la Grieta Temporal. El Héroe Tirano lo reclama como su nuevo vaso.`,
    storyId: 'recipiente',
  });

  // Ofrecer primera misión principal
  const q = acceptQuest('investigar_grieta');
  if (q.ok) {
    G.quests.main = q.quest;
  }
}

/**
 * Devuelve el resumen de progreso de El Recipiente para UI.
 */
export function getRecipienteSummary() {
  return {
    umbralCharge: G.umbralCharge ?? 0,
    flags: { ...(G.recipienteFlags || {}) },
    availableEndings: G.recipienteFlags?.ending ? [] : getAvailableEndingsInternal(),
    ending: G.recipienteFlags?.ending || null,
  };
}

function getAvailableEndingsInternal() {
  try {
    return getAvailableEndings();
  } catch (err) {
    return [];
  }
}
