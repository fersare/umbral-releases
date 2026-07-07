// ═══════════════════════════════════════════════════════════
// DIOS ROTO CONTROLLER
// ═══════════════════════════════════════════════════════════
//
// Inicialización y gestión de la historia "Dios Roto".
// Conecta NPCs, fragmentos divinos y primera misión.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { DIOS_ROTO_NPCS } from '../data/diosRotoNpcs.js';
import { addOrUpdateNPC } from './partyController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { initDiosRotoState } from '../systems/divineFragmentSystem.js';
import { acceptQuest } from './questController.js';

/**
 * Inicializa el estado específico de Dios Roto al comenzar la historia.
 */
export function initDiosRotoStory() {
  if (G.storyId !== 'dios_roto') return;

  initDiosRotoState();
  G.divineFragments = 0;
  G.divinePowerStability = 20;
  G.divineBursts = 0;
  G.godName = null;

  // Inyectar NPCs de la historia.
  for (const npc of DIOS_ROTO_NPCS) {
    addOrUpdateNPC({ ...npc });
  }

  // Asegurar zona inicial.
  G.zoneId = 'llanura_caida';

  // Registrar inicio en WorldMemory.
  recordWorldEvent({
    type: 'story',
    tag: 'dios_roto_inicio',
    title: 'Caída del dios',
    desc: `${G.playerName} cayó en la Llanura de la Caída. Los fragmentos de divinidad empiezan a regresar.`,
    storyId: 'dios_roto',
  });

  // Ofrecer primera misión principal.
  const q = acceptQuest('investigar_dios');
  if (q.ok) {
    G.quests.main = q.quest;
  }
}

/**
 * Devuelve el resumen de progreso de Dios Roto para UI.
 */
export function getDiosRotoSummary() {
  return {
    fragments: G.divineFragments || 0,
    stability: G.divinePowerStability || 0,
    bursts: G.divineBursts || 0,
    godName: G.godName || null,
    flags: { ...(G.diosRotoFlags || {}) },
    ending: G.diosRotoFlags?.ending || null,
  };
}
