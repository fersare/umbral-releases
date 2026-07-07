// ═══════════════════════════════════════════════════════════
// Tests de PartyController — Fase 5
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, createDefaultGameState, setGameState } from '../src/state.js';
import { addOrUpdateNPC, recruitStageAdvance, setAllyLocation, getPartySummary, restPartyAtCamp } from '../src/controllers/partyController.js';

function resetState() {
  setGameState(createDefaultGameState());
}

describe('PartyController', () => {
  test('recruit and move NPC', () => {
    resetState();
    addOrUpdateNPC({ name: 'Lira', role: 'Arquera', relation: 'ally', relationChange: 80, recruitStage: 'provisional', loyalty: 80 });
    const result = recruitStageAdvance('Lira', { type: 'quest', value: 100 });
    expect(result.ok).toBe(true);
    expect(result.npc.recruitStage).toBe('permanent');
    expect(result.npc.partyLocation).toBe('active');

    const move = setAllyLocation('Lira', 'camp');
    expect(move.ok).toBe(true);
    expect(getPartySummary().reserve.length).toBe(1);
  });

  test('restPartyAtCamp restores loyalty', () => {
    resetState();
    addOrUpdateNPC({ name: 'Lira', role: 'Arquera', relation: 'ally', relationChange: 80, loyalty: 40, recruitStage: 'provisional' });
    recruitStageAdvance('Lira', { type: 'quest', value: 10 });
    const before = getPartySummary().active[0].loyalty;
    const res = restPartyAtCamp();
    expect(res.ok).toBe(true);
    expect(res.rested).toBe(1);
    expect(getPartySummary().active[0].loyalty).toBe(before + 3);
  });
});
