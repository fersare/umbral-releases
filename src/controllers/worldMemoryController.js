// ═══════════════════════════════════════════════════════════
// WorldMemoryController
// ═══════════════════════════════════════════════════════════
//
// Registro persistente de eventos importantes del mundo.
// WorldMemory es la capa de consecuencias a largo plazo: decisiones,
// muertes, destrucciones, ascensos y caídas que afectan futuras historias.
//
// No contiene UI; solo lectura/escritura de memoria mundial.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';

/**
 * Inicializa WorldMemory si no existe.
 */
export function initWorldMemory() {
  if (!G.worldState) G.worldState = {};
  if (!G.worldState.memory || typeof G.worldState.memory !== 'object') {
    G.worldState.memory = {
      events: [],
      destroyedZones: [],
      deadNpcs: [],
      risenFactions: [],
      fallenFactions: [],
      completedStories: [],
      keyChoices: [],
    };
  }
}

/**
 * Añade un evento a WorldMemory.
 * @param {object} event
 * @param {string} event.id
 * @param {string} event.type
 * @param {string} event.title
 * @param {string} event.desc
 * @param {string} [event.storyId]
 * @param {string} [event.zoneId]
 * @param {string} [event.npcName]
 * @param {string} [event.factionId]
 */
export function recordWorldEvent(event) {
  initWorldMemory();
  const record = {
    id: event.id || `wm_${Date.now()}`,
    type: event.type || 'generic',
    title: event.title || 'Evento mundial',
    desc: event.desc || '',
    storyId: event.storyId || null,
    zoneId: event.zoneId || null,
    npcName: event.npcName || null,
    factionId: event.factionId || null,
    day: G.time?.day ?? 1,
  };
  G.worldState.memory.events.push(record);
  if (G.worldState.memory.events.length > 50) {
    G.worldState.memory.events.shift();
  }
  return record;
}

/**
 * Marca una zona como destruida.
 * @param {string} zoneId
 * @param {string} [reason]
 */
export function markZoneDestroyed(zoneId, reason = '') {
  initWorldMemory();
  if (!G.worldState.memory.destroyedZones.includes(zoneId)) {
    G.worldState.memory.destroyedZones.push(zoneId);
    recordWorldEvent({
      type: 'zone_destroyed',
      title: 'Zona destruida',
      desc: `${zoneId} ha sido destruida.${reason ? ' ' + reason : ''}`,
      zoneId,
    });
  }
}

/**
 * Marca un NPC como muerto.
 * @param {string} npcName
 * @param {string} [storyId]
 */
export function markNpcDead(npcName, storyId = null) {
  initWorldMemory();
  if (!G.worldState.memory.deadNpcs.includes(npcName)) {
    G.worldState.memory.deadNpcs.push(npcName);
    recordWorldEvent({
      type: 'npc_dead',
      title: 'NPC muerto',
      desc: `${npcName} ha muerto.`,
      npcName,
      storyId,
    });
  }
}

/**
 * Marca una facción como ascendida/caída.
 * @param {string} factionId
 * @param {'risen'|'fallen'} status
 */
export function markFactionStatus(factionId, status) {
  initWorldMemory();
  const list = status === 'risen' ? 'risenFactions' : 'fallenFactions';
  if (!G.worldState.memory[list].includes(factionId)) {
    G.worldState.memory[list].push(factionId);
    recordWorldEvent({
      type: `faction_${status}`,
      title: status === 'risen' ? 'Facción ascendida' : 'Facción caída',
      desc: `La facción ${factionId} ha ${status === 'risen' ? 'ascendido' : 'caído'}.`,
      factionId,
    });
  }
}

/**
 * Marca una historia como completada.
 * @param {string} storyId
 * @param {string} [ending]
 */
export function markStoryCompleted(storyId, ending = null) {
  initWorldMemory();
  if (!G.worldState.memory.completedStories.find(s => s.storyId === storyId)) {
    G.worldState.memory.completedStories.push({ storyId, ending, day: G.time?.day ?? 1 });
    recordWorldEvent({
      type: 'story_completed',
      title: 'Historia completada',
      desc: `La historia ${storyId} ha sido completada.${ending ? ' Final: ' + ending : ''}`,
      storyId,
    });
  }
}

/**
 * Registra una decisión clave.
 * @param {object} choice
 */
export function recordKeyChoice(choice) {
  initWorldMemory();
  G.worldState.memory.keyChoices.push({
    id: choice.id || `kc_${Date.now()}`,
    text: choice.text || '',
    category: choice.category || 'general',
    day: G.time?.day ?? 1,
  });
}

/**
 * Devuelve la memoria mundial completa.
 * @returns {object}
 */
export function getWorldMemory() {
  initWorldMemory();
  return { ...G.worldState.memory };
}

/**
 * Devuelve eventos relevantes para una historia.
 * @param {string} storyId
 * @returns {object[]}
 */
export function getMemoryForStory(storyId) {
  initWorldMemory();
  return G.worldState.memory.events.filter(e => e.storyId === storyId || !e.storyId);
}

/**
 * Genera un resumen textual de WorldMemory para prompts de IA.
 * @param {number} [limit]
 * @returns {string}
 */
export function summarizeWorldMemory(limit = 8) {
  initWorldMemory();
  const events = G.worldState.memory.events.slice(-limit);
  if (events.length === 0) return 'No hay eventos memorables en el mundo aún.';
  return events.map(e => `- Día ${e.day}: ${e.title}. ${e.desc}`).join('\n');
}
