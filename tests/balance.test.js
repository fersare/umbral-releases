// ═══════════════════════════════════════════════════════════
// Tests de Balance — Fase 9
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import {
  computeDifficultyMult,
  computeCombatRewards,
  xpToNextLevel,
  applyRankMultiplier,
  scaleRewardByLevel,
  scaleReputationByTension,
} from '../src/systems/balance.js';

describe('Balance', () => {
  test('computeDifficultyMult', () => {
    expect(computeDifficultyMult(100, 100)).toBe(1.0);
    expect(computeDifficultyMult(50, 100)).toBe(0.5);
    expect(computeDifficultyMult(250, 100)).toBe(2.0);
    expect(computeDifficultyMult(200, 100, true)).toBe(1.8);
  });

  test('computeCombatRewards', () => {
    const r = computeCombatRewards({ enemyMaxHp: 100, playerMaxHp: 100 });
    expect(r.xp > 0).toBe(true);
    expect(r.gold > 0).toBe(true);
    expect(r.difficultyMult >= 0.5 && r.difficultyMult <= 2.0).toBe(true);

    const boss = computeCombatRewards({ enemyMaxHp: 300, playerMaxHp: 100, isBoss: true });
    expect(boss.xp > r.xp).toBe(true);

    const lucky = computeCombatRewards({ enemyMaxHp: 100, playerMaxHp: 100, luckBonus: 0.5 });
    const minGoldWithLuck = Math.floor((100 / 8 + 5) * lucky.difficultyMult);
    expect(lucky.gold >= minGoldWithLuck).toBe(true);
  });

  test('xpToNextLevel curve', () => {
    const l1 = xpToNextLevel(1);
    const l5 = xpToNextLevel(5);
    const l10 = xpToNextLevel(10);
    expect(l5 > l1).toBe(true);
    expect(l10 > l5).toBe(true);
  });

  test('applyRankMultiplier', () => {
    expect(applyRankMultiplier(100, 1.5)).toBe(150);
    expect(applyRankMultiplier(100, 1.0)).toBe(100);
  });

  test('scaleRewardByLevel', () => {
    expect(scaleRewardByLevel(100, 1)).toBe(100);
    expect(scaleRewardByLevel(100, 11)).toBe(150);
  });

  test('scaleReputationByTension', () => {
    expect(scaleReputationByTension(10, 0)).toBe(10);
    expect(scaleReputationByTension(10, 5)).toBe(15);
    expect(scaleReputationByTension(10, 10)).toBe(20);
  });
});
