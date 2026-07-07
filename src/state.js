// ═══════════════════════════════════════════════════════════
// GLOBAL GAME STATE — UMBRAL 2.0
// ═══════════════════════════════════════════════════════════
//
// Este archivo es la única fuente de verdad del estado del juego.
// Cualquier módulo que necesite leer o mutar el estado debe hacerlo
// a través de las funciones exportadas aquí, no mutando G directamente.
//
// La transición hacia una arquitectura de controladores requiere que
// primero centralicemos el estado. Hasta que los controladores estén
// completamente extraídos, G sigue siendo un objeto mutable exportado
// para compatibilidad con el código existente.
// ═══════════════════════════════════════════════════════════

// Versión del esquema de estado. Se incrementa cuando cambia la
// estructura de G de forma incompatible con guardados anteriores.
export const STATE_SCHEMA_VERSION = 7;

// ═══════════════════════════════════════════════════════════
// CONSTRUCTOR DE ESTADO POR DEFECTO
// ═══════════════════════════════════════════════════════════

/**
 * Estado inicial avanzado de combate (Fase 2).
 * @returns {object}
 */
export function createCombatState() {
  return {
    stance: 'balanced',
    stanceCooldown: 0,
    stanceLastChanged: 0,
    focusWindowActive: false,
    focusWindowEnd: 0,
    focusAction: null,
    comboMeter: 0,
    comboCount: 0,
    comboHitMax: 20,
    comboSequence: [],
    recentActions: [],
    comboResetAt: 0,
    maxComboCount: 0,
    drama: 0,
    heroicReady: false,
    heroicUsed: false,
    heroicActive: false,
    heroicEnd: 0,
    sequenceProcs: [],
    currentPhase: 1,
    phaseThresholds: [],
    enemyParts: {},
    allyOrders: {},
    prepOpen: false,
    environment: [],
    rankData: {
      hitsTaken: 0,
      damageDealt: 0,
      damageReceived: 0,
      maxCombo: 0,
      parries: 0,
      dodges: 0,
      environmentUsed: 0,
      heroicMomentUsed: false,
      turns: 0,
      alliesAliveStart: 0,
      alliesAliveEnd: 0,
    },
  };
}

/**
 * Crea un estado de juego limpio.
 *
 * @param {Object} [options]
 * @param {string} [options.storyId='eco']
 * @param {string} [options.storyTitle='ECO']
 * @param {string} [options.playerClass='guerrero']
 * @param {string} [options.playerName='']
 * @param {Object} [options.classStats] — stats base de la clase; si no se provee se usan los de la clase por defecto
 * @returns {Object} Estado de juego completo
 */
export function createDefaultGameState(options = {}) {
  const {
    storyId = 'eco',
    storyTitle = 'ECO',
    playerClass = 'guerrero',
    playerName = '',
    classStats = null,
  } = options;

  const stats = classStats || {
    hp: 100, maxHp: 100,
    mp: 60, maxMp: 60,
    str: 10, mag: 8, agi: 10, vit: 10,
  };

  return {
    // ── METADATOS ──
    meta: {
      schemaVersion: STATE_SCHEMA_VERSION,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },

    // ── IDENTIDAD DEL JUGADOR ──
    playerName,
    playerClass,
    nameRevealed: false,

    // ── PROGRESIÓN ──
    level: 1,
    xp: 0,
    xpNext: 100,

    // ── STATS (campos planos mantenidos por compatibilidad) ──
    hp: stats.hp,
    maxHp: stats.maxHp,
    mp: stats.mp,
    maxMp: stats.maxMp,
    str: stats.str,
    mag: stats.mag,
    agi: stats.agi,
    vit: stats.vit,

    // ── ESTADO GENERAL ──
    statusEffects: ['Consciente'],
    gold: 0,
    morality: 50,

    // ── HISTORIA ──
    storyId,
    storyTitle,
    chapter: 1,
    scene: 'inicio',
    turn: 0,
    history: [],
    isLoading: false,

    // ── COMBATE ──
    inCombat: false,
    combatStarted: false,
    enemy: null,
    enemyLoopTimer: null,
    parryWindow: false,
    parryWindowStart: 0,
    parryResult: 'none',
    dodgeResult: 'none',
    defending: false,

    // Estado avanzado de Fase 2 (posturas, combos, drama, ranking...)
    combatState: createCombatState(),

    // Pasivas de clase en combate
    passive: {
      firstAttackUsed: false,
      shadowEvasionReady: false,
      lifeStealProc: false,
    },

    // Buffs/debuffs de combate (declarados explícitamente)
    buffStrTurns: 0,
    buffDragon: false,
    buffDragonTurns: 0,
    buffDmgUp: 0,
    evasionActive: false,
    barrierActive: false,
    shieldActive: false,

    // Habilidades
    skills: [],
    skillCooldowns: {},

    // ── INVENTARIO Y EQUIPO ──
    // Inventario plano (legacy). Durante la transición se mantienen ambas
    // representaciones; el inventario categorizado se construye progresivamente.
    inventory: [],

    // Inventario categorizado (objetivo de DESIGN.md)
    inventory2: {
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
    },

    equipment: {
      weapon: null,
      armor: null,
      accessory: null,
    },

    // Sets de equipo guardables (Fase 5C)
    equipmentSets: [],

    // ── PARTY, ALIADOS Y RELACIONES ──
    npcs: [],
    romance: [],
    family: [],
    married: false,
    spouseName: null,

    // Party estructurada (objetivo de DESIGN.md)
    party: {
      active: [],
      reserve: [],
      compatibility: {},
      synergy: {},
    },

    // ── CAMPAMENTO ──
    camp: {
      level: 1,
      unlocked: ['rest', 'storage'],
      alliesPresent: [],
      upgrades: [],
    },

    // ── HOGAR Y PROPIEDADES ──
    housing: {
      activeProperty: null,        // id de la propiedad usada como base actual
      ownedProperties: [],         // ids de propiedades compradas
      rentedProperties: [],        // ids de propiedades alquiladas (room)
      rentedOutProperties: [],     // ids de propiedades en alquiler para ingresos
      upgradesByProperty: {},      // { propertyId: [upgradeId, ...] }
      lastRentCollection: null,    // día del último cobro de alquileres
      totalRentEarned: 0,          // estadística acumulada
      totalInvested: 0,            // oro total invertido en propiedades
    },

    // ── MUNDO ──
    currentZone: 'altar_septimo',
    discoveredZones: ['altar_septimo'],

    // Tiempo (legacy + objetivo)
    timeOfDay: 'dia',
    weather: 'despejado',
    time: {
      day: 1,
      hour: 8,
      totalHours: 8,
    },

    // Estado mundial (objetivo de DESIGN.md)
    worldState: {
      factionPower: {},
      zoneStatus: {},
      regionStatus: {},
      pendingEvents: [],
      discoveredZones: ['altar_septimo'],
      currentZone: 'altar_septimo',
      memory: {
        events: [],
        destroyedZones: [],
        deadNpcs: [],
        risenFactions: [],
        fallenFactions: [],
        completedStories: [],
        keyChoices: [],
      },
    },

    // Mapa
    map: {
      mode: 'world',
      instanceId: null,
      filters: [],
      zoom: 1,
      pan: { x: 0, y: 0 },
    },

    // Misiones (objetivo de DESIGN.md)
    quests: {
      main: null,
      secondary: [],
      completed: [],
      failed: [],
    },

    // ── MEMORIA Y DECISIONES ──
    keyChoices: [],
    worldFlags: [],
    anchors: [],
    journal: [],
    bestiary: [],

    // ── ARCO NARRATIVO ──
    arc: {
      act: 1,
      tension: 2,
      looming: '',
      pendingTwist: false,
      turnsInAct: 0,
      peakReached: false,
    },

    // ── MOMENTOS DE TENSIÓN (Fase 3B) ──
    tensionMoment: null,

    // ── DIÁLOGO ÍNTIMO (Fase 3D) ──
    intimacyMode: null,

    // ── ENCUENTROS EMERGENTES (Fase 4A) ──
    lastEncounterDay: -1,
    lastEncounterZone: null,

    // ── MODO LIBRE ──
    freeModeTurnInterval: 4,
    freeModeActionsMax: 3,
    freeModeActionsLeft: 0,
    inFreeMode: false,
    freeModeUsed: {},
    lastTurnWasCombat: false,

    // ── TRANSFORMACIONES ──
    transformations: [],
    activeTransform: null,

    // ── SISTEMAS POR HISTORIA ──
    scars: 0,
    scarPower: 0,
    cicatrizFlags: { scarMemories: [], factionChoice: null, ending: null },
    isCycling: false,

    curseDaysLeft: 21,
    curseProgress: 0,
    maldicionFlags: { aliviosUsados: 0, reyConfrontado: false, sacrificios: 0, ending: null },
    curseProgress: 0,

    bugLevel: 0,
    bugLog: [],

    loopCount: 0,
    loopCheckpoint: '',
    loopMemories: [],

    kisakiPlayerLv: 1,
    kisakiLordLv: 100,

    // ── AVENTURERO DESDE CERO ──
    guildRank: 'F',
    guildRankPoints: 0,
    aventureroFlags: {},
    coliseumRecord: { wins: 0, losses: 0, currentTournament: null },

    // ── EL RECIPIENTE ──
    umbralCharge: 0,
    recipienteFlags: { acceptedEchoes: [], deniedEchoes: [], forjaDecision: null, tyrantRejected: false, ending: null },

    ecos: [],
    ecoFlags: { awakenedOrder: [], sealsResolved: [], sixthConfronted: false, ending: null },
    ecoInterference: null,
    activeEcoVoice: null,
    ecoTurnsSinceLastInterference: 0,
    ecoScheduled: null,

    divineFragments: 0,
    divinePowerStability: 20,
    godName: null,
    divineBursts: 0,
    diosRotoFlags: { fragments: [], factionInfluence: { justicieros_dios: 0, temerosos_dios: 0, exterminadores_dios: 0 }, confrontedSorvael: false, ending: null },

    aldricProgress: {
      lastCheckedTurn: 0,
      events: [],
      threatLevel: 0,
      worldFavor: 50,
      lastNews: null,
      autoUpdate: true,
      lastAutoTurn: 0,
      zonesCleared: [],
    },

    parallelWorldDmg: 0,
    parallelWorldState: 'intacto',
    parallelWorldEvents: [],
    parallelRevealLevel: 0,
    parallelLastUpdate: 0,

    // ── ESPECIALIZACIÓN ──
    spec: {
      tier1: null,
      tier2: null,
      passives: [],
    },

    // Multiplicadores temporales
    xpMult: 1.0,

    // Consumables legacy (mantenido por compatibilidad hasta migración completa)
    consumables: [
      { id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 40, qty: 2 },
      { id: 'pocion_mp', name: 'Poción de Maná', icon: '💙', effect: 'mp', value: 30, qty: 1 },
    ],
  };
}

// ═══════════════════════════════════════════════════════════
// ESTADO GLOBAL MUTABLE (singleton)
// ═══════════════════════════════════════════════════════════

export let G = createDefaultGameState();

// ═══════════════════════════════════════════════════════════
// MUTADORES CENTRALES (base para futuros controladores)
// ═══════════════════════════════════════════════════════════

/**
 * Reemplaza el estado global por un nuevo estado limpio.
 * Úsese al iniciar una nueva partida.
 */
export function resetGameState(options) {
  G = createDefaultGameState(options);
  return G;
}

/**
 * Reemplaza el estado global por uno cargado desde guardado.
 * Úsese desde SaveController después de migrar el guardado.
 */
export function setGameState(newState) {
  G = newState;
  return G;
}

/**
 * Actualiza el campo updatedAt de los metadatos.
 */
export function touchGameState() {
  if (G.meta) {
    G.meta.updatedAt = new Date().toISOString();
  }
}

/**
 * Devuelve el día actual del juego.
 * @returns {number}
 */
export function getDay() {
  return G.time?.day ?? 1;
}

/**
 * Establece el día actual del juego.
 * @param {number} day
 */
export function setDay(day) {
  if (!G.time || typeof G.time !== 'object') {
    G.time = { day: 1, hour: 8, totalHours: 8 };
  }
  G.time.day = day;
}
