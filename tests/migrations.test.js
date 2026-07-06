// ═══════════════════════════════════════════════════════════
// SMOKE TEST — Migraciones de guardado
// ═══════════════════════════════════════════════════════════
//
// Verifica que un guardado legacy v1 se migre correctamente
// hasta la versión actual del esquema.
// ═══════════════════════════════════════════════════════════

import { migrateSave, validateSave } from '../src/systems/migrations.js';
import { STATE_SCHEMA_VERSION } from '../src/state.js';

function createLegacySave() {
  return {
    G: {
      // Sin meta.schemaVersion (v1)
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

function run() {
  const legacy = createLegacySave();
  const migrated = migrateSave(legacy);

  if (!validateSave(migrated)) {
    throw new Error('validateSave falló tras la migración');
  }

  if (migrated.G.meta.schemaVersion !== STATE_SCHEMA_VERSION) {
    throw new Error(`Versión incorrecta: ${migrated.G.meta.schemaVersion} !== ${STATE_SCHEMA_VERSION}`);
  }

  // Verificar estructuras clave
  const checks = [
    ['inventory2', typeof migrated.G.inventory2 === 'object'],
    ['party', Array.isArray(migrated.G.party?.active)],
    ['camp', typeof migrated.G.camp === 'object'],
    ['housing', typeof migrated.G.housing === 'object'],
    ['map', typeof migrated.G.map === 'object'],
    ['time', typeof migrated.G.time === 'object'],
    ['worldState', typeof migrated.G.worldState === 'object'],
    ['quests', typeof migrated.G.quests === 'object'],
    ['forge', typeof migrated.G.forge === 'object'],
    ['reputation', typeof migrated.G.reputation === 'object'],
    ['factionPower', typeof migrated.G.factionPower === 'object'],
    ['worldState.zoneStatus state', migrated.G.worldState.zoneStatus?.altar_septimo?.state === 'safe'],
  ];

  for (const [name, ok] of checks) {
    if (!ok) throw new Error(`Check fallido: ${name}`);
  }

  console.log(`✅ Migración v1→v${STATE_SCHEMA_VERSION} OK (${checks.length} checks pasaron)`);
}

run();
