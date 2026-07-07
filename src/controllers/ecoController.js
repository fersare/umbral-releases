// ═══════════════════════════════════════════════════════════
// ECO CONTROLLER
// ═══════════════════════════════════════════════════════════
//
// Inicialización y gestión de la historia "ECO".
// Conecta NPCs, sistema de Ecos y primera misión principal.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { ECO_NPCS } from '../data/ecoNpcs.js';
import { addOrUpdateNPC } from './partyController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { initEcoState, awakenEco, scheduleEcoInterference } from '../systems/ecoEchoSystem.js';
import { acceptQuest } from './questController.js';

/**
 * Inicializa el estado específico de ECO al comenzar la historia.
 */
export function initEcoStory() {
  if (G.storyId !== 'eco') return;

  initEcoState();
  G.ecos = []; // Al comenzar una partida nueva de ECO, los Ecos empiezan dormidos.

  // Inyectar NPCs del mundo y los Ecos como entidades conocidas.
  for (const npc of ECO_NPCS) {
    addOrUpdateNPC({ ...npc });
  }

  // Despertar automáticamente al Eco de Kael como primer contacto.
  awakenEco({ id: 'kael' });

  // Programar una primera interferencia narrativa.
  scheduleEcoInterference('kael', 3);

  // Asegurar zona inicial.
  G.zoneId = 'altar_septimo';

  // Registrar inicio en WorldMemory.
  recordWorldEvent({
    type: 'story',
    tag: 'eco_inicio',
    title: 'El Séptimo ha llegado',
    desc: `${G.playerName} fue invocado en el Altar del Séptimo. El Eco de Kael ya habla en su interior.`,
    storyId: 'eco',
  });

  // Ofrecer primera misión principal.
  const q = acceptQuest('investigar_ecos');
  if (q.ok) {
    G.quests.main = q.quest;
  }
}

/**
 * Devuelve el resumen de progreso de ECO para UI.
 */
export function getEcoSummary() {
  return {
    awakenedCount: G.ecos?.length || 0,
    totalEcos: 6,
    flags: { ...(G.ecoFlags || {}) },
    ending: G.ecoFlags?.ending || null,
  };
}
