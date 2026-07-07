// ═══════════════════════════════════════════════════════════
// AVENTURERO CONTROLLER
// ═══════════════════════════════════════════════════════════
//
// Inicialización y gestión de la historia "Aventurero Desde Cero".
// Conecta NPCs, rangos de gremio, misiones iniciales y eventos.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { AVENTURERO_NPCS } from '../data/aventureroNpcs.js';
import { addOrUpdateNPC } from './partyController.js';
import { acceptQuest } from './questController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { addGuildRankPoints } from '../systems/guildRankSystem.js';

/**
 * Inicializa el estado específico de Aventurero Desde Cero.
 * Se llama desde applyStoryModifiers cuando la historia comienza.
 */
export function initAventureroStory() {
  if (G.storyId !== 'aventurero') return;

  G.guildRank = 'F';
  G.guildRankPoints = 0;
  G.aventureroFlags = {
    firstMissionOffered: false,
    firstMissionCompleted: false,
    examSabotageRevealed: false,
    sealMentioned: false,
    wallCrossed: false,
  };
  G.coliseumRecord = { wins: 0, losses: 0, currentTournament: null };

  // Inyectar NPCs de la historia
  for (const npc of AVENTURERO_NPCS) {
    addOrUpdateNPC({ ...npc });
  }

  // Registrar inicio en WorldMemory
  recordWorldEvent({
    type: 'story',
    tag: 'aventurero_inicio',
    title: 'Inicio del ascenso',
    desc: `${G.playerName} recibió el carnet de rango F en Miredan.`,
    storyId: 'aventurero',
  });

  // Ofrecer primera misión principal
  const q = acceptQuest('aventurero_primera_mision');
  if (q.ok) {
    G.quests.main = q.quest;
    G.aventureroFlags.firstMissionOffered = true;
  }

  addGuildRankPoints(0, 'init');
}

/**
 * Marca la primera misión como completada y avanza la flag.
 */
export function markFirstMissionCompleted() {
  if (G.storyId !== 'aventurero') return;
  G.aventureroFlags.firstMissionCompleted = true;
  addGuildRankPoints(40, 'first_mission');
}

/**
 * Añade puntos de gremio desde una fuente narrativa.
 * @param {number} amount
 * @param {string} source
 */
export function addAventureroGuildPoints(amount, source = 'generic') {
  if (G.storyId !== 'aventurero') return;
  const result = addGuildRankPoints(amount, source);
  if (result.rankUp) {
    // La notificación la maneja guildRankSystem
  }
  return result;
}

/**
 * Devuelve el resumen de progreso de Aventurero para UI.
 */
export function getAventureroSummary() {
  return {
    rank: G.guildRank,
    points: G.guildRankPoints,
    flags: { ...G.aventureroFlags },
    coliseum: { ...G.coliseumRecord },
  };
}
