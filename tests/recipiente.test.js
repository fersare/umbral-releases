// ═══════════════════════════════════════════════════════════
// TESTS — El Recipiente (Fase 8C)
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, resetGameState } from '../src/state.js';
import { STORIES_DATA } from '../src/data/stories.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';
import { RECIPIENTE_NPCS, getRecipienteNpcByName } from '../src/data/recipienteNpcs.js';
import { getZonesByStory } from '../src/data/worldMap.js';
import { recordWorldEvent, markFactionStatus } from '../src/controllers/worldMemoryController.js';
import { initRecipienteStory, getRecipienteSummary } from '../src/controllers/recipienteController.js';
import {
  initRecipienteState,
  syncUmbralCharge,
  getUmbralCharge,
  getAvailableEndings,
  recordEchoDecision,
  recordForgeDecision,
  resolveFinalEnding,
} from '../src/systems/recipienteChargeSystem.js';

describe('El Recipiente', () => {
  test('ciclo narrativo válido', () => {
    const errors = validateStoryCycle(STORIES_DATA.recipiente);
    expect(errors.length).toBe(0);
    expect(STORIES_DATA.recipiente.startZone).toBe('grieta_tiempo');
    expect(STORIES_DATA.recipiente.cycle.mechanics.some(m => m.id === 'umbralCharge')).toBe(true);
    expect(Object.keys(STORIES_DATA.recipiente.cycle.endings).length >= 4).toBe(true);
  });

  test('zonas definidas', () => {
    const zones = getZonesByStory('recipiente');
    expect(zones.length >= 4).toBe(true);
    expect(zones.some(z => z.id === 'grieta_tiempo')).toBe(true);
    expect(zones.some(z => z.id === 'umbral_forja')).toBe(true);
    expect(zones.some(z => z.id === 'puerta_umbral')).toBe(true);
  });

  test('NPCs definidos', () => {
    expect(RECIPIENTE_NPCS.length >= 8).toBe(true);
    expect(!!getRecipienteNpcByName('Eco del Héroe Tirano')).toBe(true);
    expect(!!getRecipienteNpcByName('El Umbral Personificado')).toBe(true);
    expect(!!getRecipienteNpcByName('Eco del Tejedor')).toBe(true);
  });

  test('inicialización de historia', () => {
    resetGameState({ storyId: 'recipiente', playerName: 'Test', playerClass: 'guerrero' });
    initRecipienteStory();
    expect(G.storyId).toBe('recipiente');
    expect(G.zoneId).toBe('grieta_tiempo');
    expect(G.npcs.length >= RECIPIENTE_NPCS.length).toBe(true);
    expect(!!G.npcs.find(n => n.name === 'Eco del Héroe Tirano')).toBe(true);
    expect(typeof G.umbralCharge === 'number').toBe(true);
    expect(G.recipienteFlags.acceptedEchoes.length).toBe(0);
  });

  test('carga del Umbral desde WorldMemory', () => {
    const charge0 = syncUmbralCharge();
    expect(charge0).toBe(0);

    recordWorldEvent({ id: 'wm_test_1', type: 'npc_dead', title: 'Muerte', desc: 'Test', global: true });
    recordWorldEvent({ id: 'wm_test_2', type: 'zone_destroyed', title: 'Destrucción', desc: 'Test', global: true });
    markFactionStatus('corona_aldenmoor', 'fallen');
    const charge1 = syncUmbralCharge();
    expect(charge1 > 0).toBe(true);
    expect(getUmbralCharge()).toBe(charge1);
  });

  test('finales disponibles según carga', () => {
    G.umbralCharge = 10;
    const lowEndings = getAvailableEndings();
    expect(lowEndings.includes('recipiente_testigo')).toBe(true);
    expect(lowEndings.includes('recipiente_salvador')).toBe(true);
    expect(!lowEndings.includes('recipiente_ruptura')).toBe(true);

    G.umbralCharge = 80;
    const highEndings = getAvailableEndings();
    expect(highEndings.includes('recipiente_ruptura')).toBe(true);
    expect(!highEndings.includes('recipiente_salvador')).toBe(true);

    G.recipienteFlags.tyrantRejected = true;
    const rejectEndings = getAvailableEndings();
    expect(rejectEndings.includes('recipiente_renegado')).toBe(true);
  });

  test('decisiones de ecos', () => {
    recordEchoDecision('Eco del Primero', 'accepted');
    expect(G.recipienteFlags.acceptedEchoes.includes('Eco del Primero')).toBe(true);
    recordEchoDecision('Eco del Primero', 'denied');
    expect(!G.recipienteFlags.acceptedEchoes.includes('Eco del Primero')).toBe(true);
    expect(G.recipienteFlags.deniedEchoes.includes('Eco del Primero')).toBe(true);
  });

  test('decisión de forja', () => {
    G.umbralCharge = 50;
    recordForgeDecision('accept');
    expect(G.recipienteFlags.forjaDecision).toBe('accept');
    expect(G.recipienteFlags.tyrantRejected).toBe(false);
    const chargeAfterAccept = G.umbralCharge;
    expect(chargeAfterAccept > 50).toBe(true);

    recordForgeDecision('reject');
    expect(G.recipienteFlags.forjaDecision).toBe('reject');
    expect(G.recipienteFlags.tyrantRejected).toBe(true);
  });

  test('resolución de final', () => {
    G.umbralCharge = 80;
    const badResult = resolveFinalEnding('recipiente_ruptura');
    expect(badResult.ok).toBe(true);
    expect(G.recipienteFlags.ending).toBe('recipiente_ruptura');
    const globalEvents = G.worldState.memory.events.filter(e => e.global && e.storyId === 'recipiente');
    expect(globalEvents.length >= 2).toBe(true);
  });

  test('resumen UI', () => {
    const summary = getRecipienteSummary();
    expect(typeof summary.umbralCharge === 'number').toBe(true);
    expect(summary.ending).toBe('recipiente_ruptura');
    expect(Array.isArray(summary.availableEndings)).toBe(true);
  });
});
