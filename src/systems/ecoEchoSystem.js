// ═══════════════════════════════════════════════════════════
// Sistema de Ecos — ECO
// ═══════════════════════════════════════════════════════════
//
// Gestiona los seis Ecos de los invocados anteriores: despertar,
// interferencia narrativa y estado progresivo de la historia ECO.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { ECO_PERSONALITIES } from '../data/world.js';
import { STORIES_DATA } from '../data/stories.js';
import { recordWorldEvent, triggerGlobalEvent } from '../controllers/worldMemoryController.js';

/**
 * Definición base de los seis Ecos del ciclo anterior.
 */
export const ECO_SLOTS = [
  { id: 'kael',  name: 'Kael',  icon: '⚔️', color: '#c0392b', trauma: 'Aplastado por la bestia' },
  { id: 'lira',  name: 'Lira',  icon: '🔮', color: '#9b72cf', trauma: 'Traicionada y silenciada' },
  { id: 'sael',  name: 'Sael',  icon: '🕯️', color: '#44bbff', trauma: 'Terror a la oscuridad' },
  { id: 'vorn',  name: 'Vorn',  icon: '🩸', color: '#ff6600', trauma: 'Traicionado por el reino' },
  { id: 'sera',  name: 'Sera',  icon: '🕊️', color: '#44ff88', trauma: 'Silenciada antes de hablar' },
  { id: 'sexto', name: 'El Sexto', icon: '👁️', color: '#d4af37', trauma: 'Espejo del séptimo' },
];

/**
 * Inicializa el estado específico de ECO al comenzar la historia.
 */
export function initEcoState() {
  if (!Array.isArray(G.ecos)) G.ecos = [];
  if (!G.ecoFlags || typeof G.ecoFlags !== 'object') {
    G.ecoFlags = {
      awakenedOrder: [],
      sealsResolved: [],
      sixthConfronted: false,
      ending: null,
    };
  }
  G.ecoInterference = null;
  G.ecoTurnsSinceLastInterference = 0;
  G.ecoScheduled = null;
}

/**
 * Devuelve la definición base de un Eco por id.
 * @param {string} id
 * @returns {object|undefined}
 */
export function getEcoSlot(id) {
  return ECO_SLOTS.find(s => s.id === id);
}

/**
 * Indica si un Eco ya está despertado.
 * @param {string} id
 * @returns {boolean}
 */
export function hasEco(id) {
  return Array.isArray(G.ecos) && G.ecos.some(e => e.id === id);
}

/**
 * Devuelve la lista de Ecos despertados.
 * @returns {object[]}
 */
export function getAwakenedEcos() {
  return Array.isArray(G.ecos) ? [...G.ecos] : [];
}

/**
 * Despierta un Eco si no lo está ya.
 * @param {object} data
 * @param {string} data.id
 * @param {string} [data.name]
 * @param {string} [data.icon]
 * @param {string} [data.trauma]
 * @param {string} [data.color]
 * @param {string} [data.abilityName]
 * @returns {{ok:boolean, eco?:object, alreadyAwakened?:boolean}}
 */
export function awakenEco(data) {
  if (!data || !data.id) return { ok: false };
  initEcoState();

  if (hasEco(data.id)) {
    return { ok: false, alreadyAwakened: true };
  }

  const slot = getEcoSlot(data.id);
  const eco = {
    id: data.id,
    name: data.name || slot?.name || data.id,
    icon: data.icon || slot?.icon || '💎',
    trauma: data.trauma || slot?.trauma || '—',
    abilityName: data.abilityName || '—',
    color: data.color || slot?.color || '#9b72cf',
  };

  G.ecos.push(eco);
  if (!G.ecoFlags.awakenedOrder.includes(data.id)) {
    G.ecoFlags.awakenedOrder.push(data.id);
  }

  recordWorldEvent({
    type: 'eco_awakened',
    title: `Eco despertado: ${eco.name}`,
    desc: `El Eco de ${eco.name} ha despertado en el Séptimo.`,
    storyId: 'eco',
  });

  return { ok: true, eco };
}

/**
 * Devuelve los Ecos despertados que pueden interferir.
 * @returns {string[]}
 */
export function getInterferenceCandidates() {
  return getAwakenedEcos().map(e => e.id);
}

/**
 * Programa una interferencia para un Eco en un turno futuro.
 * @param {string} ecoId
 * @param {number} delayTurns
 */
export function scheduleEcoInterference(ecoId, delayTurns) {
  initEcoState();
  G.ecoScheduled = { id: ecoId, scheduledTurn: (G.turn || 0) + delayTurns };
}

/**
 * Limpia la interferencia programada.
 */
export function clearEcoSchedule() {
  G.ecoScheduled = null;
}

/**
 * Incrementa el contador de turnos sin interferencia.
 */
export function tickEcoInterferenceCounter() {
  initEcoState();
  G.ecoTurnsSinceLastInterference = (G.ecoTurnsSinceLastInterference || 0) + 1;
}

/**
 * Devuelve la personalidad de un Eco.
 * @param {string} ecoId
 * @returns {object|undefined}
 */
export function getEcoPersona(ecoId) {
  return ECO_PERSONALITIES[ecoId];
}

/**
 * Construye el prompt para una interferencia de Eco.
 * @param {string} ecoId
 * @param {string} lastTurnsText
 * @returns {string|null}
 */
export function buildInterferencePrompt(ecoId, lastTurnsText = '') {
  const eco = G.ecos.find(e => e.id === ecoId);
  const persona = ECO_PERSONALITIES[ecoId];
  if (!eco || !persona) return null;

  return `[ECO_INTERFERENCE — ${persona.name}]
Eres ${persona.name}, una conciencia atrapada dentro del séptimo invocado. Tu voz: ${persona.voice}. Tu trauma: ${eco.trauma}.
Contexto reciente de la historia: "${lastTurnsText || 'el jugador explora el mundo'}"

Genera UNA línea de interferencia — máx 20 palabras — que ${persona.name} dice o susurra desde dentro.
Debe sonar como una voz interior, no como narración externa. Coherente con su personalidad y trauma.
No uses comillas. No uses "digo" ni "susurra". Solo la línea directa.`;
}

/**
 * Resuelve el final de ECO si está disponible.
 * @param {string} endingId
 * @returns {{ok:true, ending:object}|{ok:false, error:string}}
 */
export function resolveEcoEnding(endingId) {
  const story = STORIES_DATA.eco;
  if (!story) return { ok: false, error: 'Historia ECO no encontrada.' };

  const endings = story.cycle.endings;
  const ending = Array.isArray(endings) ? endings.find(e => e.id === endingId) : endings[endingId];
  if (!ending) return { ok: false, error: `Final ${endingId} no encontrado.` };

  // Validaciones narrativas mínimas.
  const awakenedCount = G.ecos?.length || 0;
  if (endingId === 'eco_testigo' && hasEco('sexto')) {
    return { ok: false, error: 'El final Testigo requiere que el Sexto no haya despertado.' };
  }
  if (endingId === 'eco_consumido' && awakenedCount < 4) {
    return { ok: false, error: 'El final Consumido requiere al menos 4 Ecos despertados.' };
  }

  G.ecoFlags.ending = endingId;
  recordWorldEvent({
    id: `eco_ending_${endingId}`,
    type: 'eco_ending',
    title: `ECO: ${ending.name}`,
    desc: ending.description,
    storyId: 'eco',
    global: true,
  });

  triggerGlobalEvent('eco_awakened', { storyId: 'eco', tag: 'eco_awakened' });

  return { ok: true, ending };
}
