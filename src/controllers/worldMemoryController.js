// ═══════════════════════════════════════════════════════════
// WorldMemoryController — Fase 6 (robustecida)
// ═══════════════════════════════════════════════════════════
//
// Registro persistente de eventos importantes del mundo.
// WorldMemory es la capa de consecuencias a largo plazo: decisiones,
// muertes, destrucciones, ascensos y caídas que afectan futuras historias.
//
// Incluye validación de esquema simple (sin dependencias externas) y
// un registro de GLOBAL_WORLD_EVENTS para hitos cross-historia.
//
// No contiene UI; solo lectura/escritura de memoria mundial.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import {
  changeReputation,
  changeFactionPower,
  setZoneControl,
} from './economyController.js';
import { setZoneState } from './mapController.js';
import { saveSharedWorldStateFromGame } from '../systems/sharedWorldState.js';

// ═══════════════════════════════════════════════════════════
// ERRORES DE VALIDACIÓN
// ═══════════════════════════════════════════════════════════

class WorldMemoryValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WorldMemoryValidationError';
  }
}

function fail(message) {
  throw new WorldMemoryValidationError(message);
}

// ═══════════════════════════════════════════════════════════
// VALIDADORES DE ESQUEMA SIMPLE
// ═══════════════════════════════════════════════════════════

function assertObject(value, name) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    fail(`${name} debe ser un objeto.`);
  }
}

function assertString(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (typeof value !== 'string') fail(`${name} debe ser un string.`);
}

function assertOptionalString(value, name) {
  assertString(value, name, false);
}

function assertBoolean(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (typeof value !== 'boolean') fail(`${name} debe ser un booleano.`);
}

function assertOptionalBoolean(value, name) {
  assertBoolean(value, name, false);
}

function assertNumber(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (typeof value !== 'number' || Number.isNaN(value)) {
    fail(`${name} debe ser un número.`);
  }
}

function assertArray(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (!Array.isArray(value)) fail(`${name} debe ser un array.`);
}

// ═══════════════════════════════════════════════════════════
// GLOBAL_WORLD_EVENTS — hitos cross-historia
// ═══════════════════════════════════════════════════════════

/**
 * Registro de eventos globales cross-historia.
 * Cada entrada define su condición de activación (historia + final/tag)
 * y efectos opcionales sobre facciones/zonas.
 */
export const GLOBAL_WORLD_EVENTS = {
  eco_awakened: {
    id: 'eco_awakened',
    name: 'Despertar de los Ecos',
    desc: 'Los Ecos de los seis invocados anteriores han despertado. Vaelith ya no puede ignorar el ciclo.',
    condition: { storyId: 'eco', tag: 'eco_awakened' },
    effects: {
      reputation: { eruditos_vaelith: 10, secta_umbral: -5 },
      factionPower: { eruditos_vaelith: 8, secta_umbral: -4 },
    },
  },
  god_redeemed: {
    id: 'god_redeemed',
    name: 'Redención Divina',
    desc: 'Un dios caído recuperó su identidad y eligió la compasión. Aeturnis tiembla ante su regreso.',
    condition: { storyId: 'dios_roto', ending: 'dios_roto_redencion' },
    effects: {
      reputation: { justicieros_dios: 15, templos_aeturnis: 8, exterminadores_dios: -10 },
      factionPower: { justicieros_dios: 10, templos_aeturnis: 5 },
    },
  },
  curse_sealed: {
    id: 'curse_sealed',
    name: 'Sello Viviente',
    desc: 'La maldición del rey de Aldenmoor fue sellada dentro de un cuerpo dispuesto. La Corona pierde su arma secreta.',
    condition: { storyId: 'maldicion', ending: 'maldicion_sellada' },
    effects: {
      reputation: { aliados_sombra: 12, corona_aldenmoor: -10 },
      factionPower: { aliados_sombra: 8, corona_aldenmoor: -6 },
    },
  },
  scar_war: {
    id: 'scar_war',
    name: 'Guerra de Cicatrices',
    desc: 'El sistema de marcas de Velcarn colapsó. Cazadores y marcados libran una guerra sin cuartel.',
    condition: { storyId: 'cicatriz', tag: 'scar_war' },
    effects: {
      reputation: { cazadores_cicatriz: -8, marcados_velcarn: 10 },
      factionPower: { cazadores_cicatriz: -6, marcados_velcarn: 8 },
    },
  },
  tyrant_rejected: {
    id: 'tyrant_rejected',
    name: 'Rechazo al Héroe Tirano',
    desc: 'El Recipiente negó su cuerpo al régimen del Héroe Tirano. La Resistencia del Umbral respira con esperanza.',
    condition: { storyId: 'recipiente', tag: 'tyrant_rejected' },
    effects: {
      reputation: { resistencia_umbral: 15, ley_heroe: -12 },
      factionPower: { resistencia_umbral: 10, ley_heroe: -8 },
    },
  },
  umbral_broken: {
    id: 'umbral_broken',
    name: 'Umbral Roto',
    desc: 'La puerta entre mundos se abrió. Los ecos del pasado y del futuro se derraman sobre el presente.',
    condition: { storyId: 'recipiente', ending: 'recipiente_ruptura' },
    effects: {
      reputation: { umbral: 10, secta_umbral: 8 },
      factionPower: { umbral: 12, secta_umbral: 6 },
      zoneState: { grieta_tiempo: 'corrupted', puerta_umbral: 'corrupted' },
    },
  },
};

// ═══════════════════════════════════════════════════════════
// INICIALIZACIÓN
// ═══════════════════════════════════════════════════════════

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
      globalEventsTriggered: [],
    };
  }
  if (!Array.isArray(G.worldState.memory.globalEventsTriggered)) {
    G.worldState.memory.globalEventsTriggered = [];
  }
}

// ═══════════════════════════════════════════════════════════
// REGISTRO DE EVENTOS MUNDIALES
// ═══════════════════════════════════════════════════════════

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
 * @param {boolean} [event.global]
 */
export function recordWorldEvent(event) {
  assertObject(event, 'event');
  assertString(event.type, 'event.type');
  assertString(event.title, 'event.title');
  assertOptionalString(event.desc, 'event.desc');
  assertOptionalString(event.id, 'event.id');
  assertOptionalString(event.storyId, 'event.storyId');
  assertOptionalString(event.zoneId, 'event.zoneId');
  assertOptionalString(event.npcName, 'event.npcName');
  assertOptionalString(event.factionId, 'event.factionId');
  assertOptionalBoolean(event.global, 'event.global');

  initWorldMemory();
  const record = {
    id: event.id || `wm_${Date.now()}`,
    type: event.type || 'generic',
    title: event.title || 'Evento mundial',
    desc: event.desc || '',
    storyId: event.storyId ?? G.storyId ?? null,
    zoneId: event.zoneId || null,
    npcName: event.npcName || null,
    factionId: event.factionId || null,
    day: G.time?.day ?? 1,
    global: event.global === true,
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
  assertString(zoneId, 'zoneId');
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
  assertString(npcName, 'npcName');
  assertOptionalString(storyId, 'storyId');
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
  assertString(factionId, 'factionId');
  if (status !== 'risen' && status !== 'fallen') {
    fail("status debe ser 'risen' o 'fallen'.");
  }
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
  assertString(storyId, 'storyId');
  assertOptionalString(ending, 'ending');
  initWorldMemory();
  if (!G.worldState.memory.completedStories.find(s => s.storyId === storyId)) {
    G.worldState.memory.completedStories.push({ storyId, ending, day: G.time?.day ?? 1 });
    recordWorldEvent({
      type: 'story_completed',
      title: 'Historia completada',
      desc: `La historia ${storyId} ha sido completada.${ending ? ' Final: ' + ending : ''}`,
      storyId,
    });
    saveSharedWorldStateFromGame();
  }
}

/**
 * Registra una decisión clave.
 * @param {object} choice
 */
export function recordKeyChoice(choice) {
  assertObject(choice, 'choice');
  assertOptionalString(choice.id, 'choice.id');
  assertOptionalString(choice.text, 'choice.text');
  assertOptionalString(choice.category, 'choice.category');
  initWorldMemory();
  G.worldState.memory.keyChoices.push({
    id: choice.id || `kc_${Date.now()}`,
    text: choice.text || '',
    category: choice.category || 'general',
    day: G.time?.day ?? 1,
  });
}

// ═══════════════════════════════════════════════════════════
// EVENTOS GLOBALES CROSS-HISTORIA
// ═══════════════════════════════════════════════════════════

/**
 * Devuelve la definición de un evento global por id.
 * @param {string} eventId
 * @returns {object|undefined}
 */
export function getGlobalEventDefinition(eventId) {
  return GLOBAL_WORLD_EVENTS[eventId];
}

/**
 * Aplica los efectos mecánicos de un evento global.
 * @param {object} effects
 */
function applyGlobalEventEffects(effects) {
  if (!effects) return;

  if (effects.reputation) {
    for (const [factionId, delta] of Object.entries(effects.reputation)) {
      changeReputation(factionId, delta);
    }
  }

  if (effects.factionPower) {
    for (const [factionId, delta] of Object.entries(effects.factionPower)) {
      changeFactionPower(factionId, delta);
    }
  }

  if (effects.zoneState) {
    for (const [zoneId, stateId] of Object.entries(effects.zoneState)) {
      setZoneState(zoneId, stateId);
    }
  }

  if (effects.zoneControl) {
    for (const [zoneId, factionId] of Object.entries(effects.zoneControl)) {
      setZoneControl(zoneId, factionId);
    }
  }
}

/**
 * Activa un evento global cross-historia si no ha sido activado antes.
 * @param {string} eventId
 * @param {object} [context]
 * @param {string} [context.storyId]
 * @param {string} [context.ending]
 * @param {string} [context.tag]
 * @returns {{ok:boolean, reason?:string, record?:object}}
 */
export function triggerGlobalEvent(eventId, context = {}) {
  assertString(eventId, 'eventId');
  assertObject(context, 'context');
  assertOptionalString(context.storyId, 'context.storyId');
  assertOptionalString(context.ending, 'context.ending');
  assertOptionalString(context.tag, 'context.tag');

  const globalEvent = GLOBAL_WORLD_EVENTS[eventId];
  if (!globalEvent) {
    return { ok: false, reason: `Evento global ${eventId} no existe.` };
  }

  initWorldMemory();

  if (G.worldState.memory.globalEventsTriggered.includes(eventId)) {
    return { ok: false, reason: `El evento global ${eventId} ya fue activado.` };
  }

  // Validar condición de activación si se provee contexto.
  const condition = globalEvent.condition;
  if (context.storyId && condition.storyId && context.storyId !== condition.storyId) {
    return {
      ok: false,
      reason: `El evento ${eventId} requiere la historia ${condition.storyId}.`,
    };
  }
  if (context.ending && condition.ending && context.ending !== condition.ending) {
    return {
      ok: false,
      reason: `El evento ${eventId} requiere el final ${condition.ending}.`,
    };
  }
  if (context.tag && condition.tag && context.tag !== condition.tag) {
    return {
      ok: false,
      reason: `El evento ${eventId} requiere el tag ${condition.tag}.`,
    };
  }

  G.worldState.memory.globalEventsTriggered.push(eventId);

  applyGlobalEventEffects(globalEvent.effects);

  const record = recordWorldEvent({
    id: `global_${eventId}`,
    type: 'global_event',
    title: globalEvent.name,
    desc: globalEvent.desc,
    storyId: context.storyId ?? null,
    global: true,
  });

  return { ok: true, record };
}

// ═══════════════════════════════════════════════════════════
// CONSULTA Y RESÚMENES
// ═══════════════════════════════════════════════════════════

/**
 * Devuelve la memoria mundial completa.
 * @returns {object}
 */
export function getWorldMemory() {
  initWorldMemory();
  return { ...G.worldState.memory };
}

/**
 * Devuelve solo los eventos marcados como globales.
 * @returns {object[]}
 */
export function getGlobalMemory() {
  initWorldMemory();
  return G.worldState.memory.events.filter(e => e.global === true);
}

/**
 * Genera un resumen textual de los eventos globales para prompts de IA.
 * @param {number} [limit]
 * @returns {string}
 */
export function summarizeGlobalMemory(limit = 6) {
  initWorldMemory();
  const events = getGlobalMemory().slice(-limit);
  if (events.length === 0) return 'No hay eventos globales registrados en el mundo.';
  return events.map(e => `- Día ${e.day}: ${e.title}. ${e.desc}`).join('\n');
}

/**
 * Devuelve eventos relevantes para una historia.
 * @param {string} storyId
 * @returns {object[]}
 */
export function getMemoryForStory(storyId) {
  assertString(storyId, 'storyId');
  initWorldMemory();
  return G.worldState.memory.events.filter(e => e.storyId === storyId || !e.storyId);
}

/**
 * Resume los efectos globales cross-historia relevantes para una historia.
 * Útil para adaptar el tono, las facciones y las zonas al iniciar una partida.
 * @param {string} storyId
 * @param {number} [eventLimit]
 * @returns {string}
 */
export function getCrossStoryImpact(storyId, eventLimit = 4) {
  assertString(storyId, 'storyId');
  initWorldMemory();

  const triggered = G.worldState.memory.globalEventsTriggered;
  if (!Array.isArray(triggered) || triggered.length === 0) {
    return 'Ningún evento global ha alterado el mundo todavía.';
  }

  const relevant = [];
  for (const eventId of triggered) {
    const def = GLOBAL_WORLD_EVENTS[eventId];
    if (!def) continue;
    // Si el evento pertenece a otra historia, es cross-historia.
    if (def.condition.storyId && def.condition.storyId !== storyId) {
      relevant.push(def);
    }
  }

  if (relevant.length === 0) {
    return 'Ningún evento global de otras historias afecta esta partida todavía.';
  }

  const selected = relevant.slice(-eventLimit);
  const lines = selected.map(
    e => `- ${e.name}: ${e.desc}${e.effects ? ' (efectos aplicados)' : ''}`
  );
  return `Ecos de otras historias que pesan sobre el mundo:\n${lines.join('\n')}`;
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
