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

import { G } from '../state.js';
import {
  STANCES,
  STANCE_CHANGE_COOLDOWN,
  FOCUS_WINDOW_DURATION,
  COMBO_HIT_MAX,
  COMBO_DAMAGE_BONUS_PER_HIT,
  COMBO_DAMAGE_BONUS_MAX,
  COMBO_RESET_DELAY,
  DRAMA_MAX,
  DRAMA_GAIN_ON_HIT,
  DRAMA_GAIN_ON_PARRY,
  DRAMA_GAIN_ON_DODGE,
  DRAMA_GAIN_ON_DAMAGE_TAKEN,
  DRAMA_GAIN_ON_COMBO_MILESTONE,
  DRAMA_GAIN_ON_CRIT,
  DRAMA_GAIN_ON_KILL,
  DRAMA_GAIN_ON_PERFECT_PARRY,
  DRAMA_GAIN_ON_PERFECT_DODGE,
  HEROIC_DURATION_MS,
  HEROIC_DAMAGE_MULT,
  HEROIC_ATK_SPEED_MULT,
  HEROIC_DAMAGE_TAKEN_MULT,
  COMBO_SEQUENCES,
  DEFAULT_BOSS_PHASE_THRESHOLDS,
  BOSS_PHASE_ATK_MULT,
  DEFAULT_BOSS_PARTS,
  DEFAULT_ENVIRONMENT_OBJECTS,
  ALLY_ORDERS,
  RANK_MULTIPLIERS,
  RANK_SCORE_THRESHOLDS,
} from '../data/combat.js';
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
import { initCombatState, getCombatState, patchCombatState } from '../systems/combatState.js';
import { getEquipBonuses } from '../systems/equipment.js';
import { getActiveAllies } from './partyController.js';
import { logCombat, spawnDamageNumber, hitEnemyAvatar, stunEnemyAvatar } from '../ui/combatUI.js';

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

// ═══════════════════════════════════════════════════════════
// POSTURAS Y VENTANA DE ENFOQUE (Fase 2)
// ═══════════════════════════════════════════════════════════

/**
 * Cambia la postura de combate del jugador.
 * @param {string} stanceId
 * @returns {{ok:boolean, reason?:string, stance?:object}}
 */
export function changeStance(stanceId) {
  initCombatState();
  const cs = getCombatState();
  const now = Date.now();

  if (!STANCES[stanceId]) {
    return { ok: false, reason: 'Postura desconocida' };
  }
  if (cs.stance === stanceId) {
    return { ok: false, reason: 'Ya estás en esa postura' };
  }
  if (cs.stanceCooldown > 0 && now < cs.stanceLastChanged + cs.stanceCooldown) {
    return { ok: false, reason: 'Cooldown de postura activo' };
  }

  cs.stance = stanceId;
  cs.stanceLastChanged = now;
  cs.stanceCooldown = STANCE_CHANGE_COOLDOWN;
  return { ok: true, stance: STANCES[stanceId] };
}

/**
 * Devuelve la postura actual y su configuración.
 * @returns {{id:string, config:object}}
 */
export function getCurrentStance() {
  initCombatState();
  const cs = getCombatState();
  return { id: cs.stance, config: STANCES[cs.stance] || STANCES.balanced };
}

/**
 * Activa una Ventana de Enfoque sin acción asignada todavía.
 * El jugador debe pulsar defender/esquivar para decidir la acción.
 * @returns {boolean}
 */
export function openFocusWindow() {
  initCombatState();
  const cs = getCombatState();
  const now = Date.now();
  cs.focusWindowActive = true;
  cs.focusWindowEnd = now + FOCUS_WINDOW_DURATION;
  cs.focusAction = null;
  return true;
}

/**
 * Asigna la acción defensiva elegida por el jugador.
 * @param {'parry'|'dodge'|'block'} action
 * @returns {boolean}
 */
export function setFocusAction(action) {
  initCombatState();
  const cs = getCombatState();
  if (!isFocusWindowActive()) return false;
  if (!['parry', 'dodge', 'block'].includes(action)) return false;
  cs.focusAction = action;
  return true;
}

/**
 * Cierra la Ventana de Enfoque.
 */
export function closeFocusWindow() {
  initCombatState();
  const cs = getCombatState();
  cs.focusWindowActive = false;
  cs.focusWindowEnd = 0;
  cs.focusAction = null;
}

/**
 * Indica si hay una Ventana de Enfoque activa.
 * @returns {boolean}
 */
export function isFocusWindowActive() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.focusWindowActive) return false;
  if (Date.now() > cs.focusWindowEnd) {
    closeFocusWindow();
    return false;
  }
  return true;
}

/**
 * Resuelve una acción defensiva dentro de la Ventana de Enfoque.
 * @returns {{type:'parry'|'dodge'|'block'|'miss', perfect:boolean}|null}
 */
export function resolveFocusAction() {
  initCombatState();
  const cs = getCombatState();
  if (!isFocusWindowActive()) return null;

  const action = cs.focusAction;
  closeFocusWindow();

  // Si el jugador no eligió acción, falla automáticamente
  if (!action) return { type: 'miss', perfect: false };

  // La postura afecta la calidad del resultado
  const stance = getCurrentStance().config;
  const roll = Math.random();

  if (action === 'parry') {
    const perfectThreshold = 0.25 * stance.parryWindowMult;
    const successThreshold = 0.65 * stance.parryWindowMult;
    if (roll < perfectThreshold) return { type: 'parry', perfect: true };
    if (roll < successThreshold) return { type: 'parry', perfect: false };
    return { type: 'miss', perfect: false };
  }

  if (action === 'dodge') {
    const perfectThreshold = 0.25 * stance.dodgeWindowMult;
    const successThreshold = 0.7 * stance.dodgeWindowMult;
    if (roll < perfectThreshold) return { type: 'dodge', perfect: true };
    if (roll < successThreshold) return { type: 'dodge', perfect: false };
    return { type: 'miss', perfect: false };
  }

  // block: siempre reduce daño, calidad varía
  const perfectThreshold = 0.2;
  return { type: 'block', perfect: roll < perfectThreshold };
}

/**
 * Multiplicador de daño infligido según postura actual.
 * @returns {number}
 */
export function getPlayerDamageMult() {
  return getCurrentStance().config.damageMult || 1;
}

/**
 * Multiplicador de daño recibido según postura actual.
 * @returns {number}
 */
export function getPlayerDamageTakenMult() {
  return getCurrentStance().config.damageTakenMult || 1;
}

/**
 * Multiplicador de velocidad de ataque según postura actual.
 * @returns {number}
 */
export function getPlayerAttackSpeedMult() {
  return getCurrentStance().config.attackSpeedMult || 1;
}

/**
 * Multiplicador de coste de MP para habilidades (Arcana reduce).
 * @returns {number}
 */
export function getPlayerMpCostMult() {
  return getCurrentStance().config.mpCostMult || 1;
}

/**
 * Multiplicador de potencia de habilidades.
 * @returns {number}
 */
export function getPlayerSkillPowerMult() {
  return getCurrentStance().config.skillPowerMult || 1;
}

// ═══════════════════════════════════════════════════════════
// COMBO, DRAMA Y MOMENTO HEROICO (Fase 2B)
// ═══════════════════════════════════════════════════════════

/**
 * Añade hits al combo actual y actualiza el máximo alcanzado.
 * @param {number} [amount=1]
 * @returns {number} comboCount resultante
 */
export function addCombo(amount = 1) {
  initCombatState();
  const cs = getCombatState();
  const stance = getCurrentStance().config;
  const gain = Math.max(0, Math.floor(amount * (stance.comboGainMult || 1)));
  cs.comboCount = Math.min(COMBO_HIT_MAX, cs.comboCount + gain);
  cs.maxComboCount = Math.max(cs.maxComboCount, cs.comboCount);
  if (!cs.rankData) {
    cs.rankData = {
      hitsTaken: 0, damageDealt: 0, damageReceived: 0, maxCombo: 0,
      parries: 0, dodges: 0, environmentUsed: 0, heroicMomentUsed: false,
      turns: 0, alliesAliveStart: 0, alliesAliveEnd: 0,
    };
  }
  cs.rankData.maxCombo = Math.max(cs.rankData.maxCombo || 0, cs.comboCount);
  cs.comboResetAt = Date.now() + COMBO_RESET_DELAY;
  // Pequeño drama al alcanzar múltiplos de 5
  if (cs.comboCount > 0 && cs.comboCount % 5 === 0) {
    addDrama(DRAMA_GAIN_ON_COMBO_MILESTONE);
  }
  return cs.comboCount;
}

/**
 * Resetea el combo por recibir daño o dejar de golpear.
 * No resetea durante un Momento Heroico activo.
 */
export function resetCombo() {
  initCombatState();
  const cs = getCombatState();
  if (cs.heroicActive) return;
  cs.comboCount = 0;
  cs.recentActions = [];
  cs.sequenceProcs = [];
}

/**
 * Bonus de daño acumulado por combo (hasta un máximo).
 * @returns {number}
 */
export function getComboDamageBonus() {
  initCombatState();
  const cs = getCombatState();
  return Math.min(COMBO_DAMAGE_BONUS_MAX, cs.comboCount * COMBO_DAMAGE_BONUS_PER_HIT);
}

/**
 * Decae el combo si pasó el tiempo sin golpear.
 * Llamar periódicamente desde el loop de combate.
 */
export function tickComboDecay() {
  initCombatState();
  const cs = getCombatState();
  if (cs.comboCount > 0 && Date.now() > cs.comboResetAt && !cs.heroicActive) {
    cs.comboCount = Math.max(0, cs.comboCount - 1);
    cs.comboResetAt = Date.now() + COMBO_RESET_DELAY;
    if (cs.comboCount === 0) {
      cs.recentActions = [];
      cs.sequenceProcs = [];
    }
  }
}

/**
 * Registra una acción del jugador para detectar secuencias de combo.
 * @param {string} action
 * @returns {object|null} secuencia activada o null
 */
export function recordAction(action) {
  initCombatState();
  const cs = getCombatState();
  if (!['attack', 'magic', 'defend', 'dodge', 'heal'].includes(action)) return null;
  cs.recentActions.push(action);
  if (cs.recentActions.length > 5) cs.recentActions.shift();
  return checkComboSequences();
}

/**
 * Comprueba si las últimas acciones coinciden con una secuencia.
 * @returns {object|null}
 */
export function checkComboSequences() {
  initCombatState();
  const cs = getCombatState();
  const seq = cs.recentActions;
  for (const rule of COMBO_SEQUENCES) {
    if (cs.sequenceProcs.includes(rule.id)) continue; // una vez por ventana de combo
    const len = rule.sequence.length;
    if (seq.length < len) continue;
    const tail = seq.slice(seq.length - len);
    if (tail.every((a, i) => a === rule.sequence[i])) {
      cs.sequenceProcs.push(rule.id);
      return rule;
    }
  }
  return null;
}

/**
 * Limpia los procs de secuencia para permitir reactivarlas tras un reset de combo.
 */
export function clearSequenceProcs() {
  initCombatState();
  const cs = getCombatState();
  cs.sequenceProcs = [];
}

/**
 * Añade drama, limitándolo al máximo y activando el momento heroico cuando se llena.
 * @param {number} amount
 * @returns {number} drama resultante
 */
export function addDrama(amount) {
  initCombatState();
  const cs = getCombatState();
  const stance = getCurrentStance().config;
  const gain = amount * (stance.dramaGainMult || 1);
  cs.drama = Math.min(DRAMA_MAX, Math.max(0, cs.drama + gain));
  if (cs.drama >= DRAMA_MAX && !cs.heroicReady && !cs.heroicUsed) {
    cs.heroicReady = true;
  }
  return cs.drama;
}

/**
 * Gana drama según eventos de combate comunes.
 * @param {object} evt
 */
export function gainDramaFromEvent(evt) {
  if (!evt) return;
  let amount = 0;
  if (evt.type === 'hit') amount = DRAMA_GAIN_ON_HIT;
  if (evt.type === 'crit') amount += DRAMA_GAIN_ON_CRIT;
  if (evt.type === 'parry') amount = DRAMA_GAIN_ON_PARRY;
  if (evt.type === 'perfectParry') amount += DRAMA_GAIN_ON_PERFECT_PARRY;
  if (evt.type === 'dodge') amount = DRAMA_GAIN_ON_DODGE;
  if (evt.type === 'perfectDodge') amount += DRAMA_GAIN_ON_PERFECT_DODGE;
  if (evt.type === 'damageTaken') amount = Math.max(amount, DRAMA_GAIN_ON_DAMAGE_TAKEN);
  if (evt.type === 'kill') amount = DRAMA_GAIN_ON_KILL;
  if (evt.type === 'allyHit') amount = DRAMA_GAIN_ON_HIT / 2;
  if (amount > 0) addDrama(amount);
}

/**
 * Activa el Momento Heroico si está listo.
 * @returns {boolean}
 */
export function activateHeroicMoment() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.heroicReady && cs.drama < DRAMA_MAX) return false;
  cs.heroicReady = false;
  cs.heroicUsed = true;
  cs.heroicActive = true;
  cs.heroicEnd = Date.now() + HEROIC_DURATION_MS;
  cs.drama = 0;
  recordHeroicMomentUsed();
  return true;
}

/**
 * Comprueba y desactiva el Momento Heroico si expiró.
 * @returns {boolean}
 */
export function tickHeroicMoment() {
  initCombatState();
  const cs = getCombatState();
  if (cs.heroicActive && Date.now() > cs.heroicEnd) {
    cs.heroicActive = false;
    cs.heroicEnd = 0;
    return false;
  }
  return cs.heroicActive;
}

/**
 * Indica si el Momento Heroico está activo.
 * @returns {boolean}
 */
export function isHeroicActive() {
  return tickHeroicMoment();
}

/**
 * Multiplicador de daño durante el Momento Heroico.
 * @returns {number}
 */
export function getHeroicDamageMult() {
  return isHeroicActive() ? HEROIC_DAMAGE_MULT : 1;
}

/**
 * Multiplicador de velocidad de ataque durante el Momento Heroico.
 * @returns {number}
 */
export function getHeroicAttackSpeedMult() {
  return isHeroicActive() ? HEROIC_ATK_SPEED_MULT : 1;
}

/**
 * Reducción de daño recibido durante el Momento Heroico.
 * @returns {number}
 */
export function getHeroicDamageTakenMult() {
  return isHeroicActive() ? HEROIC_DAMAGE_TAKEN_MULT : 1;
}

/**
 * Indica si el botón de Momento Heroico debe mostrarse como disponible.
 * @returns {boolean}
 */
export function isHeroicReady() {
  initCombatState();
  const cs = getCombatState();
  tickHeroicMoment();
  return cs.heroicReady && !cs.heroicActive;
}

// ═══════════════════════════════════════════════════════════
// FASES DE JEFE, PARTES Y ENTORNO (Fase 2C)
// ═══════════════════════════════════════════════════════════

/**
 * Determina si el enemigo entrante debe tratarse como jefe.
 * @param {object} enemyData
 * @returns {boolean}
 */
export function isBossEnemy(enemyData) {
  if (!enemyData) return false;
  if (enemyData.isBoss === true) return true;
  if (enemyData.pattern === 'boss') return true;
  const maxHp = enemyData.enemyMaxHp || enemyData.enemyHp || 0;
  return maxHp >= (G.maxHp || 100) * 1.5;
}

/**
 * Inicializa umbrales de fase para un jefe.
 * @param {object} enemyData
 */
export function initBossPhases(enemyData) {
  initCombatState();
  const cs = getCombatState();
  cs.currentPhase = 1;
  cs.phaseThresholds = Array.isArray(enemyData.phaseThresholds)
    ? enemyData.phaseThresholds.slice().sort((a, b) => b - a)
    : DEFAULT_BOSS_PHASE_THRESHOLDS.slice();
}

/**
 * Inicializa partes destructibles del enemigo.
 * @param {object} enemyData
 */
export function initEnemyParts(enemyData) {
  initCombatState();
  const cs = getCombatState();
  const pattern = enemyData.pattern || 'default';
  const defs = enemyData.parts || DEFAULT_BOSS_PARTS[pattern] || DEFAULT_BOSS_PARTS.default;
  const maxHp = enemyData.enemyMaxHp || enemyData.enemyHp || G.maxHp || 100;
  cs.enemyParts = {};
  for (const def of defs) {
    const partHp = Math.max(1, Math.floor(maxHp * def.hp));
    cs.enemyParts[def.id] = {
      id: def.id,
      name: def.name,
      icon: def.icon || '⚔️',
      hp: partHp,
      maxHp: partHp,
      effect: def.effect,
      value: def.value,
      destroyed: false,
    };
  }
}

/**
 * Inicializa objetos de entorno interactivo.
 * @param {object} enemyData
 */
export function initCombatEnvironment(enemyData) {
  initCombatState();
  const cs = getCombatState();
  const envKey = enemyData.environmentKey || 'generic';
  const defs = enemyData.environment || DEFAULT_ENVIRONMENT_OBJECTS[envKey] || DEFAULT_ENVIRONMENT_OBJECTS.generic;
  cs.environment = defs.map((def, idx) => ({
    id: def.id || `env_${idx}`,
    name: def.name,
    icon: def.icon || '⚡',
    effect: def.effect,
    value: def.value,
    uses: def.uses ?? 1,
    used: 0,
  }));
}

/**
 * Comprueba si el jefe debe cambiar de fase tras recibir daño.
 * @returns {{phase:number, threshold:number}|null}
 */
export function checkPhaseTransition() {
  initCombatState();
  const cs = getCombatState();
  if (!G.enemy || !isBossEnemy({ enemyMaxHp: G.enemy.maxHp, enemyHp: G.enemy.hp, pattern: G.enemy.pattern })) return null;
  const pct = G.enemy.hp / G.enemy.maxHp;
  let newPhase = 1;
  for (const thr of cs.phaseThresholds) {
    if (pct <= thr) newPhase++;
  }
  if (newPhase !== cs.currentPhase) {
    cs.currentPhase = newPhase;
    const mult = BOSS_PHASE_ATK_MULT[newPhase] || BOSS_PHASE_ATK_MULT[4];
    G.enemy.atk = Math.floor(G.enemy.baseAtk * mult);
    return { phase: newPhase, threshold: cs.phaseThresholds[newPhase - 2] };
  }
  return null;
}

/**
 * Devuelve la fase actual del enemigo.
 * @returns {number}
 */
export function getCurrentPhase() {
  initCombatState();
  return getCombatState().currentPhase;
}

/**
 * Lista de partes del enemigo.
 * @returns {object[]}
 */
export function getEnemyParts() {
  initCombatState();
  return Object.values(getCombatState().enemyParts || {});
}

/**
 * Daña una parte del enemigo, aplicando su efecto si se destruye.
 * @param {string} partId
 * @param {number} amount
 * @returns {{destroyed:boolean, effect?:string, value?:number}}
 */
export function damageEnemyPart(partId, amount) {
  initCombatState();
  const cs = getCombatState();
  const part = cs.enemyParts?.[partId];
  if (!part || part.destroyed) return { destroyed: false };
  part.hp = Math.max(0, part.hp - amount);
  if (part.hp <= 0) {
    part.destroyed = true;
    applyPartEffect(part);
    return { destroyed: true, effect: part.effect, value: part.value };
  }
  return { destroyed: false };
}

function applyPartEffect(part) {
  if (!G.enemy) return;
  if (part.effect === 'weaken') {
    const oldAtk = G.enemy.atk;
    G.enemy.atk = Math.max(1, Math.floor(G.enemy.atk * (1 - part.value)));
    logCombat(`💥 ${part.name} destruido: ${G.enemy.name} pierde fuerza (${oldAtk}→${G.enemy.atk}).`, 'log-info');
  } else if (part.effect === 'expose') {
    G.enemy.exposed = (G.enemy.exposed || 0) + part.value;
    logCombat(`💥 ${part.name} destruido: ${G.enemy.name} queda expuesto (+${Math.round(part.value * 100)}% daño recibido).`, 'log-info');
  } else if (part.effect === 'slow') {
    G.enemy.slowTurns = (G.enemy.slowTurns || 0) + part.value;
    logCombat(`💥 ${part.name} destruido: ${G.enemy.name} queda aturdido.`, 'log-info');
  }
}

/**
 * Lista de objetos de entorno disponibles.
 * @returns {object[]}
 */
export function getCombatEnvironment() {
  initCombatState();
  return (getCombatState().environment || []).slice();
}

/**
 * Ataca directamente una parte del enemigo.
 * @param {string} partId
 * @returns {{ok:boolean, destroyed?:boolean, damage?:number}}
 */
export function targetEnemyPart(partId) {
  initCombatState();
  if (!G.inCombat || !G.enemy) return { ok: false };
  const parts = getEnemyParts();
  const part = parts.find(p => p.id === partId);
  if (!part || part.destroyed) return { ok: false };
  const eqB = getEquipBonuses ? getEquipBonuses() : {};
  const str = G.str + (eqB.str || 0);
  const dmg = Math.max(1, Math.floor((str + 4) * getPlayerDamageMult() * (1 + (G.enemy.exposed || 0))));
  const result = damageEnemyPart(partId, dmg);
  recordDamageDealt(dmg);
  logCombat(`🎯 Atacas ${part.name}: ${dmg} daño`, result.destroyed ? 'log-crit' : 'log-dmg');
  addCombo(1);
  gainDramaFromEvent({ type: 'hit' });
  return { ok: true, destroyed: result.destroyed, damage: dmg };
}

// ═══════════════════════════════════════════════════════════
// ÓRDENES DE ALIADOS Y RANKING POST-COMBATE (Fase 2D)
// ═══════════════════════════════════════════════════════════

/**
 * Asigna una orden táctica a un aliado.
 * @param {string} allyId
 * @param {string} orderId
 * @returns {boolean}
 */
export function setAllyOrder(allyId, orderId) {
  initCombatState();
  if (!ALLY_ORDERS[orderId]) return false;
  getCombatState().allyOrders[allyId] = orderId;
  return true;
}

/**
 * Devuelve la orden actual de un aliado.
 * @param {string} allyId
 * @returns {string}
 */
export function getAllyOrder(allyId) {
  initCombatState();
  const order = getCombatState().allyOrders?.[allyId];
  return order && ALLY_ORDERS[order] ? order : 'balanced';
}

/**
 * Devuelve la configuración de la orden de un aliado.
 * @param {string} allyId
 * @returns {object}
 */
export function getAllyOrderConfig(allyId) {
  return ALLY_ORDERS[getAllyOrder(allyId)] || ALLY_ORDERS.balanced;
}

/**
 * Inicializa el contador de datos de ranking al inicio del combate.
 */
export function startRankTracking() {
  initCombatState();
  const cs = getCombatState();
  cs.rankData = {
    hitsTaken: 0,
    damageDealt: 0,
    damageReceived: 0,
    maxCombo: 0,
    parries: 0,
    dodges: 0,
    environmentUsed: 0,
    heroicMomentUsed: false,
    turns: 0,
    alliesAliveStart: getActiveAllies ? getActiveAllies().length : 0,
    alliesAliveEnd: getActiveAllies ? getActiveAllies().length : 0,
  };
}

/**
 * Registra daño infligido por el jugador o aliados.
 * @param {number} amount
 */
export function recordDamageDealt(amount) {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.damageDealt += Math.max(0, Math.floor(amount));
}

/**
 * Registra daño recibido por el jugador.
 * @param {number} amount
 */
export function recordDamageReceived(amount) {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.damageReceived += Math.max(0, Math.floor(amount));
}

/**
 * Registra un golpe recibido.
 */
export function recordHitTaken() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.hitsTaken++;
}

/**
 * Registra un parry conseguido.
 */
export function recordParry() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.parries++;
}

/**
 * Registra una esquiva conseguida.
 */
export function recordDodge() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.dodges++;
}

/**
 * Registra el uso de un objeto de entorno.
 */
export function recordEnvironmentUsed() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.environmentUsed++;
}

/**
 * Registra el uso del Momento Heroico.
 */
export function recordHeroicMomentUsed() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.heroicMomentUsed = true;
}

/**
 * Registra un turno de combate.
 */
export function recordTurn() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.turns++;
}

/**
 * Actualiza el conteo de aliados vivos al final del combate.
 */
export function updateAlliesAliveEnd() {
  initCombatState();
  const cs = getCombatState();
  if (!cs.rankData) startRankTracking();
  cs.rankData.alliesAliveEnd = getActiveAllies ? getActiveAllies().length : 0;
}

/**
 * Calcula el rango post-combate basado en el rendimiento.
 * @returns {{rank:'S'|'A'|'B'|'C', score:number}}
 */
export function computeCombatRank() {
  initCombatState();
  const cs = getCombatState();
  const rd = cs.rankData;
  if (!rd) return { rank: 'C', score: 0 };

  let score = 0;
  // Daño infligido: 1 pt por cada 5 de daño
  score += (rd.damageDealt || 0) / 5;
  // Penalización por daño recibido
  score -= (rd.damageReceived || 0) / 2;
  // Golpes evitados
  score += (rd.parries || 0) * 30;
  score += (rd.dodges || 0) * 25;
  // Combo máximo
  score += (rd.maxCombo || 0) * 10;
  // Uso del entorno y heroico
  score += (rd.environmentUsed || 0) * 40;
  if (rd.heroicMomentUsed) score += 80;
  // Aliados vivos
  score += (rd.alliesAliveEnd || 0) * 50;
  // Eficiencia: menos turnos es mejor
  score -= (rd.turns || 0) * 5;
  // Penalización por golpes recibidos
  score -= (rd.hitsTaken || 0) * 15;

  score = Math.max(0, Math.floor(score));
  if (score >= RANK_SCORE_THRESHOLDS.S) return { rank: 'S', score };
  if (score >= RANK_SCORE_THRESHOLDS.A) return { rank: 'A', score };
  if (score >= RANK_SCORE_THRESHOLDS.B) return { rank: 'B', score };
  return { rank: 'C', score };
}

/**
 * Multiplicador de recompensas según el rango.
 * @param {string} rank
 * @returns {number}
 */
export function getRankMultiplier(rank) {
  return RANK_MULTIPLIERS[rank] || RANK_MULTIPLIERS.C;
}

/**
 * Usa un objeto del entorno.
 * @param {number} index
 * @returns {{ok:boolean, message?:string, effect?:string}}
 */
export function useEnvironmentObject(index) {
  initCombatState();
  const cs = getCombatState();
  const env = cs.environment?.[index];
  if (!env || env.used >= env.uses) return { ok: false, message: 'Objeto no disponible' };
  if (!G.inCombat || !G.enemy) return { ok: false, message: 'No estás en combate' };

  env.used++;
  recordEnvironmentUsed();

  if (env.effect === 'damage') {
    const dmg = Math.max(1, Math.floor(G.enemy.maxHp * env.value * (1 + (G.enemy.exposed || 0))));
    G.enemy.hp = Math.max(0, G.enemy.hp - dmg);
    recordDamageDealt(dmg);
    logCombat(`${env.icon} ${env.name}: ${dmg} daño a ${G.enemy.name}`, 'log-crit');
    spawnDamageNumber(`⚡${dmg}`, 'crit');
    hitEnemyAvatar();
  } else if (env.effect === 'heal') {
    const heal = Math.max(1, Math.floor(G.maxHp * env.value));
    G.hp = Math.min(G.maxHp, G.hp + heal);
    logCombat(`${env.icon} ${env.name}: recuperas ${heal} HP`, 'log-heal');
    spawnDamageNumber(`+${heal}`, 'heal');
  } else if (env.effect === 'stun') {
    G.enemy.slowTurns = (G.enemy.slowTurns || 0) + env.value;
    logCombat(`${env.icon} ${env.name}: ${G.enemy.name} queda aturdido`, 'log-info');
    stunEnemyAvatar();
  } else if (env.effect === 'mp') {
    const mp = Math.max(0, env.value);
    G.mp = Math.min(G.maxMp || (G.mp + mp), G.mp + mp);
    logCombat(`${env.icon} ${env.name}: recuperas ${mp} MP`, 'log-info');
  }

  return { ok: true, effect: env.effect };
}
