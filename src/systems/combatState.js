// ═══════════════════════════════════════════════════════════
// CombatState — Estado puro y helpers del combate de Fase 2
// ═══════════════════════════════════════════════════════════
//
// Centraliza el acceso al estado de combate sin mutar G directamente
// desde la lógica de combate. Mantiene compatibilidad con los campos
// planos existentes en G (inCombat, enemy, parryWindow, etc.).
// ═══════════════════════════════════════════════════════════

import { G, createCombatState as createCombatStateBase } from '../state.js';

/**
 * Estado inicial de combate. Re-exportado desde state.js para mantener
 * una única fuente de verdad del estado por defecto.
 * @returns {object}
 */
export function createCombatState() {
  return createCombatStateBase();
}

/**
 * Inicializa el bloque de combate avanzado en G si no existe.
 */
export function initCombatState() {
  if (!G.combatState || typeof G.combatState !== 'object') {
    G.combatState = createCombatState();
  }
}

/**
 * Resetea el estado avanzado de combate. Llámalo al iniciar combate.
 */
export function resetCombatState() {
  G.combatState = createCombatState();
}

/**
 * Acceso de solo lectura al estado avanzado de combate.
 * @returns {object}
 */
export function getCombatState() {
  initCombatState();
  return G.combatState;
}

/**
 * Fusiona un objeto parcial en el estado de combate.
 * @param {object} partial
 */
export function patchCombatState(partial) {
  initCombatState();
  Object.assign(G.combatState, partial);
}

/**
 * Asegura que existen campos de ranking. Útil tras cargar partidas antiguas.
 */
export function ensureRankData() {
  initCombatState();
  if (!G.combatState.rankData) {
    G.combatState.rankData = {
      hitsTaken: 0,
      damageDealt: 0,
      damageReceived: 0,
      maxCombo: 0,
      parries: 0,
      dodges: 0,
      environmentUsed: 0,
      heroicMomentUsed: false,
      turns: 0,
      alliesAliveStart: 0,
      alliesAliveEnd: 0,
    };
  }
}
