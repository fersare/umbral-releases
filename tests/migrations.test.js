// ═══════════════════════════════════════════════════════════
// SMOKE TEST — Migraciones de guardado
// ═══════════════════════════════════════════════════════════
//
// Verifica que un guardado legacy v1 se migre correctamente
// hasta la versión actual del esquema.
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { migrateSave, validateSave } from '../src/systems/migrations.js';
import { STATE_SCHEMA_VERSION } from '../src/state.js';

function createLegacySave() {
  return {
    G: {
      playerName: 'Test',
      playerClass: 'guerrero',
      storyId: 'eco',
      level: 1,
      hp: 100,
      maxHp: 100,
      mp: 50,
      maxMp: 50,
      str: 10,
      mag: 5,
      agi: 8,
      vit: 10,
      gold: 0,
      xp: 0,
      xpNext: 100,
      currentZone: 'altar_invocacion',
      discoveredZones: ['altar_invocacion'],
      inventory: [],
      equipment: { weapon: null, armor: null, accessory: null },
      skills: [],
      history: [],
      npcs: [],
      romance: [],
      anchors: [],
      worldFlags: [],
      journal: [],
      bestiary: [],
    },
  };
}

describe('Migrations', () => {
  test('legacy v1 migrates to current version', () => {
    const legacy = createLegacySave();
    const migrated = migrateSave(legacy);
    expect(validateSave(migrated)).toBe(true);
    expect(migrated.G.meta.schemaVersion).toBe(STATE_SCHEMA_VERSION);
  });

  test('migrated save has all required structures', () => {
    const legacy = createLegacySave();
    const migrated = migrateSave(legacy);
    expect(typeof migrated.G.inventory2 === 'object').toBe(true);
    expect(Array.isArray(migrated.G.party?.active)).toBe(true);
    expect(typeof migrated.G.camp === 'object').toBe(true);
    expect(typeof migrated.G.housing === 'object').toBe(true);
    expect(typeof migrated.G.map === 'object').toBe(true);
    expect(typeof migrated.G.time === 'object').toBe(true);
    expect(typeof migrated.G.worldState === 'object').toBe(true);
    expect(typeof migrated.G.quests === 'object').toBe(true);
    expect(typeof migrated.G.forge === 'object').toBe(true);
    expect(typeof migrated.G.reputation === 'object').toBe(true);
    expect(typeof migrated.G.factionPower === 'object').toBe(true);
    expect(migrated.G.worldState.zoneStatus?.altar_septimo?.state === 'safe').toBe(true);
  });
});
