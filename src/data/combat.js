// ═══════════════════════════════════════════════════════════
// DATOS Y CONSTANTES DE COMBATE
// ═══════════════════════════════════════════════════════════

const ENEMY_COOLDOWNS = {
  default: 3200,
  fire:    2800,
  ice:     3500,
  dark:    3000,
  holy:    3400,
  beast:   2400,
};

// Cuánto dura la advertencia visual antes del golpe (ms)

const WARNING_DURATION = 1200;

const PLAYER_COOLDOWNS = {
  attack: 1400,
  magic:  2200,
  defend:  800,
  heal:   2800,
  dodge:  1000,
};


const ACTION_BTN_MAP = {
  attack: 'btn-attack',
  magic:  'magic-btn',
  defend: 'btn-defend',
  heal:   'btn-heal',
  dodge:  'btn-dodge',
};


const ACTION_BAR_MAP = {
  attack: 'cd-attack',
  magic:  'cd-magic',
  defend: 'cd-defend',
  heal:   'cd-heal',
  dodge:  'cd-dodge',
};

const TRANSFORM_CD = 3000; // ms entre cambios de transformación

// ═══════════════════════════════════════════════════════════
// POSTURAS DE FASE 2
// ═══════════════════════════════════════════════════════════

const STANCES = {
  // Equilibrio: base, buena para esquivar y cambiar de postura
  balanced: {
    id: 'balanced',
    name: 'Equilibrio',
    icon: '⚖️',
    desc: 'Sin bonus ni penalización. Permite esquivar y cambiar de postura sin coste extra.',
    attackSpeedMult: 1.0,
    damageMult: 1.0,
    damageTakenMult: 1.0,
    parryWindowMult: 1.0,
    dodgeWindowMult: 1.0,
    comboGainMult: 1.0,
    dramaGainMult: 1.0,
  },
  // Férrea: tanque, parry amplio, daño reducido
  iron: {
    id: 'iron',
    name: 'Férrea',
    icon: '🛡️',
    desc: 'Reduce el daño recibido y amplía la ventana de parry. Menos daño propio.',
    attackSpeedMult: 0.85,
    damageMult: 0.85,
    damageTakenMult: 0.65,
    parryWindowMult: 1.5,
    dodgeWindowMult: 0.7,
    comboGainMult: 0.8,
    dramaGainMult: 1.1,
  },
  // Veloz: rápida, esquiva amplia, combos rápidos
  swift: {
    id: 'swift',
    name: 'Veloz',
    icon: '💨',
    desc: 'Ataca más rápido y esquiva con ventana amplia. Recibe más daño si te golpean.',
    attackSpeedMult: 1.25,
    damageMult: 0.95,
    damageTakenMult: 1.25,
    parryWindowMult: 0.8,
    dodgeWindowMult: 1.4,
    comboGainMult: 1.25,
    dramaGainMult: 1.0,
  },
  // Letal: daño alto, defensa baja
  lethal: {
    id: 'lethal',
    name: 'Letal',
    icon: '🗡️',
    desc: 'Daño masivo a costa de recibir más daño. Ideal para romper guardias.',
    attackSpeedMult: 1.0,
    damageMult: 1.35,
    damageTakenMult: 1.35,
    parryWindowMult: 0.75,
    dodgeWindowMult: 0.9,
    comboGainMult: 1.1,
    dramaGainMult: 1.2,
  },
  // Arcana: habilidades más baratas y potentes
  arcane: {
    id: 'arcane',
    name: 'Arcana',
    icon: '🔮',
    desc: 'Potencia habilidades mágicas y reduce su coste de MP. Físicamente frágil.',
    attackSpeedMult: 0.9,
    damageMult: 1.0,
    damageTakenMult: 1.2,
    parryWindowMult: 0.85,
    dodgeWindowMult: 1.0,
    comboGainMult: 0.9,
    dramaGainMult: 1.15,
    mpCostMult: 0.75,
    skillPowerMult: 1.25,
  },
  // Sombría: riesgo/recompensa, más drama, lifesteal sutil
  shadow: {
    id: 'shadow',
    name: 'Sombría',
    icon: '🌑',
    desc: 'Aumenta el drama ganado y roba vida con cada golpe. Daño recibido elevado.',
    attackSpeedMult: 1.05,
    damageMult: 1.15,
    damageTakenMult: 1.3,
    parryWindowMult: 0.9,
    dodgeWindowMult: 1.1,
    comboGainMult: 1.0,
    dramaGainMult: 1.35,
    lifeStealRatio: 0.08,
  },
};

const STANCE_CHANGE_COOLDOWN = 3000; // ms entre cambios de postura
const FOCUS_WINDOW_DURATION = 2500;  // ms que dura la Ventana de Enfoque
const COMBO_RESET_DELAY = 4000;      // ms sin golpear para resetear combo
const COMBO_LIGHT_GAIN = 12;         // combo-meter ganado por ataque ligero
const COMBO_HEAVY_GAIN = 22;         // combo-meter ganado por ataque pesado
const COMBO_SKILL_GAIN = 18;         // combo-meter ganado por habilidad
const COMBO_MAX = 100;

const DRAMA_MAX = 100;
const DRAMA_GAIN_ON_HIT = 6;
const DRAMA_GAIN_ON_PARRY = 18;
const DRAMA_GAIN_ON_DODGE = 14;
const DRAMA_GAIN_ON_DAMAGE_TAKEN = 4;
const DRAMA_GAIN_ON_COMBO_MILESTONE = 15;
const DRAMA_GAIN_ON_CRIT = 8;
const DRAMA_GAIN_ON_KILL = 25;
const DRAMA_GAIN_ON_PERFECT_PARRY = 20;
const DRAMA_GAIN_ON_PERFECT_DODGE = 16;

const COMBO_DAMAGE_BONUS_PER_HIT = 0.03;
const COMBO_DAMAGE_BONUS_MAX = 0.30;
const COMBO_HIT_MAX = 20;

const HEROIC_DURATION_MS = 8000;
const HEROIC_DAMAGE_MULT = 1.25;
const HEROIC_ATK_SPEED_MULT = 1.15;
const HEROIC_DAMAGE_TAKEN_MULT = 0.80;

// ═══════════════════════════════════════════════════════════
// FASES DE JEFE, PARTES Y ENTORNO (Fase 2C)
// ═══════════════════════════════════════════════════════════

const DEFAULT_BOSS_PHASE_THRESHOLDS = [0.75, 0.50, 0.25];

// Multiplicadores aplicados al ATK del jefe en cada fase (fase 1 = base)
const BOSS_PHASE_ATK_MULT = {
  1: 1.0,
  2: 1.2,
  3: 1.35,
  4: 1.5,
};

// Partes destructibles por defecto según patrón de enemigo
const DEFAULT_BOSS_PARTS = {
  default: [
    { id: 'shield_arm', name: 'Brazo escudo', hp: 0.15, effect: 'weaken', value: 0.2, icon: '🛡️' },
  ],
  beast: [
    { id: 'fangs', name: 'Colmillos', hp: 0.12, effect: 'weaken', value: 0.25, icon: '🦷' },
    { id: 'claws', name: 'Garras', hp: 0.10, effect: 'slow', value: 1, icon: '🐾' },
  ],
  fire: [
    { id: 'core', name: 'Núcleo ígneo', hp: 0.18, effect: 'expose', value: 0.3, icon: '🔥' },
  ],
  ice: [
    { id: 'frost_spine', name: 'Espina de escarcha', hp: 0.14, effect: 'weaken', value: 0.2, icon: '❄️' },
  ],
  dark: [
    { id: 'shadow_veil', name: 'Velo sombrío', hp: 0.15, effect: 'expose', value: 0.25, icon: '🌑' },
  ],
  holy: [
    { id: 'halo', name: 'Halo protector', hp: 0.16, effect: 'weaken', value: 0.2, icon: '✨' },
  ],
  boss: [
    { id: 'crown', name: 'Corona de mando', hp: 0.12, effect: 'weaken', value: 0.15, icon: '👑' },
    { id: 'heart', name: 'Corazón infernal', hp: 0.20, effect: 'expose', value: 0.35, icon: '❤️‍🔥' },
  ],
};

// Objetos de entorno interactivo por defecto
const DEFAULT_ENVIRONMENT_OBJECTS = {
  cave: [
    { id: 'stalactite', name: 'Estalactita', icon: '🪨', effect: 'damage', value: 0.12, uses: 1 },
    { id: 'glowing_moss', name: 'Musgo luminoso', icon: '✨', effect: 'heal', value: 0.15, uses: 1 },
  ],
  forest: [
    { id: 'thorn_bush', name: 'Zarzas', icon: '🌿', effect: 'damage', value: 0.08, uses: 2 },
    { id: 'healing_spring', name: 'Manantial', icon: '💧', effect: 'heal', value: 0.12, uses: 1 },
  ],
  ruin: [
    { id: 'loose_pillar', name: 'Pilar inestable', icon: '🏛️', effect: 'stun', value: 1, uses: 1 },
    { id: 'ancient_rune', name: 'Runa antigua', icon: '🔮', effect: 'mp', value: 15, uses: 1 },
  ],
  generic: [
    { id: 'rock', name: 'Roca suelta', icon: '🪨', effect: 'damage', value: 0.10, uses: 1 },
    { id: 'torch', name: 'Antorcha', icon: '🔥', effect: 'damage', value: 0.08, uses: 2 },
  ],
};

// ═══════════════════════════════════════════════════════════
// ÓRDENES DE ALIADOS Y RANKING POST-COMBATE (Fase 2D)
// ═══════════════════════════════════════════════════════════

const ALLY_ORDERS = {
  balanced: {
    id: 'balanced',
    name: 'Equilibrado',
    icon: '⚖️',
    desc: 'Comportamiento por defecto: ataca y cura según su rol.',
    damageMult: 1.0,
    healMult: 1.0,
    defendChance: 0.0,
  },
  aggressive: {
    id: 'aggressive',
    name: 'Agresivo',
    icon: '🔥',
    desc: 'Prioriza el daño; no cura.',
    damageMult: 1.25,
    healMult: 0.0,
    defendChance: 0.0,
  },
  defensive: {
    id: 'defensive',
    name: 'Defensivo',
    icon: '🛡️',
    desc: 'Reduce el daño propio y protege al jugador.',
    damageMult: 0.75,
    healMult: 0.0,
    defendChance: 0.35,
  },
  support: {
    id: 'support',
    name: 'Apoyo',
    icon: '💚',
    desc: 'Prioriza curar/bufar; ataca solo si nadie necesita ayuda.',
    damageMult: 0.6,
    healMult: 1.4,
    defendChance: 0.0,
  },
};

const RANK_MULTIPLIERS = {
  S: 1.5,
  A: 1.25,
  B: 1.0,
  C: 0.75,
};

const RANK_SCORE_THRESHOLDS = {
  S: 900,
  A: 700,
  B: 500,
  C: 0,
};

// Secuencias de combo: patrones de acciones que desencadenan efectos especiales.
// Efectos soportados: bonusDamage, stun, lifesteal, mpRefund.
const COMBO_SEQUENCES = [
  {
    id: 'iron_breaker',
    name: 'Rompehierros',
    sequence: ['attack', 'attack', 'attack'],
    effect: 'stun',
    value: 1,
    message: '💥 ¡Rompehierros! Tu combo aturde al enemigo.',
  },
  {
    id: 'arcane_blade',
    name: 'Hoja Arcana',
    sequence: ['attack', 'magic', 'attack'],
    effect: 'bonusDamage',
    value: 0.45,
    message: '✨ ¡Hoja Arcana! Tu siguiente golpe inflige daño extra.',
  },
  {
    id: 'shadow_dance',
    name: 'Danza de Sombras',
    sequence: ['dodge', 'attack', 'attack'],
    effect: 'lifesteal',
    value: 0.25,
    message: '🌑 ¡Danza de Sombras! Robas vida con tu contraataque.',
  },
  {
    id: 'tactical_flow',
    name: 'Flujo Táctico',
    sequence: ['defend', 'attack', 'magic'],
    effect: 'mpRefund',
    value: 0.5,
    message: '⚡ ¡Flujo Táctico! Recuperas parte del MP gastado.',
  },
];

/**
 * Constantes y datos de configuración del sistema de combate.
 *
 * @property {Object} ENEMY_COOLDOWNS - Cooldown de ataque por patrón de enemigo (ms)
 * @property {number} WARNING_DURATION - Duración de la advertencia visual antes del ataque (ms)
 * @property {Object} PLAYER_COOLDOWNS - Cooldown base por acción del jugador (ms)
 * @property {Object} ACTION_BTN_MAP - Mapa acción → ID del botón DOM
 * @property {Object} ACTION_BAR_MAP - Mapa acción → ID de la barra de cooldown DOM
 * @property {number} TRANSFORM_CD - Cooldown de transformación en combate (ms)
 * @property {Object} STANCES - Definiciones de posturas (aggressive, defensive, etc.)
 * @property {number} STANCE_CHANGE_COOLDOWN - Tiempo entre cambios de postura (ms)
 * @property {number} FOCUS_WINDOW_DURATION - Ventana de parry/esquiva (ms)
 * @property {number} COMBO_RESET_DELAY - Tiempo sin acción para resetear combo (ms)
 * @property {number} COMBO_LIGHT_GAIN - Carga de combo por ataque ligero
 * @property {number} COMBO_HEAVY_GAIN - Carga de combo por ataque pesado
 * @property {number} COMBO_SKILL_GAIN - Carga de combo por habilidad
 * @property {number} COMBO_MAX - Máximo de combo
 * @property {number} DRAMA_MAX - Máximo de drama
 * @property {number} DRAMA_GAIN_ON_HIT - Drama por golpe acertado
 * @property {number} DRAMA_GAIN_ON_PARRY - Drama por parry
 * @property {number} DRAMA_GAIN_ON_DODGE - Drama por esquiva
 * @property {number} DRAMA_GAIN_ON_DAMAGE_TAKEN - Drama por daño recibido
 * @property {number} DRAMA_GAIN_ON_COMBO_MILESTONE - Drama por hito de combo
 * @property {number} DRAMA_GAIN_ON_CRIT - Drama por crítico
 * @property {number} DRAMA_GAIN_ON_KILL - Drama por asesinato
 * @property {number} DRAMA_GAIN_ON_PERFECT_PARRY - Drama por parry perfecto
 * @property {number} DRAMA_GAIN_ON_PERFECT_DODGE - Drama por esquiva perfecta
 * @property {number} COMBO_DAMAGE_BONUS_PER_HIT - Bonus de daño por carga de combo
 * @property {number} COMBO_DAMAGE_BONUS_MAX - Bonus de daño máximo por combo
 * @property {number} COMBO_HIT_MAX - Hits máximos de combo
 * @property {number} HEROIC_DURATION_MS - Duración del Momento Heroico (ms)
 * @property {number} HEROIC_DAMAGE_MULT - Multiplicador de daño en heroico
 * @property {number} HEROIC_ATK_SPEED_MULT - Multiplicador de velocidad de ataque en heroico
 * @property {number} HEROIC_DAMAGE_TAKEN_MULT - Multiplicador de daño recibido en heroico
 * @property {Array} COMBO_SEQUENCES - Secuencias especiales de combo
 * @property {Array} DEFAULT_BOSS_PHASE_THRESHOLDS - Umbrales de fase por defecto para jefes
 * @property {number} BOSS_PHASE_ATK_MULT - Multiplicador de ataque por fase de jefe
 * @property {Array} DEFAULT_BOSS_PARTS - Partes seleccionables por defecto para jefes
 * @property {Array} DEFAULT_ENVIRONMENT_OBJECTS - Objetos de entorno por defecto
 * @property {Object} ALLY_ORDERS - Órdenes disponibles para aliados
 * @property {Object} RANK_MULTIPLIERS - Multiplicadores de recompensa por rango
 * @property {Object} RANK_SCORE_THRESHOLDS - Umbrales de puntuación por rango
 */
export {
  ENEMY_COOLDOWNS,
  WARNING_DURATION,
  PLAYER_COOLDOWNS,
  ACTION_BTN_MAP,
  ACTION_BAR_MAP,
  TRANSFORM_CD,
  STANCES,
  STANCE_CHANGE_COOLDOWN,
  FOCUS_WINDOW_DURATION,
  COMBO_RESET_DELAY,
  COMBO_LIGHT_GAIN,
  COMBO_HEAVY_GAIN,
  COMBO_SKILL_GAIN,
  COMBO_MAX,
  DRAMA_MAX,
  DRAMA_GAIN_ON_HIT,
  DRAMA_GAIN_ON_PARRY,
  DRAMA_GAIN_ON_DODGE,
  DRAMA_GAIN_ON_DAMAGE_TAKEN,
  DRAMA_GAIN_ON_COMBO_MILESTONE,
  DRAMA_GAIN_ON_CRIT,
  DRAMA_GAIN_ON_KILL,
  DRAMA_GAIN_ON_PERFECT_PARRY,
  DRAMA_GAIN_ON_PERFECT_DODGE,
  COMBO_DAMAGE_BONUS_PER_HIT,
  COMBO_DAMAGE_BONUS_MAX,
  COMBO_HIT_MAX,
  HEROIC_DURATION_MS,
  HEROIC_DAMAGE_MULT,
  HEROIC_ATK_SPEED_MULT,
  HEROIC_DAMAGE_TAKEN_MULT,
  COMBO_SEQUENCES,
  DEFAULT_BOSS_PHASE_THRESHOLDS,
  BOSS_PHASE_ATK_MULT,
  DEFAULT_BOSS_PARTS,
  DEFAULT_ENVIRONMENT_OBJECTS,
  ALLY_ORDERS,
  RANK_MULTIPLIERS,
  RANK_SCORE_THRESHOLDS,
};

