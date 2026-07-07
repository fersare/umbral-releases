// ═══════════════════════════════════════════════════════════
// BALANCE — Fase 9
// ═══════════════════════════════════════════════════════════
//
// Curvas y fórmulas centralizadas para recompensas de combate,
// progresión de nivel y economía. Así se evita dispersar números
// mágicos por todo el código.
// ═══════════════════════════════════════════════════════════

/**
 * Calcula el multiplicador de dificultad de un enemigo según su HP
 * relativo al del jugador.
 * @param {number} enemyMaxHp
 * @param {number} playerMaxHp
 * @param {boolean} [isBoss]
 * @returns {number}
 */
export function computeDifficultyMult(enemyMaxHp, playerMaxHp, isBoss = false) {
  if (!playerMaxHp || playerMaxHp <= 0) return 1.0;
  const ratio = enemyMaxHp / playerMaxHp;
  // Los jefes tienen más HP, pero no premiamos excesivamente la relación.
  const base = isBoss ? ratio * 0.9 : ratio;
  return Math.max(0.5, Math.min(2.0, base));
}

/**
 * Calcula las recompensas base de combate.
 * @param {object} params
 * @param {number} params.enemyMaxHp
 * @param {number} params.playerMaxHp
 * @param {boolean} [params.isBoss]
 * @param {number} [params.luckBonus] 0-1 mejora el oro
 * @returns {{xp:number, gold:number, difficultyMult:number}}
 */
export function computeCombatRewards({ enemyMaxHp, playerMaxHp, isBoss = false, luckBonus = 0 }) {
  const difficultyMult = computeDifficultyMult(enemyMaxHp, playerMaxHp, isBoss);

  // XP: mitad del HP del enemigo + variable para evitar grindeo plano.
  const xp = Math.floor((enemyMaxHp / 2 + roll(10, 25)) * difficultyMult);

  // Oro: ~12.5% del HP del enemigo + variable, escalado por suerte.
  const goldBase = Math.floor((enemyMaxHp / 8 + roll(5, 15)) * difficultyMult);
  const gold = Math.floor(goldBase * (1 + Math.max(0, Math.min(1, luckBonus))));

  return { xp, gold, difficultyMult };
}

/**
 * XP necesaria para subir del nivel actual al siguiente.
 * Curva suave: sube más rápido en niveles altos.
 * @param {number} currentLevel
 * @returns {number}
 */
export function xpToNextLevel(currentLevel) {
  const lv = Math.max(1, currentLevel);
  return Math.floor(100 * Math.pow(lv, 1.35) + 50 * lv);
}

/**
 * Calcula el oro/XP finales aplicando el multiplicador de rango de combate.
 * @param {number} base
 * @param {number} rankMult
 * @returns {number}
 */
export function applyRankMultiplier(base, rankMult) {
  return Math.floor(base * rankMult);
}

/**
 * Escala una recompensa base según el nivel del jugador para evitar
 * que misiones antiguas queden obsoletas.
 * @param {number} base
 * @param {number} playerLevel
 * @returns {number}
 */
export function scaleRewardByLevel(base, playerLevel) {
  const lv = Math.max(1, playerLevel);
  return Math.floor(base * (1 + (lv - 1) * 0.05));
}

/**
 * Devuelve un valor de reputación ajustado por dificultad narrativa.
 * @param {number} base
 * @param {number} tension 0-10
 * @returns {number}
 */
export function scaleReputationByTension(base, tension) {
  const t = Math.max(0, Math.min(10, tension || 0));
  return Math.round(base * (1 + t * 0.1));
}

function roll(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
