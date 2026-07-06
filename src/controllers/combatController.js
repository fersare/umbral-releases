// ═══════════════════════════════════════════════════════════
// CombatController
// ═══════════════════════════════════════════════════════════
//
// Fachada de coordinación para el sistema de combate. Expone una
// interfaz unificada para que app.js no dependa directamente del
// módulo interno de combate.
//
// La lógica concreta sigue en `src/combat/combat.js`; este controlador
// solo adapta nombres, agrupa funciones relacionadas y sirve como
// punto de entrada estable para el resto de la aplicación.
// ═══════════════════════════════════════════════════════════

import {
  startCombat,
  beginBattle,
  endCombat,
  combatAction,
  useSkill,
  useCombatItem,
  triggerAistairDeath,
  roll,
  stopEnemyLoop,
  startEnemyLoop,
  tickCombatPassive,
  executeEnemyAction,
  getEnemyPattern,
  selectEnemyAttack,
  allyAttackPhase,
  enemyTurn,
  getEnemyCooldown,
  getEnemyStatBudget,
  clampEnemyStats,
  checkBossSkillDrop,
  playerActionCooldown,
  applyPassiveOnAttack,
  applyPassiveOnHit,
  getNigroBonus,
  getCazadorFirstStrike,
} from '../combat/combat.js';

export {
  startCombat,
  beginBattle,
  endCombat,
  combatAction,
  useSkill,
  useCombatItem,
  triggerAistairDeath,
  roll,
  stopEnemyLoop,
  startEnemyLoop,
  tickCombatPassive,
  executeEnemyAction,
  getEnemyPattern,
  selectEnemyAttack,
  allyAttackPhase,
  enemyTurn,
  getEnemyCooldown,
  getEnemyStatBudget,
  clampEnemyStats,
  checkBossSkillDrop,
  playerActionCooldown,
  applyPassiveOnAttack,
  applyPassiveOnHit,
  getNigroBonus,
  getCazadorFirstStrike,
};

/**
 * Inicializa el combate con un enemigo y comienza la batalla.
 * @param {object} enemyData
 * @returns {object}
 */
export function enterCombat(enemyData) {
  const combatState = startCombat(enemyData);
  beginBattle();
  return combatState;
}

/**
 * Resuelve un turno completo de aliados.
 * @param {Function} callback
 */
export function runAllyPhase(callback) {
  allyAttackPhase(callback);
}

/**
 * Resuelve el turno del enemigo.
 */
export function runEnemyPhase() {
  enemyTurn();
}
