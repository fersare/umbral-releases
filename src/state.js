// ═══════════════════════════════════════════════════════════
// GLOBAL GAME STATE
// ═══════════════════════════════════════════════════════════

// GAME STATE
// ═════════════════════════════════════
export let G = {
  playerName: '',
  playerClass: 'guerrero',
  chapter: 1,
  scene: 'PRÓLOGO',
  nameRevealed: false,   // true cuando el jugador se presenta a algún NPC

  // Stats
  level: 1, xp: 0, xpNext: 100,
  hp: 100, maxHp: 100,
  mp: 60, maxMp: 60,
  str: 10, mag: 8, agi: 10, vit: 10,

  // State
  statusEffects: ['Consciente'],
  inventory: [],
  gold: 0,

  // Combat
  inCombat: false,
  combatStarted: false,   // true solo después de presionar INICIAR BATALLA

  // ── PASIVAS DE CLASE ──
  passive: {
    firstAttackUsed: false,   // cazador: primer golpe ya consumido
    shadowEvasionReady: false, // asesino: buff post-esquive listo
    lifeStealProc: false,      // sanador: proc visual
  },
  enemyLoopTimer: null,   // referencia al setInterval del enemigo
  parryWindow: false,     // true durante la ventana de parry (sesión 3)
  parryWindowStart: 0,    // timestamp de cuándo empezó la ventana actual
  parryResult: 'none',    // 'perfect' | 'hold' | 'none'
  dodgeResult: 'none',    // 'perfect' | 'normal' | 'none' — resultado de esquiva
  defending: false,
  enemy: null,

  // Skills
  skills: [],          // { id, name, icon, mp, type, power, effect, world }
  skillCooldowns: {},  // id -> turns remaining

  // Story history for AI context
  history: [],
  turn: 0,
  isLoading: false,

  // Free mode
  freeModeTurnInterval: 4,
  freeModeActionsMax: 3,
  freeModeActionsLeft: 0,
  inFreeMode: false,
  freeModeUsed: {},
  lastTurnWasCombat: false,

  // NPCs & Relations
  npcs: [],  // { id, name, avatar, role, relation, affinity, romanceable, romanceStage, romanceEvents }

  // Romance & Family
  romance: [],     // [ { name, avatar, affection:0-100, stage, milestones:[], petName, partnerId } ]

  // Key Decisions
  keyChoices: [],  // { turn, text, consequence }

  // World Flags — decisiones con impacto diferido visible
  worldFlags: [],

  // Memoria emocional
  anchors: [],

  // Arco narrativo
  arc: { act:1, tension:2, looming:'', pendingTwist:false, turnsInAct:0, peakReached:false },

  // Morality (0=pure dark, 50=neutral, 100=pure light)
  morality: 50,

  // Equipment
  equipment: {
    weapon:    null,  // { name, icon, stat, bonus }
    armor:     null,
    accessory: null,
  },

  // Bestiary
  bestiary: [],  // { name, avatar, title, maxHp, timesDefeated, zone }

  // Journal
  journal: [],  // { chapter, scene, text, turn }

  // World Map
  currentZone: 'altar_invocacion',   // overridden by applyStoryModifiers
  discoveredZones: ['altar_invocacion'],

  // Time & Weather
  timeOfDay: 'amanecer',
  weather: 'despejado',

  // Story selection
  storyId: 'eco',        // active story id
  storyTitle: 'ECO',     // display title
  xpMult: 1.0,            // story XP multiplier

  // ── CICATRIZ: scar tracking ──
  scars: 0,               // deaths/scars accumulated
  scarPower: 0,           // power bonus from scars
  isCycling: false,       // currently in death-cycle

  // ── MALDICIÓN: countdown ──
  curseDaysLeft: 21,      // days before curse consumes
  curseProgress: 0,       // 0-100 corruption visible

  // ── SISTEMA ROTO: bug level ──
  bugLevel: 0,            // 0-10, higher = wilder effects
  bugLog: [],             // list of bug events this run

  // ── RE:ZERO: loop system ──
  loopCount: 0,           // times died and returned
  loopCheckpoint: '',     // name of current checkpoint
  loopMemories: [],       // memories only player retains

  // ── KISAKI: level gap ──
  kisakiPlayerLv: 1,      // Kisaki's real level in game
  kisakiLordLv: 100,      // the tyrant "Lord Kisaki" level

  // ── ECO SYSTEM (story: eco) ──
  ecos: [],            // awakened echos: { id, name, icon, trauma, abilityName, color }
  ecoInterference: null, // { ecoName, description } — when an eco takes brief control
  activeEcoVoice: null,  // which eco is "speaking" this turn

  // ── ÁRBOL DE ESPECIALIZACIÓN ──
  spec: {
    tier1: null,   // id de especialización tier 1 elegida
    tier2: null,   // id de especialización tier 2 elegida
    passives: [],  // pasivas adicionales activas [ { name, icon, desc, id } ]
  },

  // ── ALDRIC SYSTEM (story: mas_rapido) ──
  aldricProgress: {
    lastCheckedTurn: 0,       // último turno en que se consultaron noticias
    events: [],               // historial de eventos de Aldric [ { turn, summary } ]
    threatLevel: 0,           // 0=desconocido, 1=lejos, 2=cerca, 3=directo rival
    worldFavor: 50,           // 0-100: cuánto favorece el mundo a Aldric vs jugador
    lastNews: null,           // texto de la última noticia generada
    autoUpdate: true,         // si Aldric actualiza automáticamente
    lastAutoTurn: 0,          // último turno de auto-update
    zonesCleared: [],         // zonas que Aldric ya completó
  },

  // ── PRECIO DEL REINO — daño al mundo paralelo ──
  parallelWorldDmg: 0,      // 0-100: cuánto daño acumulado. 0=intacto, 100=destruido
  parallelWorldState: 'intacto', // 'intacto' | 'deteriorando' | 'crisis' | 'agonizante'
  parallelWorldEvents: [],  // eventos de daño registrados
  parallelRevealLevel: 0,   // 0=sin pistas, 1=rumores, 2=evidencia, 3=certeza
  parallelLastUpdate: 0,    // turno del último update

  // ── ECO — aparición garantizada y personalidades fijas ──
  ecoTurnsSinceLastInterference: 0, // turnos desde última interferencia de Eco
  ecoScheduled: null,               // próximo Eco programado para interferir { id, scheduledTurn }

  // ── DIOS ROTO SYSTEM (story: dios_roto) ──
  divineFragments: 0,     // fragments of divine memory recovered
  divinePowerStability: 20, // 0=chaos, 100=controlled
  godName: null,          // their divine name if remembered
  divineBursts: 0,        // times uncontrolled power has exploded

  // Transformations
  transformations: [],    // { id, name, icon, desc, strBonus, magBonus, agiBonus, vitBonus, hpBonus, mpBonus, active }
  activeTransform: null,  // id of active transformation

  // Consumables (usable in and out of combat)
  consumables: [
    { id:'pocion_hp', name:'Poción de Vida', icon:'🧪', effect:'heal', value:40, qty:2 },
    { id:'pocion_mp', name:'Poción de Maná', icon:'💙', effect:'mp', value:30, qty:1 },
  ],

  // Family
  family: [],      // { name, avatar, role:'hijo'|'hija', age, trait }
  married: false,
  spouseName: null,
};


export function resetGameState() { G = { ...G }; }