// ═══════════════════════════════════════════════════════════
// SISTEMA DE COLISEO — Aventurero Desde Cero
// ═══════════════════════════════════════════════════════════
//
// Genera oponentes, duelos y torneos de ascenso según el rango
// actual del jugador.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { showNotif, showToast } from '../ui/notifications.js';
import { addGuildRankPoints } from './guildRankSystem.js';

/**
 * Plantillas de oponentes por rango.
 * @type {Record<string, Array<{name:string, title:string, level:number, hp:number, str:number, agi:number, vit:number, reward:{gold:number, xp:number}}>>}
 */
export const COLOSSEUM_OPPONENTS = {
  F: [
    { name: 'Rex', title: 'Novato del Gremio', level: 2, hp: 60, str: 8, agi: 8, vit: 7, reward: { gold: 15, xp: 25 } },
    { name: 'Mina', title: 'Cazadora de aldeas', level: 2, hp: 55, str: 7, agi: 10, vit: 6, reward: { gold: 15, xp: 25 } },
  ],
  E: [
    { name: 'Tobias', title: 'Aventurero de rango E', level: 4, hp: 90, str: 11, agi: 10, vit: 9, reward: { gold: 35, xp: 55 } },
    { name: 'Kaela', title: 'Espadachina de feria', level: 5, hp: 95, str: 12, agi: 11, vit: 9, reward: { gold: 40, xp: 60 } },
  ],
  D: [
    { name: 'Brun', title: 'Veterano de rango D', level: 8, hp: 140, str: 16, agi: 12, vit: 14, reward: { gold: 80, xp: 110 } },
    { name: 'Sylas', title: 'Luchador de pozo', level: 9, hp: 130, str: 18, agi: 14, vit: 12, reward: { gold: 85, xp: 115 } },
  ],
  C: [
    { name: 'Veyra', title: 'Aventurera de rango C', level: 12, hp: 190, str: 20, agi: 18, vit: 17, reward: { gold: 150, xp: 180 } },
    { name: 'Donovan', title: 'Espadachín mercenario', level: 13, hp: 210, str: 22, agi: 16, vit: 19, reward: { gold: 160, xp: 190 } },
  ],
  B: [
    { name: 'Irina', title: 'Aspirante a los Diez', level: 16, hp: 280, str: 26, agi: 24, vit: 23, reward: { gold: 250, xp: 280 } },
    { name: 'Garrett', title: 'Campeón regional', level: 17, hp: 300, str: 28, agi: 22, vit: 25, reward: { gold: 270, xp: 300 } },
  ],
  A: [
    { name: 'Kira', title: 'La Lanza de Arethon', level: 21, hp: 400, str: 34, agi: 30, vit: 32, reward: { gold: 450, xp: 450 } },
    { name: 'Dorian', title: 'El Último de los Diez', level: 22, hp: 430, str: 36, agi: 28, vit: 34, reward: { gold: 480, xp: 480 } },
  ],
  S: [
    { name: 'Valthor', title: 'SS — El Muro Negro', level: 26, hp: 580, str: 44, agi: 34, vit: 42, reward: { gold: 700, xp: 650 } },
  ],
  SS: [
    { name: 'Aldric el Elegido', title: 'SS — Héroe Oficial', level: 30, hp: 750, str: 52, agi: 42, vit: 50, reward: { gold: 1000, xp: 900 } },
  ],
  SSS: [
    { name: 'El Antiguo SSS', title: 'Leyenda viviente', level: 35, hp: 1000, str: 60, agi: 50, vit: 58, reward: { gold: 1500, xp: 1200 } },
  ],
};

/**
 * Genera un duelo contra un oponente del rango indicado.
 * @param {string} [rank]
 * @returns {{ok:boolean, reason?:string, opponent?:object}}
 */
export function generateDuel(rank = null) {
  const targetRank = rank || G.guildRank || 'F';
  const pool = COLOSSEUM_OPPONENTS[targetRank];
  if (!pool || pool.length === 0) return { ok: false, reason: 'No hay oponentes para ese rango.' };

  const opponent = { ...pool[Math.floor(Math.random() * pool.length)], isDuel: true };
  return { ok: true, opponent };
}

/**
 * Resuelve un duelo del coliseo de forma determinista simplificada.
 * En el futuro se conectará con combatController; por ahora calcula
 * una probabilidad de victoria basada en stats y rango.
 *
 * @param {object} opponent
 * @returns {{ok:boolean, won:boolean, gold:number, xp:number}}
 */
export function resolveDuel(opponent) {
  if (!G.coliseumRecord) G.coliseumRecord = { wins: 0, losses: 0, currentTournament: null };

  const playerPower = (G.level * 15) + (G.str || 0) + (G.agi || 0) + (G.vit || 0);
  const enemyPower = (opponent.level * 14) + opponent.str + opponent.agi + opponent.vit;
  const winChance = Math.max(0.15, Math.min(0.9, playerPower / (playerPower + enemyPower + 5)));
  const won = Math.random() < winChance;

  if (won) {
    G.coliseumRecord.wins++;
    G.gold += opponent.reward.gold;
    G.xp += opponent.reward.xp;
    addGuildRankPoints(30, 'coliseum_win');
    showToast('Victoria en el Coliseo', `Derrotaste a ${opponent.name}`, { type: 'success', icon: '⚔️' });
    showNotif(`⚔️ Victoria: ${opponent.name} (+${opponent.reward.gold}g, ${opponent.reward.xp} XP)`, 'gold');
  } else {
    G.coliseumRecord.losses++;
    addGuildRankPoints(10, 'coliseum_loss');
    showNotif(`⚔️ Derrota ante ${opponent.name}. Perdiste la apuesta.`, 'system');
  }

  return { ok: true, won, gold: opponent.reward.gold, xp: opponent.reward.xp };
}

/**
 * Inicia un torneo de ascenso: tres duelos consecutivos del rango objetivo.
 * @param {string} targetRank
 * @returns {{ok:boolean, reason?:string, tournament?:object}}
 */
export function startTournament(targetRank) {
  if (G.coliseumRecord.currentTournament) {
    return { ok: false, reason: 'Ya tienes un torneo en curso.' };
  }
  const pool = COLOSSEUM_OPPONENTS[targetRank];
  if (!pool || pool.length === 0) return { ok: false, reason: 'No hay torneo para ese rango.' };

  const opponents = Array.from({ length: 3 }, () => ({ ...pool[Math.floor(Math.random() * pool.length)] }));
  G.coliseumRecord.currentTournament = {
    targetRank,
    round: 0,
    opponents,
    completed: false,
    won: false,
  };
  return { ok: true, tournament: G.coliseumRecord.currentTournament };
}

/**
 * Resuelve la siguiente ronda del torneo activo.
 * @returns {{ok:boolean, reason?:string, result?:object}}
 */
export function resolveTournamentRound() {
  const t = G.coliseumRecord?.currentTournament;
  if (!t) return { ok: false, reason: 'No hay torneo activo.' };
  if (t.completed) return { ok: false, reason: 'El torneo ya terminó.' };

  const opponent = t.opponents[t.round];
  const result = resolveDuel(opponent);
  t.round++;

  if (!result.won) {
    t.completed = true;
    t.won = false;
    G.coliseumRecord.currentTournament = null;
    return { ok: true, result: { ...result, tournamentWon: false, eliminated: true } };
  }

  if (t.round >= t.opponents.length) {
    t.completed = true;
    t.won = true;
    G.coliseumRecord.currentTournament = null;
    showToast('Torneo ganado', `¡Ganaste el torneo de rango ${t.targetRank}!`, { type: 'success', icon: '🏆' });
    return { ok: true, result: { ...result, tournamentWon: true, eliminated: false } };
  }

  return { ok: true, result: { ...result, tournamentWon: false, eliminated: false, nextRound: t.round + 1 } };
}

/**
 * Resumen del coliseo para UI.
 */
export function getColiseumSummary() {
  return {
    record: { ...G.coliseumRecord },
    duel: generateDuel(G.guildRank),
  };
}
