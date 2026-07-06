// ═══════════════════════════════════════════════════════════
// ActivitiesController
// ═══════════════════════════════════════════════════════════
//
// Controlador de actividades del modo libre.
// Responsabilidades:
// - Validar si una actividad es posible en una zona y momento dados.
// - Gestionar límites diarios por zona.
// - Resolver los resultados de cada actividad con sistemas reales.
// - Devolver resultados estructurados para que app.js aplique cambios.
//
// No ejecuta cambios directamente de UI/estado visual; solo muta G
// donde es necesario (contadores, límites) y devuelve acciones.
// ═══════════════════════════════════════════════════════════

import { G, getDay } from '../state.js';
import { advanceMinutes } from '../systems/time.js';
import { getZone, RESOURCES, getZoneStateFor } from '../data/worldMap.js';
import { reportExplore, reportInvestigate } from './questController.js';
import { getPriceMultiplier, changeReputation } from './economyController.js';
import { getFactionsForZone } from '../data/factions.js';
import {
  ACTIVITY_TYPES,
  HUNT_BEASTS,
  GATHER_TABLES,
  RUIN_EVENTS,
  GUARD_EVENTS,
  getActivity,
} from '../data/activities.js';

/**
 * Inicializa el estado de actividades si no existe.
 */
export function initActivityState() {
  if (!G.activityState || typeof G.activityState !== 'object') {
    G.activityState = {};
  }
  if (!G.activityState.daily || typeof G.activityState.daily !== 'object') {
    G.activityState.daily = {};
  }
  if (G.activityState.day !== getDay()) {
    G.activityState.daily = {};
    G.activityState.day = getDay();
  }
}

function dailyKey(activityId, zoneId) {
  return `${activityId}@${zoneId}`;
}

function getDailyCount(activityId, zoneId) {
  initActivityState();
  return G.activityState.daily[dailyKey(activityId, zoneId)] || 0;
}

function incrementDaily(activityId, zoneId) {
  initActivityState();
  const key = dailyKey(activityId, zoneId);
  G.activityState.daily[key] = (G.activityState.daily[key] || 0) + 1;
}

function roll(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickWeighted(items) {
  const total = items.reduce((s, i) => s + (i.weight || 1), 0);
  let r = Math.random() * total;
  for (const item of items) {
    r -= (item.weight || 1);
    if (r <= 0) return item;
  }
  return items[items.length - 1];
}

function addToInventory(item) {
  if (!G.inventory2 || typeof G.inventory2 !== 'object') {
    G.inventory2 = { weapons: [], armors: [], accessories: [], materials: [], consumables: [], questItems: [], misc: [] };
  }
  const mats = G.inventory2.materials;
  const existing = mats.find(m => m.id === item.id);
  if (existing) {
    existing.qty = (existing.qty || 1) + (item.qty || 1);
  } else {
    mats.push({ ...item, type: 'material' });
  }
}

function advanceActivityTime(minutes) {
  if (!minutes || minutes <= 0) return;
  advanceMinutes(minutes);
}

/**
 * Comprueba si una actividad se puede realizar.
 * @param {string} activityId
 * @param {string} [zoneId]
 * @returns {{ok:boolean, reason?:string}}
 */
export function canDoActivity(activityId, zoneId) {
  const activity = getActivity(activityId);
  if (!activity) return { ok: false, reason: 'Actividad desconocida.' };

  const zid = zoneId || G.currentZone;
  const zone = getZone(zid);
  if (!zone) return { ok: false, reason: 'Zona desconocida.' };

  if (!activity.allowedZoneTypes.includes('any') && !activity.allowedZoneTypes.includes(zone.type)) {
    return { ok: false, reason: `No puedes ${activity.name.toLowerCase()} aquí.` };
  }

  if (activity.dailyLimitPerZone) {
    const count = getDailyCount(activityId, zid);
    if (count >= activity.dailyLimitPerZone) {
      return { ok: false, reason: 'Has agotado los intentos de hoy en esta zona.' };
    }
  }

  return { ok: true };
}

/**
 * Ejecuta una actividad y devuelve el resultado.
 * @param {string} activityId
 * @param {string} [zoneId]
 * @returns {object}
 */
export function doActivity(activityId, zoneId) {
  const check = canDoActivity(activityId, zoneId);
  if (!check.ok) return { type: 'error', reason: check.reason };

  const activity = getActivity(activityId);
  const zid = zoneId || G.currentZone;
  const zone = getZone(zid);

  incrementDaily(activityId, zid);
  advanceActivityTime(activity.timeCost);

  switch (activityId) {
    case 'hunt': return doHunt(zone);
    case 'gather': return doGather(zone);
    case 'explore_ruins': return doExploreRuins(zone);
    case 'guard': return doGuard(zone);
    case 'train': return doTrain();
    case 'talk': return doTalk(zone);
    case 'trade': return doTrade(zone);
    case 'investigate': return doInvestigate(zone);
    case 'rest': return { type: 'rest', message: 'Descanso básico.' };
    case 'meditate': return doMeditate();
    default: return { type: 'error', reason: 'Actividad no implementada.' };
  }
}

function doHunt(zone) {
  const state = getZoneStateFor(zone.id);
  const danger = Math.max(1, Math.min(10, (zone.danger || 1) + state.dangerBonus));
  let tier = 'low';
  if (danger >= 7) tier = 'high';
  else if (danger >= 4) tier = 'mid';

  const beasts = HUNT_BEASTS[tier];
  const beast = beasts[Math.floor(Math.random() * beasts.length)];

  const scale = 0.8 + (danger / 10) * 0.6 * state.lootMult;
  const enemyData = {
    enemyName: beast.name,
    enemyTitle: beast.title,
    enemyAvatar: beast.avatar,
    hp: Math.floor(beast.hp * scale),
    atk: Math.floor(beast.atk * scale),
    pattern: beast.pattern,
    drops: beast.drops,
  };

  return {
    type: 'combat',
    enemyData,
    message: `Rastreaste ${beast.name} en ${zone.name}. Prepara tu arma.`,
  };
}

function doGather(zone) {
  const state = getZoneStateFor(zone.id);
  const resources = zone.resources || [];
  if (resources.length === 0) {
    return { type: 'nothing', message: 'No encontraste nada útil en esta zona.' };
  }

  const resourceId = resources[Math.floor(Math.random() * resources.length)];
  const table = GATHER_TABLES[resourceId] || GATHER_TABLES.default;
  const entry = table[Math.floor(Math.random() * table.length)];
  let qty = roll(entry.qty[0], entry.qty[1]) + state.resourceBonus;
  qty = Math.max(1, qty);

  const item = {
    id: entry.id,
    name: entry.name,
    icon: entry.icon,
    qty,
  };
  addToInventory(item);

  return {
    type: 'items',
    items: [item],
    message: `Recolectaste ${qty}× ${entry.icon} ${entry.name}${state.resourceBonus > 0 ? ' (abundancia por estado de zona)' : ''}.`,
  };
}

function doExploreRuins(zone) {
  const state = getZoneStateFor(zone.id);
  reportExplore('ruins');
  const event = pickWeighted(RUIN_EVENTS);

  if (event.type === 'loot') {
    const gold = Math.round((roll(event.gold[0], event.gold[1]) + (zone.danger || 1) * 3) * state.lootMult);
    G.gold += gold;
    return { type: 'gold', amount: gold, message: `${event.desc} Ganaste ${gold}g.` };
  }

  if (event.type === 'clue') {
    return {
      type: 'clue',
      clueText: `Pista en ${zone.name}`,
      message: `${event.desc} Añades una pista a tu diario.`,
    };
  }

  if (event.type === 'trap') {
    const dmg = Math.floor(G.maxHp * event.damagePct);
    G.hp = Math.max(1, G.hp - dmg);
    return { type: 'damage', amount: dmg, message: `${event.desc} Recibiste ${dmg} de daño.` };
  }

  if (event.type === 'combat') {
    return doHunt({ ...zone, danger: Math.min(10, (zone.danger || 1) + event.dangerBonus + state.dangerBonus) });
  }

  return { type: 'nothing', message: 'Las ruinas guardan silencio.' };
}

function doGuard(zone) {
  const state = getZoneStateFor(zone.id);
  const event = pickWeighted(GUARD_EVENTS);

  if (event.type === 'quiet') {
    const gold = Math.round(roll(event.gold[0], event.gold[1]) * state.lootMult);
    G.gold += gold;
    return { type: 'gold', amount: gold, message: `${event.desc} Cobraste ${gold}g por tu turno.` };
  }

  if (event.type === 'help') {
    const gold = Math.round(roll(event.gold[0], event.gold[1]) * state.lootMult);
    G.gold += gold;
    const factions = getFactionsForZone(zone.id);
    if (factions.length > 0) {
      changeReputation(factions[0].id, event.reputation);
    }
    return { type: 'reputation', amount: gold, reputation: event.reputation, message: `${event.desc} +${gold}g, reputación +${event.reputation}.` };
  }

  if (event.type === 'thief') {
    const gold = Math.round(roll(event.gold[0], event.gold[1]) * state.lootMult);
    G.gold += gold;
    return { type: 'gold', amount: gold, message: `${event.desc} Recompensa: ${gold}g.` };
  }

  if (event.type === 'brawl') {
    return doHunt({ ...zone, danger: Math.min(10, (zone.danger || 1) + 1 + state.dangerBonus) });
  }

  return { type: 'nothing', message: 'La guardia termina sin novedad.' };
}

function doTrain() {
  const stats = ['str', 'mag', 'agi', 'vit'];
  const labels = { str: 'Fuerza', mag: 'Magia', agi: 'Agilidad', vit: 'Vitalidad' };
  const classBias = { guerrero: 'str', mago: 'mag', cazador: 'agi', sanador: 'vit' };
  const mainStat = classBias[G.playerClass];
  const picked = Math.random() < 0.45 ? mainStat : stats[Math.floor(Math.random() * stats.length)];
  const gain = roll(1, 3);
  G[picked] += gain;

  return {
    type: 'stats',
    stats: { [picked]: gain },
    message: `Entrenamiento intenso: ${labels[picked]} +${gain}.`,
  };
}

function doTalk(zone) {
  const outcomes = [
    { type: 'rumor', weight: 40 },
    { type: 'affinity', weight: 35 },
    { type: 'quest', weight: 15 },
    { type: 'nothing', weight: 10 },
  ];
  const outcome = pickWeighted(outcomes);

  if (outcome.type === 'rumor') {
    return { type: 'rumor', message: `Escuchas un rumor en ${zone.name}.` };
  }
  if (outcome.type === 'affinity') {
    const gain = roll(2, 5);
    const factions = getFactionsForZone(zone.id);
    if (factions.length > 0 && Math.random() < 0.5) {
      changeReputation(factions[0].id, 1);
    }
    return { type: 'affinity', amount: gain, message: `Conversación amena. Afinidad con alguien local +${gain}.` };
  }
  if (outcome.type === 'quest') {
    return { type: 'quest_hint', message: `Un NPC menciona un problema que podría ser una misión.` };
  }
  return { type: 'nothing', message: 'La conversación no lleva a nada nuevo.' };
}

function doTrade(zone) {
  const state = getZoneStateFor(zone.id);
  const economyMult = getPriceMultiplier(zone.id);
  // Variación local pequeña
  const localVar = 0.9 + Math.random() * 0.2;
  const mult = economyMult * localVar;

  return {
    type: 'trade',
    priceMultiplier: mult,
    message: `Mercado en ${zone.name}: precios al ${Math.round(mult * 100)}% (${state.label}).`,
  };
}

function doInvestigate(zone) {
  reportInvestigate();
  const progress = roll(10, 25);
  const clue = {
    id: `clue_${zone.id}_${Date.now()}`,
    zoneId: zone.id,
    progress,
    text: `Pista recopilada en ${zone.name}.`,
  };

  if (!G.investigationClues) G.investigationClues = [];
  G.investigationClues.push(clue);

  return {
    type: 'clue',
    clueText: clue.text,
    progress,
    message: `${clue.text} Progreso +${progress}.`,
  };
}

function doMeditate() {
  const xpGain = roll(25, 50) + (G.level || 1) * 5;
  const mpBoost = roll(2, 5);
  G.maxMp += mpBoost;
  G.mp = Math.min(G.maxMp, G.mp + mpBoost * 3);

  // Añadir XP sin asumir que existe gainXP aquí
  G.xp = (G.xp || 0) + xpGain;

  return {
    type: 'meditate',
    xp: xpGain,
    maxMp: mpBoost,
    message: `Meditación profunda: +${xpGain} XP y MP máximo +${mpBoost}.`,
  };
}

/**
 * Devuelve el resumen de actividades realizadas hoy.
 * @returns {object}
 */
export function getActivitySummary() {
  initActivityState();
  return {
    day: getDay(),
    activities: { ...G.activityState.daily },
  };
}
