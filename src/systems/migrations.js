// ═══════════════════════════════════════════════════════════
// MIGRACIONES DE GUARDADO
// ═══════════════════════════════════════════════════════════
//
// Cada versión incompatible del esquema de estado debe tener una
// función de migración que convierta un guardado antiguo al formato
// actual. NUNCA modifiques una migración ya publicada: añade una nueva.
//
// Versiones:
//   1 — formato legacy sin campo meta.schemaVersion
//   2 — estado con meta.schemaVersion, inventory2, party, camp, time,
//       worldState, quests y campos de combate declarados
//   3 — housing expandido: rentedProperties, rentedOutProperties,
//       upgradesByProperty, lastRentCollection, totalRentEarned, totalInvested
//   4 — forja: estado de recetas conocidas, contador de crafts y mejor calidad
//   5 — estados de zona: worldState.zoneStatus[*].state
//   6 — sistema de misiones: quests con main/secondary/completed/failed
//   7 — economía y facciones: reputation, factionPower
// ═══════════════════════════════════════════════════════════

import { STATE_SCHEMA_VERSION } from '../state.js';

/**
 * Detecta la versión de un guardado legacy.
 * @param {Object} data
 * @returns {number}
 */
function detectVersion(data) {
  if (data && data.G && data.G.meta && typeof data.G.meta.schemaVersion === 'number') {
    return data.G.meta.schemaVersion;
  }
  return 1;
}

/**
 * Migración v1 → v2.
 * Añade metadatos, estructuras nuevas y campos de combate faltantes.
 */
function migrateV1ToV2(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Guardado inválido: no es un objeto');
  }

  const G = data.G || {};

  // Metadatos
  const now = new Date().toISOString();
  G.meta = {
    schemaVersion: 2,
    createdAt: G.meta?.createdAt || now,
    updatedAt: now,
  };

  // Zona inicial coherente con ECO (historia por defecto)
  if (!G.currentZone || G.currentZone === 'altar_invocacion') {
    G.currentZone = 'altar_septimo';
  }
  if (!Array.isArray(G.discoveredZones) || G.discoveredZones.includes('altar_invocacion')) {
    G.discoveredZones = [G.currentZone || 'altar_septimo'];
  }

  // Inventario categorizado
  if (!G.inventory2 || typeof G.inventory2 !== 'object') {
    G.inventory2 = {
      weapons: [],
      armors: [],
      accessories: [],
      materials: [],
      consumables: [
        { id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 40, qty: 2 },
        { id: 'pocion_mp', name: 'Poción de Maná', icon: '💙', effect: 'mp', value: 30, qty: 1 },
      ],
      questItems: [],
      misc: [],
    };
  }
  // Mover consumibles planos del inventario legacy a consumables si aplica
  if (Array.isArray(G.inventory)) {
    const consumableIds = new Set((G.inventory2.consumables || []).map(c => c.id));
    for (const item of G.inventory) {
      if (item && item.effect && !consumableIds.has(item.id)) {
        G.inventory2.consumables.push({ ...item, qty: item.qty || 1 });
        consumableIds.add(item.id);
      }
    }
  }

  // Party estructurada
  if (!G.party || typeof G.party !== 'object') {
    G.party = {
      active: Array.isArray(G.allies) ? [...G.allies] : [],
      reserve: [],
      compatibility: {},
    };
  }

  // Campamento
  if (!G.camp || typeof G.camp !== 'object') {
    G.camp = {
      level: 1,
      unlocked: ['rest', 'storage'],
      alliesPresent: [],
      upgrades: [],
    };
  }

  // Hogar y propiedades
  if (!G.housing || typeof G.housing !== 'object') {
    G.housing = {
      activeProperty: null,
      ownedProperties: [],
      rentIncome: 0,
    };
  }

  // Mapa
  if (!G.map || typeof G.map !== 'object') {
    G.map = {
      mode: 'world',
      instanceId: null,
      filters: [],
      zoom: 1,
      pan: { x: 0, y: 0 },
    };
  }

  // Tiempo estructurado
  if (!G.time || typeof G.time !== 'object') {
    G.time = {
      day: 1,
      hour: 8,
      totalHours: 8,
    };
  }

  // Estado mundial
  if (!G.worldState || typeof G.worldState !== 'object') {
    G.worldState = {
      factionPower: {},
      zoneStatus: {},
      regionStatus: {},
      pendingEvents: [],
      discoveredZones: [G.currentZone || 'altar_septimo'],
      currentZone: G.currentZone || 'altar_septimo',
    };
  }
  if (!G.worldState.regionStatus || typeof G.worldState.regionStatus !== 'object') {
    G.worldState.regionStatus = {};
  }
  if (!Array.isArray(G.worldState.discoveredZones)) {
    G.worldState.discoveredZones = [G.currentZone || 'altar_septimo'];
  }
  if (!G.worldState.currentZone) {
    G.worldState.currentZone = G.currentZone || 'altar_septimo';
  }

  // Misiones
  if (!G.quests || typeof G.quests !== 'object') {
    G.quests = {
      main: G.activeQuests?.find(q => q.main) || null,
      secondary: Array.isArray(G.activeQuests) ? G.activeQuests.filter(q => !q.main) : [],
      completed: Array.isArray(G.completedQuests) ? [...G.completedQuests] : [],
      failed: [],
    };
  }

  // Campos de combate faltantes
  if (typeof G.buffStrTurns !== 'number') G.buffStrTurns = 0;
  if (typeof G.buffDragon !== 'boolean') G.buffDragon = false;
  if (typeof G.buffDragonTurns !== 'number') G.buffDragonTurns = 0;
  if (typeof G.buffDmgUp !== 'number') G.buffDmgUp = 0;
  if (typeof G.evasionActive !== 'boolean') G.evasionActive = false;
  if (typeof G.barrierActive !== 'boolean') G.barrierActive = false;
  if (typeof G.shieldActive !== 'boolean') G.shieldActive = false;

  // Limpieza de sesión
  G.inCombat = false;
  G.combatStarted = false;
  G.enemy = null;
  G.enemyLoopTimer = null;
  G.parryWindow = false;
  G.dodgeResult = 'none';
  G.parryResult = 'none';
  G.defending = false;
  G.isLoading = false;
  G.inFreeMode = false;

  // Arrays por seguridad
  if (!Array.isArray(G.npcs)) G.npcs = [];
  if (!Array.isArray(G.romance)) G.romance = [];
  if (!Array.isArray(G.family)) G.family = [];
  if (!Array.isArray(G.keyChoices)) G.keyChoices = [];
  if (!Array.isArray(G.worldFlags)) G.worldFlags = [];
  if (!Array.isArray(G.anchors)) G.anchors = [];
  if (!Array.isArray(G.journal)) G.journal = [];
  if (!Array.isArray(G.bestiary)) G.bestiary = [];
  if (!Array.isArray(G.history)) G.history = [];
  if (!Array.isArray(G.skills)) G.skills = [];
  if (!G.skillCooldowns || typeof G.skillCooldowns !== 'object') G.skillCooldowns = {};
  if (!G.equipment || typeof G.equipment !== 'object') {
    G.equipment = { weapon: null, armor: null, accessory: null };
  }

  // Arco narrativo
  if (!G.arc || typeof G.arc !== 'object') {
    G.arc = { act: 1, tension: 2, looming: '', pendingTwist: false, turnsInAct: 0, peakReached: false };
  }

  // Sistemas por historia
  if (typeof G.scars !== 'number') G.scars = 0;
  if (typeof G.scarPower !== 'number') G.scarPower = 0;
  if (typeof G.isCycling !== 'boolean') G.isCycling = false;
  if (typeof G.curseDaysLeft !== 'number') G.curseDaysLeft = 21;
  if (typeof G.curseProgress !== 'number') G.curseProgress = 0;
  if (typeof G.bugLevel !== 'number') G.bugLevel = 0;
  if (!Array.isArray(G.bugLog)) G.bugLog = [];
  if (typeof G.loopCount !== 'number') G.loopCount = 0;
  if (typeof G.loopCheckpoint !== 'string') G.loopCheckpoint = '';
  if (!Array.isArray(G.loopMemories)) G.loopMemories = [];
  if (typeof G.kisakiPlayerLv !== 'number') G.kisakiPlayerLv = 1;
  if (typeof G.kisakiLordLv !== 'number') G.kisakiLordLv = 100;
  if (!Array.isArray(G.ecos)) G.ecos = [];
  if (typeof G.divineFragments !== 'number') G.divineFragments = 0;
  if (typeof G.divinePowerStability !== 'number') G.divinePowerStability = 20;
  if (typeof G.divineBursts !== 'number') G.divineBursts = 0;
  if (!G.aldricProgress || typeof G.aldricProgress !== 'object') {
    G.aldricProgress = {
      lastCheckedTurn: 0,
      events: [],
      threatLevel: 0,
      worldFavor: 50,
      lastNews: null,
      autoUpdate: true,
      lastAutoTurn: 0,
      zonesCleared: [],
    };
  }
  if (typeof G.parallelWorldDmg !== 'number') G.parallelWorldDmg = 0;
  if (typeof G.parallelWorldState !== 'string') G.parallelWorldState = 'intacto';
  if (!Array.isArray(G.parallelWorldEvents)) G.parallelWorldEvents = [];
  if (typeof G.parallelRevealLevel !== 'number') G.parallelRevealLevel = 0;
  if (typeof G.parallelLastUpdate !== 'number') G.parallelLastUpdate = 0;
  if (!G.spec || typeof G.spec !== 'object') {
    G.spec = { tier1: null, tier2: null, passives: [] };
  }
  if (!Array.isArray(G.transformations)) G.transformations = [];
  if (!Array.isArray(G.consumables)) {
    G.consumables = [
      { id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 40, qty: 2 },
      { id: 'pocion_mp', name: 'Poción de Maná', icon: '💙', effect: 'mp', value: 30, qty: 1 },
    ];
  }

  data.G = G;
  return data;
}

/**
 * Migración v2 → v3.
 * Expande el sistema de hogar con nuevos campos de alquiler y mejoras.
 */
function migrateV2ToV3(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Guardado inválido: no es un objeto');
  }

  const G = data.G || {};

  G.meta = {
    ...G.meta,
    schemaVersion: 3,
    updatedAt: new Date().toISOString(),
  };

  if (!G.housing || typeof G.housing !== 'object') {
    G.housing = {};
  }

  const h = G.housing;
  if (!Array.isArray(h.ownedProperties)) h.ownedProperties = [];
  if (!Array.isArray(h.rentedProperties)) h.rentedProperties = [];
  if (!Array.isArray(h.rentedOutProperties)) {
    // Si existía rentIncome como número, interpretarlo como propiedades ya en alquiler.
    // Mantenemos compatibilidad sin inventar datos.
    h.rentedOutProperties = [];
  }
  if (!h.upgradesByProperty || typeof h.upgradesByProperty !== 'object') {
    h.upgradesByProperty = {};
  }
  if (h.lastRentCollection === undefined) h.lastRentCollection = G.time?.day ?? 1;
  if (typeof h.totalRentEarned !== 'number') h.totalRentEarned = 0;
  if (typeof h.totalInvested !== 'number') {
    h.totalInvested = h.ownedProperties.length > 0 ? 0 : 0;
  }

  // El campo legacy rentIncome ya no se usa; se calcula dinámicamente.
  delete h.rentIncome;

  data.G = G;
  return data;
}

/**
 * Migración v3 → v4.
 * Añade estado de forja.
 */
function migrateV3ToV4(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Guardado inválido: no es un objeto');
  }

  const G = data.G || {};

  G.meta = {
    ...G.meta,
    schemaVersion: 4,
    updatedAt: new Date().toISOString(),
  };

  if (!G.forge || typeof G.forge !== 'object') {
    G.forge = {
      recipesKnown: [],
      totalCrafts: 0,
      bestQuality: 'common',
    };
  }

  data.G = G;
  return data;
}

/**
 * Migración v4 → v5.
 * Añade el campo state a cada entrada de worldState.zoneStatus.
 */
function migrateV4ToV5(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Guardado inválido: no es un objeto');
  }

  const G = data.G || {};

  G.meta = {
    ...G.meta,
    schemaVersion: 5,
    updatedAt: new Date().toISOString(),
  };

  if (!G.worldState || typeof G.worldState !== 'object') {
    G.worldState = {};
  }
  if (!G.worldState.zoneStatus || typeof G.worldState.zoneStatus !== 'object') {
    G.worldState.zoneStatus = {};
  }

  const zonesToInit = new Set([
    G.currentZone,
    ...(G.discoveredZones || []),
    ...(G.worldState.discoveredZones || []),
    ...Object.keys(G.worldState.zoneStatus),
  ].filter(Boolean));

  for (const zoneId of zonesToInit) {
    if (!G.worldState.zoneStatus[zoneId]) {
      G.worldState.zoneStatus[zoneId] = { id: zoneId, status: 'visited' };
    }
    if (!G.worldState.zoneStatus[zoneId].state) {
      G.worldState.zoneStatus[zoneId].state = 'safe';
    }
  }

  data.G = G;
  return data;
}

/**
 * Migración v5 → v6.
 * Asegura que el objeto quests tenga la estructura esperada.
 */
function migrateV5ToV6(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Guardado inválido: no es un objeto');
  }

  const G = data.G || {};

  G.meta = {
    ...G.meta,
    schemaVersion: 6,
    updatedAt: new Date().toISOString(),
  };

  if (!G.quests || typeof G.quests !== 'object') {
    G.quests = { main: null, secondary: [], completed: [], failed: [] };
  }
  if (!Array.isArray(G.quests.secondary)) G.quests.secondary = [];
  if (!Array.isArray(G.quests.completed)) G.quests.completed = [];
  if (!Array.isArray(G.quests.failed)) G.quests.failed = [];

  data.G = G;
  return data;
}

/**
 * Migración v6 → v7.
 * Añade reputation y factionPower al estado.
 */
function migrateV6ToV7(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Guardado inválido: no es un objeto');
  }

  const G = data.G || {};

  G.meta = {
    ...G.meta,
    schemaVersion: 7,
    updatedAt: new Date().toISOString(),
  };

  if (typeof G.reputation !== 'object' || G.reputation === null) {
    G.reputation = {};
  }
  if (!G.factionPower || typeof G.factionPower !== 'object') {
    G.factionPower = {};
  }
  if (!G.worldState || typeof G.worldState !== 'object') {
    G.worldState = {};
  }
  if (!G.worldState.factionPower || typeof G.worldState.factionPower !== 'object') {
    G.worldState.factionPower = {};
  }

  data.G = G;
  return data;
}

const MIGRATIONS = {
  1: migrateV1ToV2,
  2: migrateV2ToV3,
  3: migrateV3ToV4,
  4: migrateV4ToV5,
  5: migrateV5ToV6,
  6: migrateV6ToV7,
};

/**
 * Migra un guardado a la versión actual del esquema.
 *
 * @param {Object} data — objeto de guardado crudo
 * @returns {Object} guardado migrado
 * @throws {Error} si el guardado es inválido o no se puede migrar
 */
export function migrateSave(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('Guardado inválido: datos nulos o no son un objeto');
  }

  let currentVersion = detectVersion(data);

  if (currentVersion === STATE_SCHEMA_VERSION) {
    return data;
  }

  if (currentVersion > STATE_SCHEMA_VERSION) {
    throw new Error(`Guardado de versión futura (${currentVersion}). Actualiza el juego.`);
  }

  while (currentVersion < STATE_SCHEMA_VERSION) {
    const migrator = MIGRATIONS[currentVersion];
    if (!migrator) {
      throw new Error(`No existe migración de la versión ${currentVersion}`);
    }
    data = migrator(data);
    currentVersion = detectVersion(data);
  }

  return data;
}

/**
 * Valida la integridad mínima de un guardado migrado.
 *
 * @param {Object} data
 * @returns {boolean}
 */
export function validateSave(data) {
  if (!data || typeof data !== 'object') return false;
  if (!data.G || typeof data.G !== 'object') return false;
  if (data.G.meta?.schemaVersion !== STATE_SCHEMA_VERSION) return false;
  return true;
}
