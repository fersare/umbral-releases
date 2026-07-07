// ═══════════════════════════════════════════════════════════
// WorldCalendar — Fase 4D
// ═══════════════════════════════════════════════════════════
//
// Calendario del mundo con estaciones, deadlines de misiones y
// eventos programados. Mantiene coherencia entre G.time.day y
// la representación narrativa del tiempo.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { showNotif, showToast } from '../ui/notifications.js';
import { changeReputation } from '../controllers/economyController.js';
import { recordWorldEvent } from '../controllers/worldMemoryController.js';

export const SEASONS = [
  { id: 'spring', label: 'Primavera', icon: '🌸', days: 90, desc: 'Renacimiento, lluvias y caminos fangosos.' },
  { id: 'summer', label: 'Verano',     icon: '☀️', days: 90, desc: 'Días largos, cosechas y polvo en los caminos.' },
  { id: 'autumn', label: 'Otoño',      icon: '🍂', days: 90, desc: 'Hojas muertas, mercados de cosecha y noches frías.' },
  { id: 'winter', label: 'Invierno',   icon: '❄️', days: 90, desc: 'Nieve, caminos peligrosos y fuegos en los pueblos.' },
];

const SEASON_CYCLE_DAYS = SEASONS.reduce((s, t) => s + t.days, 0); // 360

/**
 * Devuelve el calendario mundial a partir de un día absoluto.
 * @param {number} day
 * @returns {{day:number, year:number, seasonIndex:number, season:object, dayOfSeason:number}}
 */
export function getCalendar(day = G.time?.day || 1) {
  const d = Math.max(1, day);
  const year = Math.floor((d - 1) / SEASON_CYCLE_DAYS) + 1;
  const dayOfYear = ((d - 1) % SEASON_CYCLE_DAYS) + 1;

  let seasonIndex = 0;
  let accumulated = 0;
  for (let i = 0; i < SEASONS.length; i++) {
    if (dayOfYear <= accumulated + SEASONS[i].days) {
      seasonIndex = i;
      break;
    }
    accumulated += SEASONS[i].days;
  }

  const season = SEASONS[seasonIndex];
  const dayOfSeason = dayOfYear - accumulated;

  return { day: d, year, seasonIndex, season, dayOfSeason };
}

/**
 * Devuelve la estación actual.
 */
export function getCurrentSeason() {
  return getCalendar().season;
}

/**
 * Devuelve un resumen legible del calendario.
 */
export function getCalendarSummary() {
  const cal = getCalendar();
  return `${cal.season.icon} ${cal.season.label}, año ${cal.year} · Día ${cal.day}`;
}

/**
 * Inicializa el calendario y eventos programados si no existen.
 */
export function initWorldCalendar() {
  if (!G.worldState) G.worldState = {};
  if (!Array.isArray(G.worldState.scheduledEvents)) {
    G.worldState.scheduledEvents = [];
  }
}

/**
 * Programa un evento para un día futuro.
 * @param {object} event
 * @param {number} event.triggerDay
 * @param {string} event.title
 * @param {string} event.desc
 * @param {string} [event.type] 'story' | 'faction' | 'zone' | 'custom'
 * @param {object} [event.data]
 */
export function scheduleEvent(event) {
  initWorldCalendar();
  if (!event || !event.triggerDay || !event.title) return null;
  const entry = {
    id: event.id || `cal_${Date.now()}`,
    triggerDay: event.triggerDay,
    title: event.title,
    desc: event.desc || '',
    type: event.type || 'custom',
    data: event.data || {},
    fired: false,
  };
  G.worldState.scheduledEvents.push(entry);
  return entry;
}

/**
 * Procesa eventos programados cuyo día llegó.
 * @returns {object[]} eventos disparados
 */
export function processScheduledEvents() {
  initWorldCalendar();
  const currentDay = G.time?.day || 1;
  const fired = [];

  for (const ev of G.worldState.scheduledEvents) {
    if (ev.fired || ev.triggerDay > currentDay) continue;
    ev.fired = true;

    applyScheduledEventEffect(ev);
    recordWorldEvent({
      type: 'scheduled_event',
      title: ev.title,
      desc: ev.desc,
      storyId: G.storyId,
    });
    showToast(ev.title, ev.desc, { type: 'info', icon: '📅', duration: 6000 });
    showNotif(`📅 ${ev.title}: ${ev.desc}`, 'system');
    fired.push(ev);
  }

  // Limpiar eventos ya disparados antiguos
  G.worldState.scheduledEvents = G.worldState.scheduledEvents.filter(ev => !ev.fired || ev.triggerDay >= currentDay - 7);

  return fired;
}

function applyScheduledEventEffect(ev) {
  if (!ev.data) return;
  const d = ev.data;

  if (d.reputation) {
    for (const [fid, delta] of Object.entries(d.reputation)) {
      changeReputation(fid, delta);
    }
  }
  if (d.gold) G.gold = Math.max(0, G.gold + d.gold);
  if (d.hp) G.hp = Math.min(G.maxHp, Math.max(0, G.hp + d.hp));
  if (d.mp) G.mp = Math.min(G.maxMp, Math.max(0, G.mp + d.mp));
  if (d.xp) G.xp += d.xp;
}

/**
 * Asigna una fecha límite a una misión cuando se acepta.
 * @param {object} quest
 * @param {number} [days]
 */
export function setQuestDeadline(quest, days = 10) {
  if (!quest) return;
  quest.deadlineDay = (G.time?.day || 1) + Math.max(1, days);
}

/**
 * Comprueba deadlines de misiones activas y falla las vencidas.
 * @returns {object[]} misiones fallidas
 */
export function checkQuestDeadlines() {
  if (!G.quests?.secondary) return [];
  const currentDay = G.time?.day || 1;
  const failed = [];

  for (let i = G.quests.secondary.length - 1; i >= 0; i--) {
    const q = G.quests.secondary[i];
    if (q.completed || q.failed) continue;
    if (q.deadlineDay && q.deadlineDay <= currentDay) {
      q.failed = true;
      G.quests.failed.push(q);
      G.quests.secondary.splice(i, 1);
      failed.push(q);

      if (q.factionId) changeReputation(q.factionId, -5);
      showNotif(`⏰ Plazo agotado: ${q.title}`, 'system');
      recordWorldEvent({
        type: 'quest_failed',
        title: 'Misión fallida por tiempo',
        desc: `El plazo para "${q.title}" expiró.`,
        storyId: G.storyId,
      });
    }
  }

  return failed;
}

/**
 * Avisa de misiones cuyo plazo está a punto de expirar.
 */
export function warnQuestDeadlines() {
  if (!G.quests?.secondary) return;
  const currentDay = G.time?.day || 1;
  for (const q of G.quests.secondary) {
    if (q.completed || q.failed || !q.deadlineDay) continue;
    const daysLeft = q.deadlineDay - currentDay;
    if (daysLeft === 1 || daysLeft === 2) {
      showToast('Plazo cercano', `"${q.title}" vence en ${daysLeft} día${daysLeft === 1 ? '' : 's'}.`, {
        type: 'quest',
        icon: '⏳',
        duration: 5000,
      });
    }
  }
}

/**
 * Avanza el calendario un día: eventos programados + deadlines.
 * Llámalo cuando G.time.day aumente.
 */
export function advanceCalendarDay() {
  initWorldCalendar();
  processScheduledEvents();
  checkQuestDeadlines();
  warnQuestDeadlines();
}
