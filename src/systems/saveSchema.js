// ═══════════════════════════════════════════════════════════
// SaveSchema — Fase de deuda técnica
// ═══════════════════════════════════════════════════════════
//
// Esquema formal y validador de guardados. Sirve para detectar
// corrupción antes de cargar una partida y para documentar la
// estructura esperada de G.
// ═══════════════════════════════════════════════════════════

import { STATE_SCHEMA_VERSION } from '../state.js';

const SCHEMA = {
  type: 'object',
  required: true,
  fields: {
    meta: { type: 'object', required: true, fields: {
      schemaVersion: { type: 'number', required: true },
      createdAt: { type: 'string', required: true },
      updatedAt: { type: 'string', required: true },
    }},
    playerName: { type: 'string', required: true },
    playerClass: { type: 'string', required: true },
    level: { type: 'number', required: true },
    xp: { type: 'number', required: true },
    xpNext: { type: 'number', required: true },
    hp: { type: 'number', required: true },
    maxHp: { type: 'number', required: true },
    mp: { type: 'number', required: true },
    maxMp: { type: 'number', required: true },
    str: { type: 'number', required: true },
    mag: { type: 'number', required: true },
    agi: { type: 'number', required: true },
    vit: { type: 'number', required: true },
    gold: { type: 'number', required: true },
    morality: { type: 'number', required: true },
    storyId: { type: 'string', required: true },
    storyTitle: { type: 'string', required: true },
    chapter: { type: 'number', required: true },
    scene: { type: 'string', required: true },
    turn: { type: 'number', required: true },
    history: { type: 'array', required: true },
    inCombat: { type: 'boolean', required: true },
    combatStarted: { type: 'boolean', required: true },
    enemy: { type: 'object', required: false, nullable: true },
    combatState: { type: 'object', required: true },
    skills: { type: 'array', required: true },
    inventory: { type: 'array', required: true },
    inventory2: { type: 'object', required: true, fields: {
      weapons: { type: 'array', required: true },
      armors: { type: 'array', required: true },
      accessories: { type: 'array', required: true },
      materials: { type: 'array', required: true },
      consumables: { type: 'array', required: true },
      questItems: { type: 'array', required: true },
      misc: { type: 'array', required: true },
    }},
    equipment: { type: 'object', required: true, fields: {
      weapon: { type: 'object', required: false, nullable: true },
      armor: { type: 'object', required: false, nullable: true },
      accessory: { type: 'object', required: false, nullable: true },
    }},
    npcs: { type: 'array', required: true },
    party: { type: 'object', required: true, fields: {
      active: { type: 'array', required: true },
      reserve: { type: 'array', required: true },
      compatibility: { type: 'object', required: true },
      synergy: { type: 'object', required: false },
    }},
    camp: { type: 'object', required: true },
    housing: { type: 'object', required: true },
    currentZone: { type: 'string', required: true },
    discoveredZones: { type: 'array', required: true },
    timeOfDay: { type: 'string', required: true },
    weather: { type: 'string', required: true },
    time: { type: 'object', required: true, fields: {
      day: { type: 'number', required: true },
      hour: { type: 'number', required: true },
      totalHours: { type: 'number', required: true },
    }},
    worldState: { type: 'object', required: true, fields: {
      factionPower: { type: 'object', required: true },
      zoneStatus: { type: 'object', required: true },
      regionStatus: { type: 'object', required: true },
      pendingEvents: { type: 'array', required: true },
      discoveredZones: { type: 'array', required: true },
      currentZone: { type: 'string', required: true },
      memory: { type: 'object', required: true, fields: {
        events: { type: 'array', required: true },
        destroyedZones: { type: 'array', required: true },
        deadNpcs: { type: 'array', required: true },
        risenFactions: { type: 'array', required: true },
        fallenFactions: { type: 'array', required: true },
        completedStories: { type: 'array', required: true },
        keyChoices: { type: 'array', required: true },
      }},
    }},
    map: { type: 'object', required: true },
    quests: { type: 'object', required: true, fields: {
      main: { type: 'object', required: false, nullable: true },
      secondary: { type: 'array', required: true },
      completed: { type: 'array', required: true },
      failed: { type: 'array', required: true },
    }},
    keyChoices: { type: 'array', required: true },
    worldFlags: { type: 'array', required: true },
    anchors: { type: 'array', required: true },
    journal: { type: 'array', required: true },
    bestiary: { type: 'array', required: true },
    arc: { type: 'object', required: true, fields: {
      act: { type: 'number', required: true },
      tension: { type: 'number', required: true },
      looming: { type: 'string', required: true },
      pendingTwist: { type: 'boolean', required: true },
      turnsInAct: { type: 'number', required: true },
      peakReached: { type: 'boolean', required: true },
    }},
    reputation: { type: 'object', required: false },
    factionPower: { type: 'object', required: false },
    consumables: { type: 'array', required: true },
  },
};

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function validateNode(value, node, path) {
  const errors = [];
  const actualType = typeOf(value);

  if (value === undefined) {
    if (node.required) errors.push(`${path}: campo obligatorio ausente`);
    return errors;
  }

  if (value === null && node.nullable) {
    return errors;
  }

  if (actualType !== node.type) {
    errors.push(`${path}: tipo esperado ${node.type}, recibido ${actualType}`);
    return errors;
  }

  if (node.type === 'object' && node.fields) {
    for (const [key, child] of Object.entries(node.fields)) {
      errors.push(...validateNode(value[key], child, `${path}.${key}`));
    }
  }

  if (node.type === 'array' && node.itemType && value.length > 0) {
    for (let i = 0; i < value.length; i++) {
      errors.push(...validateNode(value[i], node.itemType, `${path}[${i}]`));
    }
  }

  return errors;
}

/**
 * Valida un objeto de guardado contra el esquema actual.
 * @param {object} data
 * @returns {{ok:boolean, errors:string[], schemaVersion:number}}
 */
export function validateSave(data) {
  const errors = validateNode(data, SCHEMA, 'G');
  const schemaVersion = data?.meta?.schemaVersion ?? 0;
  if (schemaVersion < STATE_SCHEMA_VERSION) {
    errors.push(`G.meta.schemaVersion (${schemaVersion}) está desactualizado; versión actual ${STATE_SCHEMA_VERSION}`);
  }
  return { ok: errors.length === 0, errors, schemaVersion };
}

/**
 * Devuelve el esquema como documentación.
 * @returns {object}
 */
export function getSaveSchema() {
  return SCHEMA;
}
