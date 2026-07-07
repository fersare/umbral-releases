// ═══════════════════════════════════════════════════════════
// TESTS — ECO (Fase 8D)
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, resetGameState } from '../src/state.js';
import { STORIES_DATA } from '../src/data/stories.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';
import { ECO_NPCS, getEcoNpcByName } from '../src/data/ecoNpcs.js';
import { getZonesByStory } from '../src/data/worldMap.js';
import { initEcoStory, getEcoSummary } from '../src/controllers/ecoController.js';
import {
  ECO_SLOTS,
  initEcoState,
  getEcoSlot,
  hasEco,
  awakenEco,
  getInterferenceCandidates,
  scheduleEcoInterference,
  buildInterferencePrompt,
  resolveEcoEnding,
} from '../src/systems/ecoEchoSystem.js';

describe('ECO', () => {
  test('ciclo narrativo válido', () => {
    const errors = validateStoryCycle(STORIES_DATA.eco);
    expect(errors.length).toBe(0);
    expect(STORIES_DATA.eco.startZone).toBe('altar_septimo');
    expect(STORIES_DATA.eco.cycle.mechanics.some(m => m.id === 'ecoAwakening')).toBe(true);
    expect(Object.keys(STORIES_DATA.eco.cycle.endings).length >= 4).toBe(true);
  });

  test('zonas definidas', () => {
    const zones = getZonesByStory('eco');
    expect(zones.length >= 10).toBe(true);
    expect(zones.some(z => z.id === 'altar_septimo')).toBe(true);
    expect(zones.some(z => z.id === 'camara_sexto')).toBe(true);
  });

  test('NPCs definidos', () => {
    expect(ECO_NPCS.length >= 9).toBe(true);
    expect(!!getEcoNpcByName('Sacerdote Thalos')).toBe(true);
    expect(!!getEcoNpcByName('Eco de Kael')).toBe(true);
    expect(!!getEcoNpcByName('Eco del Sexto')).toBe(true);
  });

  test('sistema de Ecos', () => {
    resetGameState({ storyId: 'eco', playerName: 'Test', playerClass: 'guerrero' });
    initEcoState();
    expect(ECO_SLOTS.length).toBe(6);
    expect(getEcoSlot('kael').name).toBe('Kael');
    expect(!hasEco('kael')).toBe(true);

    const awaken = awakenEco({ id: 'kael' });
    expect(awaken.ok).toBe(true);
    expect(hasEco('kael')).toBe(true);
    expect(G.ecos.length).toBe(1);
    expect(G.ecoFlags.awakenedOrder.includes('kael')).toBe(true);

    const duplicate = awakenEco({ id: 'kael' });
    expect(duplicate.ok).toBe(false);

    awakenEco({ id: 'lira' });
    awakenEco({ id: 'vorn' });
    const candidates = getInterferenceCandidates();
    expect(candidates.length).toBe(3);
    expect(candidates.includes('vorn')).toBe(true);
  });

  test('interferencia programada', () => {
    G.turn = 10;
    scheduleEcoInterference('lira', 3);
    expect(G.ecoScheduled.id).toBe('lira');
    expect(G.ecoScheduled.scheduledTurn).toBe(13);

    const prompt = buildInterferencePrompt('kael', 'el jugador descansa');
    expect(typeof prompt === 'string' && prompt.includes('Kael')).toBe(true);
    const badPrompt = buildInterferencePrompt('noexiste', '');
    expect(badPrompt).toBe(null);
  });

  test('inicialización de historia', () => {
    resetGameState({ storyId: 'eco', playerName: 'Test', playerClass: 'guerrero' });
    initEcoStory();
    expect(G.storyId).toBe('eco');
    expect(G.zoneId).toBe('altar_septimo');
    expect(G.npcs.length >= ECO_NPCS.length).toBe(true);
    expect(!!G.npcs.find(n => n.name === 'Sacerdote Thalos')).toBe(true);
    expect(hasEco('kael')).toBe(true);
    expect(G.quests.main).not.toBe(null);
    expect(G.quests.main.templateId).toBe('investigar_ecos');
  });

  test('finales', () => {
    awakenEco({ id: 'lira' });
    awakenEco({ id: 'sael' });
    awakenEco({ id: 'vorn' });
    const good = resolveEcoEnding('eco_salvador');
    expect(good.ok).toBe(true);
    expect(G.ecoFlags.ending).toBe('eco_salvador');
    const globalEvents = G.worldState.memory.events.filter(e => e.global && e.storyId === 'eco');
    expect(globalEvents.length >= 1).toBe(true);

    awakenEco({ id: 'sexto' });
    const secretFail = resolveEcoEnding('eco_testigo');
    expect(secretFail.ok).toBe(false);
  });

  test('resumen UI', () => {
    const summary = getEcoSummary();
    expect(summary.awakenedCount).toBe(5);
    expect(summary.totalEcos).toBe(6);
    expect(summary.ending).toBe('eco_salvador');
  });
});
