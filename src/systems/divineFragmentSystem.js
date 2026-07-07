// ═══════════════════════════════════════════════════════════
// Sistema de Fragmentos Divinos — Dios Roto
// ═══════════════════════════════════════════════════════════
//
// Gestiona la recuperación de fragmentos de memoria divina,
// la estabilidad del poder, las explosiones descontroladas y
// la resolución de finales de Dios Roto.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { STORIES_DATA } from '../data/stories.js';
import { recordWorldEvent, triggerGlobalEvent } from '../controllers/worldMemoryController.js';

/**
 * Inicializa el estado progresivo de Dios Roto.
 */
export function initDiosRotoState() {
  if (typeof G.divineFragments !== 'number') G.divineFragments = 0;
  if (typeof G.divinePowerStability !== 'number') G.divinePowerStability = 20;
  if (typeof G.divineBursts !== 'number') G.divineBursts = 0;
  if (!G.diosRotoFlags || typeof G.diosRotoFlags !== 'object') {
    G.diosRotoFlags = {
      fragments: [],
      factionInfluence: { justicieros_dios: 0, temerosos_dios: 0, exterminadores_dios: 0 },
      confrontedSorvael: false,
      ending: null,
    };
  }
}

/**
 * Recupera un fragmento de divinidad.
 * @param {object} fragment
 * @param {string} fragment.name
 * @param {string} fragment.memory
 * @returns {{ok:true, fragment:object}|{ok:false}}
 */
export function collectFragment(fragment) {
  initDiosRotoState();
  if (!fragment || !fragment.name) return { ok: false };

  G.divineFragments = (G.divineFragments || 0) + 1;
  G.divinePowerStability = Math.min(100, (G.divinePowerStability || 0) + 8);
  G.diosRotoFlags.fragments.push({
    name: fragment.name,
    memory: fragment.memory || '',
    turn: G.turn || 0,
  });

  recordWorldEvent({
    type: 'divine_fragment',
    title: `Fragmento divino: ${fragment.name}`,
    desc: fragment.memory || `Se recuperó el fragmento ${fragment.name}.`,
    storyId: 'dios_roto',
  });

  return { ok: true, fragment };
}

/**
 * Registra una explosión de poder divino.
 * @param {object} burst
 * @param {string} burst.description
 * @param {number} [burst.stabilityGain]
 * @returns {{ok:true, burst:object}}
 */
export function triggerDivineBurst(burst) {
  initDiosRotoState();
  G.divineBursts = (G.divineBursts || 0) + 1;
  const gain = burst?.stabilityGain ?? 3;
  G.divinePowerStability = Math.min(100, (G.divinePowerStability || 0) + gain);

  recordWorldEvent({
    type: 'divine_burst',
    title: 'Poder divino descontrolado',
    desc: burst?.description || 'El poder divino explotó sin control.',
    storyId: 'dios_roto',
  });

  return { ok: true, burst };
}

/**
 * Modifica la influencia sobre una de las tres facciones.
 * @param {string} factionId
 * @param {number} delta
 */
export function shiftFactionInfluence(factionId, delta) {
  initDiosRotoState();
  const valid = ['justicieros_dios', 'temerosos_dios', 'exterminadores_dios'];
  if (!valid.includes(factionId)) return;
  G.diosRotoFlags.factionInfluence[factionId] =
    Math.max(-100, Math.min(100, (G.diosRotoFlags.factionInfluence[factionId] || 0) + delta));
}

/**
 * Devuelve la facción con mayor influencia.
 * @returns {{factionId:string, value:number}|null}
 */
export function getDominantFactionInfluence() {
  initDiosRotoState();
  const inf = G.diosRotoFlags.factionInfluence;
  let bestId = null;
  let bestVal = -Infinity;
  for (const [id, val] of Object.entries(inf)) {
    if (val > bestVal) {
      bestVal = val;
      bestId = id;
    }
  }
  return bestId ? { factionId: bestId, value: bestVal } : null;
}

/**
 * Resuelve el final de Dios Roto si está disponible.
 * @param {string} endingId
 * @returns {{ok:true, ending:object}|{ok:false, error:string}}
 */
export function resolveDiosRotoEnding(endingId) {
  const story = STORIES_DATA.dios_roto;
  if (!story) return { ok: false, error: 'Historia Dios Roto no encontrada.' };

  const endings = story.cycle.endings;
  const ending = Array.isArray(endings) ? endings.find(e => e.id === endingId) : endings[endingId];
  if (!ending) return { ok: false, error: `Final ${endingId} no encontrado.` };

  const stability = G.divinePowerStability || 0;
  const dominant = getDominantFactionInfluence();

  // Validaciones narrativas mínimas.
  if (endingId === 'dios_roto_redencion' && stability < 60) {
    return { ok: false, error: 'Redención requiere estabilidad divina alta (≥60).' };
  }
  if (endingId === 'dios_roto_tirania' && (!dominant || dominant.factionId !== 'exterminadores_dios' || dominant.value < 30)) {
    return { ok: false, error: 'La tiranía requiere que los Exterminadores hayan sido sometidos.' };
  }
  if (endingId === 'dios_roto_sorvael' && !G.diosRotoFlags.confrontedSorvael) {
    return { ok: false, error: 'El pacto con Sorvael requiere haberlo confrontado.' };
  }
  if (endingId === 'dios_roto_abismo' && stability >= 50) {
    return { ok: false, error: 'Despertar el Abismo requiere estabilidad baja (<50).' };
  }

  G.diosRotoFlags.ending = endingId;
  recordWorldEvent({
    id: `dios_roto_ending_${endingId}`,
    type: 'dios_roto_ending',
    title: `Dios Roto: ${ending.name}`,
    desc: ending.description,
    storyId: 'dios_roto',
    global: true,
  });

  if (endingId === 'dios_roto_redencion') {
    triggerGlobalEvent('god_redeemed', { storyId: 'dios_roto', ending: 'dios_roto_redencion' });
  }

  return { ok: true, ending };
}
