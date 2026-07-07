// ═══════════════════════════════════════════════════════════
// Tests de integración cross-historia — Fase 8I
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, createDefaultGameState, setGameState } from '../src/state.js';
import { STORIES_DATA } from '../src/data/stories.js';
import { ZONES } from '../src/data/worldMap.js';
import { FACTIONS } from '../src/data/factions.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';
import { initWorldMemory, getCrossStoryImpact, getGlobalMemory } from '../src/controllers/worldMemoryController.js';
import { initAventureroStory } from '../src/controllers/aventureroController.js';
import { initRecipienteStory } from '../src/controllers/recipienteController.js';
import { initEcoStory } from '../src/controllers/ecoController.js';
import { initDiosRotoStory } from '../src/controllers/diosRotoController.js';
import { initCicatrizStory } from '../src/controllers/cicatrizController.js';
import { initMaldicionStory } from '../src/controllers/maldicionController.js';
import { resolveEcoEnding } from '../src/systems/ecoEchoSystem.js';
import { resolveDiosRotoEnding } from '../src/systems/divineFragmentSystem.js';
import { resolveCicatrizEnding } from '../src/systems/scarSystem.js';
import { resolveMaldicionEnding } from '../src/systems/curseSystem.js';
import { resolveFinalEnding } from '../src/systems/recipienteChargeSystem.js';

const REDESIGNED = ['aventurero', 'recipiente', 'eco', 'dios_roto', 'cicatriz', 'maldicion'];

function resetState() {
  setGameState(createDefaultGameState());
}

describe('Integración cross-historia', () => {
  test('todas las historias rediseñadas tienen ciclo válido', () => {
    for (const sid of REDESIGNED) {
      const errors = validateStoryCycle(STORIES_DATA[sid]);
      expect(errors.length).toBe(0);
    }
  });

  test('todas las startZone existen y pertenecen a su historia', () => {
    for (const sid of REDESIGNED) {
      const start = STORIES_DATA[sid].startZone;
      expect(ZONES[start]).toBeTruthy();
      expect(ZONES[start].storyId).toBe(sid);
    }
  });

  test('todas las facciones de ciclo existen', () => {
    for (const sid of REDESIGNED) {
      const cycle = STORIES_DATA[sid].cycle;
      for (const fid of cycle.factions || []) {
        expect(FACTIONS[fid]).toBeTruthy();
      }
    }
  });

  test('todas las zonas clave existen', () => {
    for (const sid of REDESIGNED) {
      const cycle = STORIES_DATA[sid].cycle;
      for (const zid of cycle.keyZones || []) {
        expect(ZONES[zid]).toBeTruthy();
      }
    }
  });

  test('todos los controladores inicializan correctamente', () => {
    const inits = {
      aventurero: initAventureroStory,
      recipiente: initRecipienteStory,
      eco: initEcoStory,
      dios_roto: initDiosRotoStory,
      cicatriz: initCicatrizStory,
      maldicion: initMaldicionStory,
    };
    for (const sid of REDESIGNED) {
      resetState();
      G.storyId = sid;
      inits[sid]();
      expect(G.storyId).toBe(sid);
      expect(G.quests.main).toBeTruthy();
      expect(G.npcs.length > 0).toBe(true);
      initWorldMemory();
      expect(G.worldState.memory.events.some(e => e.storyId === sid)).toBe(true);
    }
  });

  test('los finales disparan eventos globales correctamente', () => {
    resetState();
    G.storyId = 'eco';
    initEcoStory();
    G.ecos = [{ id: 'kael' }, { id: 'lira' }, { id: 'sael' }, { id: 'vorn' }];
    resolveEcoEnding('eco_salvador');
    expect(getGlobalMemory().some(e => e.id === 'global_eco_awakened')).toBe(true);

    resetState();
    G.storyId = 'dios_roto';
    initDiosRotoStory();
    G.divinePowerStability = 80;
    resolveDiosRotoEnding('dios_roto_redencion');
    expect(getGlobalMemory().some(e => e.id === 'global_god_redeemed')).toBe(true);

    resetState();
    G.storyId = 'cicatriz';
    initCicatrizStory();
    G.cicatrizFlags.factionChoice = 'marcados';
    G.scars = 2;
    resolveCicatrizEnding('cicatriz_libre');
    expect(getGlobalMemory().some(e => e.id === 'global_scar_war')).toBe(true);

    resetState();
    G.storyId = 'maldicion';
    initMaldicionStory();
    G.maldicionFlags.sacrificios = 1;
    resolveMaldicionEnding('maldicion_sellada');
    expect(getGlobalMemory().some(e => e.id === 'global_curse_sealed')).toBe(true);

    resetState();
    G.storyId = 'recipiente';
    initRecipienteStory();
    G.umbralCharge = 90;
    resolveFinalEnding('recipiente_ruptura');
    expect(getGlobalMemory().some(e => e.id === 'global_umbral_broken')).toBe(true);

    resetState();
    G.storyId = 'recipiente';
    initRecipienteStory();
    G.umbralCharge = 20;
    G.recipienteFlags.tyrantRejected = true;
    resolveFinalEnding('recipiente_renegado');
    expect(getGlobalMemory().some(e => e.id === 'global_tyrant_rejected')).toBe(true);
  });

  test('impacto cross-historia funciona', () => {
    resetState();
    G.storyId = 'dios_roto';
    initDiosRotoStory();
    G.divinePowerStability = 80;
    resolveDiosRotoEnding('dios_roto_redencion');

    G.storyId = 'maldicion';
    initMaldicionStory();
    G.maldicionFlags.sacrificios = 1;
    resolveMaldicionEnding('maldicion_sellada');

    G.storyId = 'eco';
    initEcoStory();
    const impact = getCrossStoryImpact('eco');
    expect(impact.includes('Redención Divina')).toBe(true);
    expect(impact.includes('Sello Viviente')).toBe(true);
  });
});
