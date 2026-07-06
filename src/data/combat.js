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

export { ENEMY_COOLDOWNS, WARNING_DURATION, PLAYER_COOLDOWNS, ACTION_BTN_MAP, ACTION_BAR_MAP, TRANSFORM_CD };

