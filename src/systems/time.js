// ═══════════════════════════════════════════════════════════
// TimeController
// ═══════════════════════════════════════════════════════════
//
// Utilidad compartida para avanzar el tiempo del mundo.
// Mantiene sincronizados G.time.day, G.time.hour, G.time.totalHours
// y G.timeOfDay con el ciclo del juego.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { TIME_CYCLE } from '../data/world.js';

const MINUTES_PER_DAY = 1440;

/**
 * Inicializa el objeto G.time si no existe o es inválido.
 */
function ensureTime() {
  if (!G.time || typeof G.time !== 'object') {
    G.time = { day: 1, hour: 8, totalHours: 8 };
  }
}

/**
 * Devuelve la hora actual del día en minutos (0–1439).
 * @returns {number}
 */
export function getCurrentMinutes() {
  ensureTime();
  return Math.round((G.time.hour || 0) * 60);
}

/**
 * Avanza el tiempo una cantidad de minutos.
 * @param {number} minutes
 */
export function advanceMinutes(minutes) {
  if (!minutes || minutes <= 0) return;
  ensureTime();

  const currentMinutes = getCurrentMinutes();
  const newMinutes = currentMinutes + minutes;
  const daysPassed = Math.floor(newMinutes / MINUTES_PER_DAY);
  const remainderMinutes = newMinutes % MINUTES_PER_DAY;

  G.time.hour = remainderMinutes / 60;
  G.time.totalHours = (G.time.totalHours || 0) + minutes / 60;
  G.time.day = (G.time.day || 1) + daysPassed;

  updateTimeOfDay(remainderMinutes);
}

/**
 * Avanza el tiempo un número de períodos del ciclo (amanecer, día, atardecer, noche).
 * @param {number} steps
 */
export function advanceTimeOfDay(steps = 1) {
  ensureTime();
  const idx = TIME_CYCLE.indexOf(G.timeOfDay);
  if (idx === -1) {
    G.timeOfDay = TIME_CYCLE[0];
    return;
  }
  const newIdx = (idx + steps) % TIME_CYCLE.length;
  const daysPassed = Math.floor((idx + steps) / TIME_CYCLE.length);
  G.timeOfDay = TIME_CYCLE[newIdx];
  G.time.day = (G.time.day || 1) + daysPassed;
  G.time.totalHours = (G.time.totalHours || 0) + steps * 6;
  G.time.hour = timeOfDayToHour(G.timeOfDay);
}

function updateTimeOfDay(minutes) {
  let tod;
  if (minutes < 360) tod = 'amanecer';
  else if (minutes < 720) tod = 'dia';
  else if (minutes < 1080) tod = 'atardecer';
  else tod = 'noche';
  G.timeOfDay = tod;
}

function timeOfDayToHour(tod) {
  switch (tod) {
    case 'amanecer': return 6;
    case 'dia': return 12;
    case 'atardecer': return 18;
    case 'noche': return 0;
    default: return 8;
  }
}

/**
 * Formatea minutos como "Xh Ym".
 * @param {number} minutes
 * @returns {string}
 */
export function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h <= 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
