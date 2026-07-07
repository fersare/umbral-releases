// ═══════════════════════════════════════════════════════════
// Tests de PartySynergy — Fase 5
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, createDefaultGameState, setGameState } from '../src/state.js';
import {
  getRoleCategory,
  computePartySynergy,
  refreshPartySynergy,
  describePartySynergy,
  computeCompatibility,
  refreshCompatibility,
} from '../src/systems/partySynergy.js';

function resetState() {
  setGameState(createDefaultGameState());
}

describe('PartySynergy', () => {
  test('getRoleCategory', () => {
    expect(getRoleCategory('Mago de batalla')).toBe('mage');
    expect(getRoleCategory('Cazador de cicatrices')).toBe('fighter');
    expect(getRoleCategory('Sacerdote curandero')).toBe('mage');
    expect(getRoleCategory('Explorador sombrío')).toBe('rogue');
    expect(getRoleCategory('Guardián de piedra')).toBe('tank');
    expect(getRoleCategory(null)).toBe(null);
  });

  test('empty synergy defaults', () => {
    const s = computePartySynergy([]);
    expect(s.damageMult).toBe(1);
    expect(s.xpMult).toBe(1);
  });

  test('diversity bonus', () => {
    const allies = [
      { name: 'A', role: 'Guerrero', loyalty: 50, affinity: 20, defaultOrder: 'aggressive' },
      { name: 'B', role: 'Maga', loyalty: 50, affinity: 20, defaultOrder: 'support' },
      { name: 'C', role: 'Ladrón', loyalty: 50, affinity: 20, defaultOrder: 'defensive' },
    ];
    const s = computePartySynergy(allies);
    expect(s.damageMult > 1).toBe(true);
    expect(s.xpMult > 1).toBe(true);
    expect(s.breakdown.diversity >= 100).toBe(true);
  });

  test('loyalty and affinity bonus', () => {
    const allies = [
      { name: 'A', role: 'Guerrero', loyalty: 80, affinity: 50, defaultOrder: 'aggressive' },
      { name: 'B', role: 'Maga', loyalty: 80, affinity: 50, defaultOrder: 'support' },
    ];
    const s = computePartySynergy(allies);
    expect(s.xpMult > 1).toBe(true);
    expect(s.damageMult > 1).toBe(true);
  });

  test('refreshPartySynergy updates state', () => {
    resetState();
    G.npcs.push({
      name: 'Lira', role: 'Arquera', recruitStage: 'permanent', partyLocation: 'active',
      status: 'alive', loyalty: 70, affinity: 40, defaultOrder: 'aggressive',
    });
    G.npcs.push({
      name: 'Cedric', role: 'Mago', recruitStage: 'permanent', partyLocation: 'active',
      status: 'alive', loyalty: 70, affinity: 40, defaultOrder: 'support',
    });
    const s = refreshPartySynergy();
    expect(s.damageMult > 1).toBe(true);
    expect(G.party.synergy.damageMult > 1).toBe(true);
  });

  test('describePartySynergy output includes Sinergia', () => {
    resetState();
    G.npcs.push({
      name: 'Lira', role: 'Arquera', recruitStage: 'permanent', partyLocation: 'active',
      status: 'alive', loyalty: 80, affinity: 50, defaultOrder: 'aggressive',
    });
    refreshPartySynergy();
    const desc = describePartySynergy();
    expect(desc.includes('Sinergia')).toBe(true);
  });

  test('computeCompatibility tank + support', () => {
    const tank = { name: 'T', role: 'Guardián', affinity: 50, loyalty: 60 };
    const support = { name: 'S', role: 'Curandero', affinity: 50, loyalty: 60 };
    const score = computeCompatibility(tank, support);
    expect(score > 60).toBe(true);
  });

  test('refreshCompatibility generates matrix', () => {
    resetState();
    G.npcs.push({
      name: 'Lira', role: 'Arquera', recruitStage: 'permanent', partyLocation: 'active',
      status: 'alive', loyalty: 70, affinity: 40,
    });
    G.npcs.push({
      name: 'Cedric', role: 'Mago', recruitStage: 'permanent', partyLocation: 'camp',
      status: 'alive', loyalty: 70, affinity: 40,
    });
    const matrix = refreshCompatibility();
    expect(matrix['Lira']['Cedric'] > 0).toBe(true);
  });
});
