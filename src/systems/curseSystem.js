// ═══════════════════════════════════════════════════════════
// Sistema de Maldición — La Maldición Heredada
// ═══════════════════════════════════════════════════════════
//
// Gestiona la cuenta regresiva de 21 días, la corrupción,
// los alivios temporales y la resolución de finales.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { STORIES_DATA } from '../data/stories.js';
import { recordWorldEvent, triggerGlobalEvent } from '../controllers/worldMemoryController.js';

export const MAX_CURSE_DAYS = 21;

/**
 * Inicializa el estado progresivo de La Maldición Heredada.
 */
export function initMaldicionState() {
  if (typeof G.curseDaysLeft !== 'number') G.curseDaysLeft = MAX_CURSE_DAYS;
  if (typeof G.curseProgress !== 'number') G.curseProgress = 0;
  if (!G.maldicionFlags || typeof G.maldicionFlags !== 'object') {
    G.maldicionFlags = {
      aliviosUsados: 0,
      reyConfrontado: false,
      sacrificios: 0,
      ending: null,
    };
  }
}

/**
 * Calcula el progreso de corrupción a partir de los días restantes.
 * @returns {number}
 */
export function getCurseProgress() {
  const days = G.curseDaysLeft ?? MAX_CURSE_DAYS;
  return Math.min(100, Math.max(0, Math.round(((MAX_CURSE_DAYS - days) / MAX_CURSE_DAYS) * 100)));
}

/**
 * Avanza el tiempo de la maldición.
 * @param {number} days
 * @returns {{ok:boolean, daysLeft:number, consumed:boolean}}
 */
export function advanceCurse(days) {
  initMaldicionState();
  G.curseDaysLeft = Math.max(0, (G.curseDaysLeft ?? MAX_CURSE_DAYS) - Math.max(0, days));
  G.curseProgress = getCurseProgress();

  recordWorldEvent({
    type: 'curse_advanced',
    title: 'La maldición avanza',
    desc: `Pasaron ${days} día(s). Quedan ${G.curseDaysLeft} día(s).`,
    storyId: 'maldicion',
  });

  return { ok: true, daysLeft: G.curseDaysLeft, consumed: G.curseDaysLeft <= 0 };
}

/**
 * Usa un alivio temporal para ganar días, a costa de corrupción.
 * @param {number} daysGained
 * @param {string} [costDesc]
 * @returns {{ok:true, daysLeft:number}|{ok:false, error:string}}
 */
export function useRelief(daysGained, costDesc = '') {
  initMaldicionState();
  if (daysGained <= 0) return { ok: false, error: 'El alivio debe ganar al menos un día.' };

  G.curseDaysLeft = Math.min(MAX_CURSE_DAYS, (G.curseDaysLeft ?? MAX_CURSE_DAYS) + daysGained);
  G.curseProgress = getCurseProgress();
  G.maldicionFlags.aliviosUsados += 1;

  recordWorldEvent({
    type: 'curse_relief',
    title: 'Alivio temporal usado',
    desc: costDesc || `Se ganaron ${daysGained} día(s). Alivios usados: ${G.maldicionFlags.aliviosUsados}.`,
    storyId: 'maldicion',
  });

  return { ok: true, daysLeft: G.curseDaysLeft };
}

/**
 * Registra que el jugador confrontó al rey.
 */
export function markKingConfronted() {
  initMaldicionState();
  G.maldicionFlags.reyConfrontado = true;
}

/**
 * Registra un sacrificio realizado para contener la maldición.
 */
export function addSacrifice() {
  initMaldicionState();
  G.maldicionFlags.sacrificios += 1;
}

/**
 * Resuelve el final de La Maldición Heredada si está disponible.
 * @param {string} endingId
 * @returns {{ok:true, ending:object}|{ok:false, error:string}}
 */
export function resolveMaldicionEnding(endingId) {
  const story = STORIES_DATA.maldicion;
  if (!story) return { ok: false, error: 'Historia La Maldición Heredada no encontrada.' };

  const endings = story.cycle.endings;
  const ending = Array.isArray(endings) ? endings.find(e => e.id === endingId) : endings[endingId];
  if (!ending) return { ok: false, error: `Final ${endingId} no encontrado.` };

  const daysLeft = G.curseDaysLeft ?? 0;
  const progress = G.curseProgress ?? 0;
  const flags = G.maldicionFlags;

  if (endingId === 'maldicion_rompida' && (daysLeft <= 0 || progress >= 90)) {
    return { ok: false, error: 'Cadena Rota requiere días restantes y corrupción no extrema.' };
  }
  if (endingId === 'maldicion_sellada' && flags.sacrificios < 1) {
    return { ok: false, error: 'Sello Viviente requiere al menos un sacrificio.' };
  }
  if (endingId === 'maldicion_rey' && !flags.reyConfrontado) {
    return { ok: false, error: 'El Pecado Regresa requiere haber confrontado al rey.' };
  }
  if (endingId === 'maldicion_heredada' && flags.aliviosUsados > 2) {
    return { ok: false, error: 'No puedes heredar la maldición si has usado demasiados alivios.' };
  }

  G.maldicionFlags.ending = endingId;
  recordWorldEvent({
    id: `maldicion_ending_${endingId}`,
    type: 'maldicion_ending',
    title: `Maldición Heredada: ${ending.name}`,
    desc: ending.description,
    storyId: 'maldicion',
    global: true,
  });

  if (endingId === 'maldicion_sellada') {
    triggerGlobalEvent('curse_sealed', { storyId: 'maldicion', ending: 'maldicion_sellada' });
  }

  return { ok: true, ending };
}
