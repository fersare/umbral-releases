// ═══════════════════════════════════════════════════════════
// Skill Checks — Sistema de tiradas de dados visibles
// ═══════════════════════════════════════════════════════════
//
// Resolución simple: 1d20 + bonificador vs DC (dificultad).
// 20 natural = éxito crítico. 1 natural = fracaso crítico.
// Se integra con el estado global para leer stats del jugador.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';

/**
 * Lanza un dado de N caras.
 * @param {number} sides
 * @returns {number}
 */
export function rollDie(sides = 20) {
  if (!Number.isInteger(sides) || sides < 1) {
    throw new Error(`rollDie: lados inválidos (${sides})`);
  }
  return Math.floor(Math.random() * sides) + 1;
}

/**
 * Realiza una tirada de habilidad contra una dificultad.
 *
 * @param {object} params
 * @param {string} [params.stat] — stat base: 'str','mag','agi','vit' o null para tirada plana
 * @param {number} [params.bonus=0] — bonificador situacional
 * @param {number} params.dc — dificultad (1-30)
 * @param {string} [params.label='Check']
 * @returns {{success:boolean, criticalSuccess:boolean, criticalFailure:boolean, roll:number, total:number, dc:number, label:string, statBonus:number}}
 */
export function skillCheck({ stat, bonus = 0, dc, label = 'Check' }) {
  if (typeof dc !== 'number' || dc < 1) {
    throw new Error(`skillCheck: DC inválido (${dc})`);
  }

  const roll = rollDie(20);
  const statBonus = stat && G[stat] ? Math.floor(G[stat] / 4) : 0;
  const total = roll + statBonus + bonus;

  const criticalSuccess = roll === 20;
  const criticalFailure = roll === 1;
  const success = criticalSuccess || (!criticalFailure && total >= dc);

  return {
    success,
    criticalSuccess,
    criticalFailure,
    roll,
    total,
    dc,
    label,
    statBonus,
    bonus,
  };
}

/**
 * Formatea el resultado de una tirada para mostrar al jugador.
 * @param {object} result
 * @returns {string}
 */
export function formatSkillCheckResult(result) {
  const { roll, total, dc, label, statBonus, bonus, success, criticalSuccess, criticalFailure } = result;
  const parts = [];
  if (statBonus) parts.push(`stat +${statBonus}`);
  if (bonus) parts.push(`mod +${bonus}`);
  const modifierText = parts.length ? ` (${parts.join(', ')})` : '';

  if (criticalSuccess) return `🎲 ${label}: ¡20 CRÍTICO! (${total} vs DC ${dc})`;
  if (criticalFailure) return `🎲 ${label}: ¡1 CRÍTICO FRACASO! (${total} vs DC ${dc})`;
  return `🎲 ${label}: ${roll}${modifierText} = ${total} vs DC ${dc} → ${success ? 'ÉXITO' : 'FRACASO'}`;
}

/**
 * Determina la dificultad en texto según el DC.
 * @param {number} dc
 * @returns {string}
 */
export function difficultyLabel(dc) {
  if (dc <= 5)  return 'Muy fácil';
  if (dc <= 10) return 'Fácil';
  if (dc <= 15) return 'Moderado';
  if (dc <= 20) return 'Difícil';
  if (dc <= 25) return 'Muy difícil';
  return 'Legendario';
}
