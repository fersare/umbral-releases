// ═══════════════════════════════════════════════════════════
// TESTS — Cicatriz (Fase 8F)
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, resetGameState } from '../src/state.js';
import { STORIES_DATA } from '../src/data/stories.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';
import { CICATRIZ_NPCS, getCicatrizNpcByName } from '../src/data/cicatrizNpcs.js';
import { getZonesByStory } from '../src/data/worldMap.js';
import { initCicatrizStory, getCicatrizSummary } from '../src/controllers/cicatrizController.js';
import {
  initCicatrizState,
  addScar,
  getHunterThreatLevel,
  getHunterThreatLabel,
  setFactionChoice,
  resolveCicatrizEnding,
} from '../src/systems/scarSystem.js';

describe('Cicatriz', () => {
  test('ciclo narrativo válido', () => {
    const errors = validateStoryCycle(STORIES_DATA.cicatriz);
    expect(errors.length).toBe(0);
    expect(STORIES_DATA.cicatriz.startZone).toBe('aldea_velcarn');
    expect(STORIES_DATA.cicatriz.cycle.mechanics.some(m => m.id === 'scarAccumulation')).toBe(true);
    expect(Object.keys(STORIES_DATA.cicatriz.cycle.endings).length >= 4).toBe(true);
  });

  test('zonas definidas', () => {
    const zones = getZonesByStory('cicatriz');
    expect(zones.length >= 8).toBe(true);
    expect(zones.some(z => z.id === 'aldea_velcarn')).toBe(true);
    expect(zones.some(z => z.id === 'fortaleza_coleccionista_velcarn')).toBe(true);
    expect(zones.some(z => z.id === 'templo_lectores_velcarn')).toBe(true);
  });

  test('NPCs definidos', () => {
    expect(CICATRIZ_NPCS.length >= 7).toBe(true);
    expect(!!getCicatrizNpcByName('El Coleccionista')).toBe(true);
    expect(!!getCicatrizNpcByName('Líder de la Guarida')).toBe(true);
    expect(!!getCicatrizNpcByName('Anciano Lector')).toBe(true);
  });

  test('sistema de cicatrices', () => {
    resetGameState({ storyId: 'cicatriz', playerName: 'Test', playerClass: 'guerrero' });
    initCicatrizState();
    expect(G.scars).toBe(0);

    const s1 = addScar({ name: 'Cicatriz de prueba', description: 'Una marca de prueba.', powerBonus: 3 });
    expect(s1.ok).toBe(true);
    expect(G.scars).toBe(1);
    expect(G.scarPower).toBe(3);
    expect(G.cicatrizFlags.scarMemories.length).toBe(1);

    addScar({});
    addScar({});
    addScar({});
    expect(getHunterThreatLevel()).toBe(2);
    expect(getHunterThreatLabel().includes('activos')).toBe(true);
  });

  test('inicialización de historia', () => {
    resetGameState({ storyId: 'cicatriz', playerName: 'Test', playerClass: 'guerrero' });
    initCicatrizStory();
    expect(G.storyId).toBe('cicatriz');
    expect(G.zoneId).toBe('aldea_velcarn');
    expect(G.npcs.length >= CICATRIZ_NPCS.length).toBe(true);
    expect(!!G.npcs.find(n => n.name === 'El Coleccionista')).toBe(true);
    expect(G.scars).toBe(1);
    expect(G.quests.main).not.toBe(null);
    expect(G.quests.main.templateId).toBe('investigar_cicatrices');
  });

  test('facciones y finales', () => {
    setFactionChoice('marcados');
    expect(G.cicatrizFlags.factionChoice).toBe('marcados');

    const libre = resolveCicatrizEnding('cicatriz_libre');
    expect(libre.ok).toBe(true);
    expect(G.cicatrizFlags.ending).toBe('cicatriz_libre');

    G.cicatrizFlags.ending = null;
    G.scars = 6;
    G.scarPower = 12;
    const coleccionista = resolveCicatrizEnding('cicatriz_coleccionista');
    expect(coleccionista.ok).toBe(true);

    G.cicatrizFlags.ending = null;
    setFactionChoice('none');
    const cazadorFail = resolveCicatrizEnding('cicatriz_cazador');
    expect(cazadorFail.ok).toBe(false);

    setFactionChoice('cazadores');
    const cazadorOk = resolveCicatrizEnding('cicatriz_cazador');
    expect(cazadorOk.ok).toBe(true);
  });

  test('resumen UI', () => {
    const summary = getCicatrizSummary();
    expect(summary.scars).toBe(6);
    expect(summary.scarPower).toBe(12);
    expect(summary.ending).toBe('cicatriz_cazador');
  });
});
