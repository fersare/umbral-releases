// ═══════════════════════════════════════════════════════════
// SISTEMA DE RANGOS DE GREMIO — Aventurero Desde Cero
// ═══════════════════════════════════════════════════════════
//
// Progresión F → SSS+ con puntos de gremio, requisitos de
// examen/torneo y desbloqueos por rango.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { showNotif, showToast } from '../ui/notifications.js';
import { changeReputation } from '../controllers/economyController.js';
import { recordWorldEvent } from '../controllers/worldMemoryController.js';

/**
 * Definición de rangos de gremio.
 * @type {Array<{id:string, label:string, minPoints:number, exam:boolean, tournament:boolean, minLevel:number, rewards:{gold:number, xp:number, reputation:number}, unlocks:string[]}>}
 */
export const GUILD_RANKS = [
  { id: 'F',  label: 'Rango F',  minPoints: 0,   exam: false, tournament: false, minLevel: 1,  rewards: { gold: 0, xp: 0, reputation: 0 }, unlocks: ['miredan','gremio_miredan','tablón_misiones','bosque_vaeldor'] },
  { id: 'E',  label: 'Rango E',  minPoints: 80,  exam: false, tournament: false, minLevel: 2,  rewards: { gold: 30, xp: 50, reputation: 2 }, unlocks: ['colina_lobos'] },
  { id: 'D',  label: 'Rango D',  minPoints: 200, exam: true,  tournament: false, minLevel: 4,  rewards: { gold: 80, xp: 120, reputation: 5 }, unlocks: ['cueva_orcos'] },
  { id: 'C',  label: 'Rango C',  minPoints: 400, exam: true,  tournament: false, minLevel: 7,  rewards: { gold: 150, xp: 250, reputation: 8 }, unlocks: ['camino_arethon','ciudad_arethon','mercado_arethon'] },
  { id: 'B',  label: 'Rango B',  minPoints: 700, exam: true,  tournament: true,  minLevel: 10, rewards: { gold: 300, xp: 450, reputation: 12 }, unlocks: ['gremio_central_arethon'] },
  { id: 'A',  label: 'Rango A',  minPoints: 1100, exam: true, tournament: true,  minLevel: 14, rewards: { gold: 500, xp: 700, reputation: 18 }, unlocks: ['coliseo','barrio_noble'] },
  { id: 'S',  label: 'Rango S',  minPoints: 1600, exam: true, tournament: true,  minLevel: 18, rewards: { gold: 800, xp: 1000, reputation: 25 }, unlocks: ['catacumbas'] },
  { id: 'SS', label: 'Rango SS', minPoints: 2200, exam: true, tournament: true,  minLevel: 22, rewards: { gold: 1200, xp: 1400, reputation: 35 }, unlocks: ['frontera_norte','paso_montana','ruinas_antiguas'] },
  { id: 'SSS', label: 'Rango SSS', minPoints: 3000, exam: true, tournament: true, minLevel: 26, rewards: { gold: 2000, xp: 2000, reputation: 50 }, unlocks: ['muro_norte','tierras_monstruos'] },
  { id: 'SSS+', label: 'Rango SSS+', minPoints: 4000, exam: true, tournament: true, minLevel: 30, rewards: { gold: 5000, xp: 5000, reputation: 80 }, unlocks: [] },
];

const RANK_ORDER = GUILD_RANKS.map(r => r.id);

export function getRankDefinition(rankId) {
  return GUILD_RANKS.find(r => r.id === rankId) || GUILD_RANKS[0];
}

export function getCurrentRankIndex() {
  return RANK_ORDER.indexOf(G.guildRank || 'F');
}

/**
 * Añade puntos de gremio y, si corresponde, eleva automáticamente los rangos
 * que no requieren examen (F→E). Los rangos con examen/torneo quedan pendientes.
 * @param {number} amount
 * @param {string} source
 */
export function addGuildRankPoints(amount, source = '') {
  if (G.storyId !== 'aventurero') return { rankUp: false, pendingExam: false };
  if (typeof G.guildRankPoints !== 'number') G.guildRankPoints = 0;

  G.guildRankPoints += amount;

  const currentIdx = getCurrentRankIndex();
  const next = GUILD_RANKS[currentIdx + 1];
  if (!next) return { rankUp: false, pendingExam: false };

  if (G.guildRankPoints >= next.minPoints && !next.exam) {
    promoteToRank(next.id);
    return { rankUp: true, newRank: next.id, pendingExam: false };
  }

  if (G.guildRankPoints >= next.minPoints && next.exam) {
    return { rankUp: false, pendingExam: true, nextRank: next.id };
  }

  return { rankUp: false, pendingExam: false };
}

/**
 * Intenta promover al siguiente rango. Requiere examen/torneo si aplica.
 * @param {{examPassed?:boolean, tournamentWon?:boolean}} opts
 * @returns {{ok:boolean, reason?:string, newRank?:string}}
 */
export function tryPromote(opts = {}) {
  if (G.storyId !== 'aventurero') return { ok: false, reason: 'No estás en Aventurero Desde Cero.' };

  const currentIdx = getCurrentRankIndex();
  const next = GUILD_RANKS[currentIdx + 1];
  if (!next) return { ok: false, reason: 'Has alcanzado el rango máximo.' };

  if (G.guildRankPoints < next.minPoints) {
    return { ok: false, reason: `Necesitas ${next.minPoints} puntos de gremio. Tienes ${G.guildRankPoints}.` };
  }
  if (G.level < next.minLevel) {
    return { ok: false, reason: `Necesitas nivel ${next.minLevel}.` };
  }
  if (next.exam && !opts.examPassed) {
    return { ok: false, reason: `Debes superar el examen de rango ${next.id}.` };
  }
  if (next.tournament && !opts.tournamentWon) {
    return { ok: false, reason: `Debes ganar un torneo de ascenso en el coliseo.` };
  }

  promoteToRank(next.id);
  return { ok: true, newRank: next.id };
}

function promoteToRank(rankId) {
  const rank = getRankDefinition(rankId);
  G.guildRank = rankId;
  G.gold += rank.rewards.gold;
  G.xp += rank.rewards.xp;
  changeReputation('gremio_aventureros', rank.rewards.reputation);

  showToast('Ascenso de rango', `¡Has alcanzado ${rank.label}!`, { type: 'success', icon: '🛡️' });
  showNotif(`🛡️ Ascenso de gremio: ${rank.label}`, 'lvl');

  recordWorldEvent({
    type: 'story',
    tag: `aventurero_rank_${rankId}`,
    title: `Ascenso a ${rank.label}`,
    desc: `${G.playerName} alcanzó ${rank.label} en el Gremio de Aventureros.`,
    storyId: 'aventurero',
  });
}

/**
 * Devuelve los desbloqueos del rango actual y anteriores.
 * @returns {string[]}
 */
export function getUnlockedZones() {
  const idx = getCurrentRankIndex();
  const unlocked = new Set();
  for (let i = 0; i <= idx; i++) {
    GUILD_RANKS[i].unlocks.forEach(z => unlocked.add(z));
  }
  return Array.from(unlocked);
}

/**
 * Verifica si una zona está desbloqueada para el rango actual.
 * @param {string} zoneId
 * @returns {boolean}
 */
export function isZoneUnlocked(zoneId) {
  return getUnlockedZones().includes(zoneId);
}

/**
 * Resumen del progreso de rango.
 */
export function getGuildRankSummary() {
  const idx = getCurrentRankIndex();
  const current = GUILD_RANKS[idx];
  const next = GUILD_RANKS[idx + 1];
  return {
    rank: G.guildRank,
    label: current.label,
    points: G.guildRankPoints,
    nextRank: next?.id || null,
    pointsNeeded: next ? Math.max(0, next.minPoints - G.guildRankPoints) : 0,
    unlockedZones: getUnlockedZones(),
    canPromote: next ? G.guildRankPoints >= next.minPoints && G.level >= next.minLevel : false,
    requiresExam: next?.exam || false,
    requiresTournament: next?.tournament || false,
  };
}
