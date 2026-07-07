// ═══════════════════════════════════════════════════════════
// Sistema de Carga del Umbral — El Recipiente
// ═══════════════════════════════════════════════════════════
//
// Controla cómo las memorias globales del mundo se traducen en
// poder, opciones narrativas y finales para la historia culminante.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { recordWorldEvent, triggerGlobalEvent } from '../controllers/worldMemoryController.js';
import { STORIES_DATA } from '../data/stories.js';

/**
 * Umbrales de carga que determinan qué finales están disponibles.
 */
const CHARGE_THRESHOLDS = {
  LOW: 30,
  HIGH: 70,
};

/**
 * Peso de cada tipo de evento de WorldMemory en la Carga del Umbral.
 */
const EVENT_CHARGE_WEIGHTS = {
  zone_destroyed: 8,
  npc_dead: 5,
  faction_fallen: 10,
  faction_risen: 3,
  god_slain: 15,
  hero_fell: 12,
  story_completed: 4,
  generic: 0,
};

/**
 * Inicializa el estado progresivo de El Recipiente.
 */
export function initRecipienteState() {
  if (typeof G.umbralCharge !== 'number') G.umbralCharge = 0;
  if (!G.recipienteFlags || typeof G.recipienteFlags !== 'object') {
    G.recipienteFlags = {
      acceptedEchoes: [],
      deniedEchoes: [],
      forjaDecision: null,
      tyrantRejected: false,
      ending: null,
    };
  }
}

/**
 * Calcula la Carga del Umbral a partir de los eventos de WorldMemory.
 * @returns {number}
 */
export function computeUmbralChargeFromWorldMemory() {
  if (!G.worldState?.memory?.events) return 0;

  const events = G.worldState.memory.events;
  let total = 0;
  for (const evt of events) {
    total += EVENT_CHARGE_WEIGHTS[evt.type] ?? EVENT_CHARGE_WEIGHTS.generic;
    if (evt.global) total += 2;
  }

  // Eventos de finalización de historias previas amplifican la resonancia.
  const completed = G.worldState.memory.completedStories ?? [];
  total += completed.length * EVENT_CHARGE_WEIGHTS.story_completed;

  return Math.min(100, Math.max(0, total));
}

/**
 * Sincroniza G.umbralCharge con el WorldMemory actual.
 * @returns {number}
 */
export function syncUmbralCharge() {
  initRecipienteState();
  G.umbralCharge = computeUmbralChargeFromWorldMemory();
  return G.umbralCharge;
}

/**
 * Devuelve la carga actual del Umbral.
 * @returns {number}
 */
export function getUmbralCharge() {
  initRecipienteState();
  return G.umbralCharge ?? syncUmbralCharge();
}

/**
 * Ajusta manualmente la carga (por decisiones internas de la historia).
 * @param {number} delta
 * @returns {number}
 */
export function addUmbralCharge(delta) {
  initRecipienteState();
  G.umbralCharge = Math.min(100, Math.max(0, (G.umbralCharge ?? 0) + delta));
  return G.umbralCharge;
}

/**
 * Determina qué finales están disponibles según la carga y las flags.
 * @returns {string[]}
 */
export function getAvailableEndings() {
  initRecipienteState();
  const charge = getUmbralCharge();
  const flags = G.recipienteFlags;
  const endings = [];

  // Neutral siempre disponible si se llegó al final.
  endings.push('recipiente_testigo');

  if (charge <= CHARGE_THRESHOLDS.LOW) {
    endings.push('recipiente_salvador');
  }

  if (charge >= CHARGE_THRESHOLDS.HIGH) {
    endings.push('recipiente_ruptura');
  }

  if (charge > CHARGE_THRESHOLDS.LOW && charge < CHARGE_THRESHOLDS.HIGH) {
    endings.push('recipiente_armonia');
  }

  if (flags.tyrantRejected) {
    endings.push('recipiente_renegado');
  }

  return endings;
}

/**
 * Resuelve el final elegido si está disponible.
 * @param {string} endingId
 * @returns {{ok:true, ending:object}|{ok:false, error:string}}
 */
export function resolveFinalEnding(endingId) {
  initRecipienteState();
  const story = STORIES_DATA.recipiente;
  if (!story) return { ok: false, error: 'Historia del Recipiente no encontrada.' };

  const endings = getAvailableEndings();
  if (!endings.includes(endingId)) {
    return { ok: false, error: `El final ${endingId} no está disponible con la carga actual.` };
  }

  const ending = Array.isArray(story.cycle.endings)
    ? story.cycle.endings.find(e => e.id === endingId)
    : story.cycle.endings[endingId];
  if (!ending) return { ok: false, error: `Definición de final ${endingId} no encontrada.` };

  G.recipienteFlags.ending = endingId;

  recordWorldEvent({
    id: `recipiente_ending_${endingId}`,
    type: 'recipiente_ending',
    title: `El Recipiente: ${ending.title}`,
    desc: ending.desc,
    storyId: 'recipiente',
    global: true,
  });

  if (endingId === 'recipiente_ruptura' || endingId === 'recipiente_armonia') {
    recordWorldEvent({
      id: `tyrant_hero_${endingId}`,
      type: 'tyrant_hero_fate',
      title: endingId === 'recipiente_ruptura' ? 'El Héroe Tirano renace' : 'El Héroe Tirano se fusiona',
      desc: 'La voluntad del Héroe Tirano encontró un cuerpo nuevo.',
      storyId: 'recipiente',
      global: true,
    });
  } else {
    recordWorldEvent({
      id: `tyrant_hero_fate_${endingId}`,
      type: 'tyrant_hero_fate',
      title: 'La voluntad del Héroe Tirano es sellada',
      desc: 'El Recipiente decidió no entregar su cuerpo al régimen.',
      storyId: 'recipiente',
      global: true,
    });
  }

  if (endingId === 'recipiente_ruptura') {
    triggerGlobalEvent('umbral_broken', { storyId: 'recipiente', ending: 'recipiente_ruptura' });
  } else {
    triggerGlobalEvent('tyrant_rejected', { storyId: 'recipiente', tag: 'tyrant_rejected' });
  }

  return { ok: true, ending };
}

/**
 * Marca un eco como aceptado o rechazado.
 * @param {string} echoName
 * @param {'accepted'|'denied'} decision
 */
export function recordEchoDecision(echoName, decision) {
  initRecipienteState();
  const list = decision === 'accepted' ? 'acceptedEchoes' : 'deniedEchoes';
  const other = decision === 'accepted' ? 'deniedEchoes' : 'acceptedEchoes';
  if (!G.recipienteFlags[list].includes(echoName)) {
    G.recipienteFlags[list].push(echoName);
  }
  G.recipienteFlags[other] = G.recipienteFlags[other].filter((n) => n !== echoName);

  if (decision === 'accepted') {
    addUmbralCharge(5);
  } else {
    addUmbralCharge(-2);
  }
}

/**
 * Marca la decisión de la Forja.
 * @param {'accept'|'reject'|'destroy'} decision
 */
export function recordForgeDecision(decision) {
  initRecipienteState();
  G.recipienteFlags.forjaDecision = decision;
  if (decision === 'accept') {
    G.recipienteFlags.tyrantRejected = false;
    addUmbralCharge(20);
  } else if (decision === 'reject' || decision === 'destroy') {
    G.recipienteFlags.tyrantRejected = true;
    if (decision === 'destroy') {
      addUmbralCharge(-10);
    }
  }
}
