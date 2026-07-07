// ═══════════════════════════════════════════════════════════
// TESTS — Dios Roto (Fase 8E)
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, resetGameState } from '../src/state.js';
import { STORIES_DATA } from '../src/data/stories.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';
import { DIOS_ROTO_NPCS, getDiosRotoNpcByName } from '../src/data/diosRotoNpcs.js';
import { getZonesByStory } from '../src/data/worldMap.js';
import { initDiosRotoStory, getDiosRotoSummary } from '../src/controllers/diosRotoController.js';
import {
  initDiosRotoState,
  collectFragment,
  triggerDivineBurst,
  shiftFactionInfluence,
  getDominantFactionInfluence,
  resolveDiosRotoEnding,
} from '../src/systems/divineFragmentSystem.js';

describe('Dios Roto', () => {
  test('ciclo narrativo válido', () => {
    const errors = validateStoryCycle(STORIES_DATA.dios_roto);
    expect(errors.length).toBe(0);
    expect(STORIES_DATA.dios_roto.startZone).toBe('llanura_caida');
    expect(STORIES_DATA.dios_roto.cycle.mechanics.some(m => m.id === 'divineFragment')).toBe(true);
    expect(Object.keys(STORIES_DATA.dios_roto.cycle.endings).length >= 4).toBe(true);
  });

  test('zonas definidas', () => {
    const zones = getZonesByStory('dios_roto');
    expect(zones.length >= 10).toBe(true);
    expect(zones.some(z => z.id === 'llanura_caida')).toBe(true);
    expect(zones.some(z => z.id === 'trono_antiguo')).toBe(true);
    expect(zones.some(z => z.id === 'abismo_caida')).toBe(true);
  });

  test('NPCs definidos', () => {
    expect(DIOS_ROTO_NPCS.length >= 8).toBe(true);
    expect(!!getDiosRotoNpcByName('Hermana Cael')).toBe(true);
    expect(!!getDiosRotoNpcByName('Eco de Sorvael')).toBe(true);
    expect(!!getDiosRotoNpcByName('Voz del Abismo')).toBe(true);
  });

  test('sistema de fragmentos divinos', () => {
    resetGameState({ storyId: 'dios_roto', playerName: 'Test', playerClass: 'guerrero' });
    initDiosRotoState();
    expect(G.divineFragments).toBe(0);
    expect(G.divinePowerStability).toBe(20);

    const f1 = collectFragment({ name: 'Recuerdo del trono', memory: 'Una corona vacía.' });
    expect(f1.ok).toBe(true);
    expect(G.divineFragments).toBe(1);
    expect(G.divinePowerStability).toBe(28);
    expect(G.diosRotoFlags.fragments.length).toBe(1);

    triggerDivineBurst({ description: 'El poder estalla en la plaza.', stabilityGain: 5 });
    expect(G.divineBursts).toBe(1);
    expect(G.divinePowerStability).toBe(33);
  });

  test('facciones', () => {
    shiftFactionInfluence('justicieros_dios', 40);
    shiftFactionInfluence('exterminadores_dios', -20);
    const dominant = getDominantFactionInfluence();
    expect(dominant.factionId).toBe('justicieros_dios');
    expect(dominant.value).toBe(40);
  });

  test('inicialización de historia', () => {
    resetGameState({ storyId: 'dios_roto', playerName: 'Test', playerClass: 'guerrero' });
    initDiosRotoStory();
    expect(G.storyId).toBe('dios_roto');
    expect(G.zoneId).toBe('llanura_caida');
    expect(G.npcs.length >= DIOS_ROTO_NPCS.length).toBe(true);
    expect(!!G.npcs.find(n => n.name === 'Hermana Cael')).toBe(true);
    expect(G.divineFragments).toBe(0);
    expect(G.divinePowerStability).toBe(20);
    expect(G.quests.main).not.toBe(null);
    expect(G.quests.main.templateId).toBe('investigar_dios');
  });

  test('finales', () => {
    G.divinePowerStability = 80;
    const redencion = resolveDiosRotoEnding('dios_roto_redencion');
    expect(redencion.ok).toBe(true);
    expect(G.diosRotoFlags.ending).toBe('dios_roto_redencion');

    G.divinePowerStability = 80;
    shiftFactionInfluence('exterminadores_dios', 200);
    const tirania = resolveDiosRotoEnding('dios_roto_tirania');
    expect(tirania.ok).toBe(true);

    G.divinePowerStability = 30;
    const abismo = resolveDiosRotoEnding('dios_roto_abismo');
    expect(abismo.ok).toBe(true);

    G.divinePowerStability = 80;
    const sorvaelFail = resolveDiosRotoEnding('dios_roto_sorvael');
    expect(sorvaelFail.ok).toBe(false);

    G.diosRotoFlags.confrontedSorvael = true;
    const sorvaelOk = resolveDiosRotoEnding('dios_roto_sorvael');
    expect(sorvaelOk.ok).toBe(true);
  });

  test('resumen UI', () => {
    const summary = getDiosRotoSummary();
    expect(summary.fragments).toBe(0);
    expect(summary.stability).toBe(80);
    expect(summary.bursts).toBe(0);
    expect(summary.ending).toBe('dios_roto_sorvael');
  });
});
