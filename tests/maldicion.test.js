// ═══════════════════════════════════════════════════════════
// TESTS — La Maldición Heredada (Fase 8G)
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, resetGameState } from '../src/state.js';
import { STORIES_DATA } from '../src/data/stories.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';
import { MALDICION_NPCS, getMaldicionNpcByName } from '../src/data/maldicionNpcs.js';
import { getZonesByStory } from '../src/data/worldMap.js';
import { initMaldicionStory, getMaldicionSummary } from '../src/controllers/maldicionController.js';
import {
  initMaldicionState,
  advanceCurse,
  useRelief,
  getCurseProgress,
  markKingConfronted,
  addSacrifice,
  resolveMaldicionEnding,
} from '../src/systems/curseSystem.js';

describe('La Maldición Heredada', () => {
  test('ciclo narrativo válido', () => {
    const errors = validateStoryCycle(STORIES_DATA.maldicion);
    expect(errors.length).toBe(0);
    expect(STORIES_DATA.maldicion.startZone).toBe('palacio_aldenmoor');
    expect(STORIES_DATA.maldicion.cycle.mechanics.some(m => m.id === 'curseCountdown')).toBe(true);
    expect(Object.keys(STORIES_DATA.maldicion.cycle.endings).length >= 4).toBe(true);
  });

  test('zonas definidas', () => {
    const zones = getZonesByStory('maldicion');
    expect(zones.length >= 10).toBe(true);
    expect(zones.some(z => z.id === 'palacio_aldenmoor')).toBe(true);
    expect(zones.some(z => z.id === 'abismo_origen')).toBe(true);
    expect(zones.some(z => z.id === 'raiz_maldicion')).toBe(true);
  });

  test('NPCs definidos', () => {
    expect(MALDICION_NPCS.length >= 8).toBe(true);
    expect(!!getMaldicionNpcByName('Rey Aldric')).toBe(true);
    expect(!!getMaldicionNpcByName('Espíritu del Primer Rey')).toBe(true);
    expect(!!getMaldicionNpcByName('Voz del Abismo')).toBe(true);
  });

  test('sistema de maldición', () => {
    resetGameState({ storyId: 'maldicion', playerName: 'Test', playerClass: 'guerrero' });
    initMaldicionState();
    expect(G.curseDaysLeft).toBe(21);
    expect(getCurseProgress()).toBe(0);

    advanceCurse(3);
    expect(G.curseDaysLeft).toBe(18);
    expect(G.curseProgress).toBe(14);
    expect(G.worldState.memory.events.some(e => e.type === 'curse_advanced')).toBe(true);

    useRelief(2, 'Una poción negra.');
    expect(G.curseDaysLeft).toBe(20);
    expect(G.maldicionFlags.aliviosUsados).toBe(1);
  });

  test('inicialización de historia', () => {
    resetGameState({ storyId: 'maldicion', playerName: 'Test', playerClass: 'guerrero' });
    initMaldicionStory();
    expect(G.storyId).toBe('maldicion');
    expect(G.zoneId).toBe('palacio_aldenmoor');
    expect(G.npcs.length >= MALDICION_NPCS.length).toBe(true);
    expect(!!G.npcs.find(n => n.name === 'Rey Aldric')).toBe(true);
    expect(G.curseDaysLeft).toBe(21);
    expect(G.curseProgress).toBe(0);
    expect(G.quests.main).not.toBe(null);
    expect(G.quests.main.templateId).toBe('romper_maldicion');
  });

  test('finales', () => {
    advanceCurse(5);
    const rompida = resolveMaldicionEnding('maldicion_rompida');
    expect(rompida.ok).toBe(true);
    expect(G.maldicionFlags.ending).toBe('maldicion_rompida');

    G.maldicionFlags.ending = null;
    addSacrifice();
    const sellada = resolveMaldicionEnding('maldicion_sellada');
    expect(sellada.ok).toBe(true);

    G.maldicionFlags.ending = null;
    const reyFail = resolveMaldicionEnding('maldicion_rey');
    expect(reyFail.ok).toBe(false);

    markKingConfronted();
    const reyOk = resolveMaldicionEnding('maldicion_rey');
    expect(reyOk.ok).toBe(true);
  });

  test('resumen UI', () => {
    const summary = getMaldicionSummary();
    expect(summary.daysLeft).toBe(16);
    expect(summary.progress).toBe(24);
    expect(summary.ending).toBe('maldicion_rey');
  });
});
