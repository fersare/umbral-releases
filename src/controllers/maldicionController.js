// ═══════════════════════════════════════════════════════════
// MALDICIÓN CONTROLLER
// ═══════════════════════════════════════════════════════════
//
// Inicialización y gestión de la historia "La Maldición Heredada".
// Conecta NPCs, sistema de maldición y primera misión.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { MALDICION_NPCS } from '../data/maldicionNpcs.js';
import { addOrUpdateNPC } from './partyController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { initMaldicionState, advanceCurse } from '../systems/curseSystem.js';
import { acceptQuest } from './questController.js';

/**
 * Inicializa el estado específico de La Maldición Heredada al comenzar la historia.
 */
export function initMaldicionStory() {
  if (G.storyId !== 'maldicion') return;

  initMaldicionState();
  G.curseDaysLeft = 21;
  G.curseProgress = 0;
  G.maldicionFlags.aliviosUsados = 0;
  G.maldicionFlags.reyConfrontado = false;
  G.maldicionFlags.sacrificios = 0;

  // Inyectar NPCs de la historia.
  for (const npc of MALDICION_NPCS) {
    addOrUpdateNPC({ ...npc });
  }

  // Asegurar zona inicial.
  G.zoneId = 'palacio_aldenmoor';

  // La maldición empieza a actuar desde el primer día.
  advanceCurse(0);

  // Registrar inicio en WorldMemory.
  recordWorldEvent({
    type: 'story',
    tag: 'maldicion_inicio',
    title: 'La maldición fue transferida',
    desc: `${G.playerName} recibió la maldición ancestral del rey de Aldenmoor. Tiene 21 días para romperla.`,
    storyId: 'maldicion',
  });

  // Ofrecer primera misión principal.
  const q = acceptQuest('romper_maldicion');
  if (q.ok) {
    G.quests.main = q.quest;
  }
}

/**
 * Devuelve el resumen de progreso de La Maldición Heredada para UI.
 */
export function getMaldicionSummary() {
  return {
    daysLeft: G.curseDaysLeft ?? 21,
    progress: G.curseProgress ?? 0,
    flags: { ...(G.maldicionFlags || {}) },
    ending: G.maldicionFlags?.ending || null,
  };
}
