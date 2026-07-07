// ═══════════════════════════════════════════════════════════
// Sistema de Cicatrices — Cicatriz
// ═══════════════════════════════════════════════════════════
//
// Gestiona la acumulación de cicatrices, su poder, la amenaza
// de cazadores y la resolución de finales de Cicatriz.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { STORIES_DATA } from '../data/stories.js';
import { recordWorldEvent, triggerGlobalEvent } from '../controllers/worldMemoryController.js';

/**
 * Inicializa el estado progresivo de Cicatriz.
 */
export function initCicatrizState() {
  if (typeof G.scars !== 'number') G.scars = 0;
  if (typeof G.scarPower !== 'number') G.scarPower = 0;
  if (!G.cicatrizFlags || typeof G.cicatrizFlags !== 'object') {
    G.cicatrizFlags = {
      scarMemories: [],
      factionChoice: null,
      ending: null,
    };
  }
}

/**
 * Añade una cicatriz al jugador.
 * @param {object} data
 * @param {string} [data.name]
 * @param {string} [data.description]
 * @param {number} [data.powerBonus]
 * @returns {{ok:true, scar:object}}
 */
export function addScar(data = {}) {
  initCicatrizState();
  G.scars = (G.scars || 0) + 1;
  const power = data.powerBonus ?? 2;
  G.scarPower = (G.scarPower || 0) + power;

  const scar = {
    id: `scar_${G.scars}`,
    name: data.name || `Cicatriz #${G.scars}`,
    description: data.description || 'Una marca que el mundo puede leer.',
    powerBonus: power,
    turn: G.turn || 0,
  };
  G.cicatrizFlags.scarMemories.push(scar);

  recordWorldEvent({
    type: 'scar_added',
    title: `Nueva cicatriz: ${scar.name}`,
    desc: scar.description,
    storyId: 'cicatriz',
  });

  return { ok: true, scar };
}

/**
 * Devuelve el nivel de amenaza de cazadores según las cicatrices.
 * @returns {number} 0 a 3
 */
export function getHunterThreatLevel() {
  const scars = G.scars || 0;
  if (scars >= 7) return 3;
  if (scars >= 4) return 2;
  if (scars >= 1) return 1;
  return 0;
}

/**
 * Devuelve una etiqueta legible de la amenaza.
 * @returns {string}
 */
export function getHunterThreatLabel() {
  const level = getHunterThreatLevel();
  const labels = ['Sin amenaza', 'Cazadores curiosos', 'Cazadores activos', 'El Coleccionista te rastrea'];
  return labels[level] || '';
}

/**
 * Registra la elección de facción del jugador.
 * @param {'marcados'|'cazadores'|'none'} choice
 */
export function setFactionChoice(choice) {
  initCicatrizState();
  const valid = ['marcados', 'cazadores', 'none'];
  if (!valid.includes(choice)) return;
  G.cicatrizFlags.factionChoice = choice;
}

/**
 * Resuelve el final de Cicatriz si está disponible.
 * @param {string} endingId
 * @returns {{ok:true, ending:object}|{ok:false, error:string}}
 */
export function resolveCicatrizEnding(endingId) {
  const story = STORIES_DATA.cicatriz;
  if (!story) return { ok: false, error: 'Historia Cicatriz no encontrada.' };

  const endings = story.cycle.endings;
  const ending = Array.isArray(endings) ? endings.find(e => e.id === endingId) : endings[endingId];
  if (!ending) return { ok: false, error: `Final ${endingId} no encontrado.` };

  const threat = getHunterThreatLevel();
  const choice = G.cicatrizFlags.factionChoice;

  if (endingId === 'cicatriz_libre' && (threat >= 3 || choice !== 'marcados')) {
    return { ok: false, error: 'El final Marcado Libre requiere amenaza baja y alianza con los marcados.' };
  }
  if (endingId === 'cicatriz_coleccionista' && threat < 2) {
    return { ok: false, error: 'El final Nuevo Coleccionista requiere amenaza alta.' };
  }
  if (endingId === 'cicatriz_cazador' && choice !== 'cazadores') {
    return { ok: false, error: 'El final Cazador requiere alianza con los cazadores.' };
  }

  G.cicatrizFlags.ending = endingId;
  recordWorldEvent({
    id: `cicatriz_ending_${endingId}`,
    type: 'cicatriz_ending',
    title: `Cicatriz: ${ending.name}`,
    desc: ending.description,
    storyId: 'cicatriz',
    global: true,
  });

  if (endingId === 'cicatriz_libre') {
    triggerGlobalEvent('scar_war', { storyId: 'cicatriz', tag: 'scar_war' });
  }

  return { ok: true, ending };
}
