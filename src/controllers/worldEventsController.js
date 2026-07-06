// ═══════════════════════════════════════════════════════════
// WorldEventsController
// ═══════════════════════════════════════════════════════════
//
// Generador de eventos mundiales simples que afectan estados de zona
// y poder de facciones. Hace que el mundo avance sin el jugador.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { getAllZoneIds, getZone, getZoneState, getDefaultZoneState } from '../data/worldMap.js';
import { setZoneState } from './mapController.js';
import { changeFactionPower, changeReputation } from './economyController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { showNotif } from '../ui/notifications.js';

const WORLD_EVENTS = [
  {
    id: 'bandit_raid',
    name: 'Asalto de bandidos',
    desc: 'Bandidos atacan una zona, volviéndola tensa.',
    weight: 20,
    effect: (zoneId) => {
      setZoneState(zoneId, 'tense');
      return `La zona ahora está tensa.`;
    },
  },
  {
    id: 'monster_surge',
    name: 'Aumento de bestias',
    desc: 'Las bestias se vuelven más agresivas en una zona.',
    weight: 15,
    effect: (zoneId) => {
      setZoneState(zoneId, 'dangerous');
      return `La zona ahora es peligrosa.`;
    },
  },
  {
    id: 'corruption_spread',
    name: 'Propagación de corrupción',
    desc: 'La corrupción mágica se extiende.',
    weight: 10,
    effect: (zoneId) => {
      setZoneState(zoneId, 'corrupted');
      return `La zona ahora está corrupta.`;
    },
  },
  {
    id: 'trade_boom',
    name: 'Auge comercial',
    desc: 'El comercio florece en una zona.',
    weight: 12,
    effect: (zoneId) => {
      setZoneState(zoneId, 'prosperous');
      return `La zona ahora es próspera.`;
    },
  },
  {
    id: 'ruins_uncovered',
    name: 'Ruinas descubiertas',
    desc: 'Una catástrofe revela ruinas antiguas.',
    weight: 8,
    effect: (zoneId) => {
      setZoneState(zoneId, 'ruins');
      return `La zona ahora es ruina.`;
    },
  },
];

function pickWeighted(events) {
  const total = events.reduce((s, e) => s + (e.weight || 1), 0);
  let r = Math.random() * total;
  for (const ev of events) {
    r -= (ev.weight || 1);
    if (r <= 0) return ev;
  }
  return events[events.length - 1];
}

function pickRandomZone() {
  const zones = getAllZoneIds();
  return zones[Math.floor(Math.random() * zones.length)];
}

/**
 * Intenta generar un evento mundial.
 * @param {number} chance - Probabilidad base (0-1).
 * @returns {object|null}
 */
export function tickWorldEvent(chance = 0.15) {
  if (Math.random() > chance) return null;

  const ev = pickWeighted(WORLD_EVENTS);
  const zoneId = pickRandomZone();
  const zone = getZone(zoneId);
  if (!zone) return null;

  const result = ev.effect(zoneId);

  const eventRecord = {
    id: `${ev.id}_${Date.now()}`,
    eventId: ev.id,
    name: ev.name,
    desc: ev.desc,
    zoneId,
    zoneName: zone.name,
    result,
    day: G.time?.day ?? 1,
  };

  if (!G.worldState.pendingEvents) G.worldState.pendingEvents = [];
  G.worldState.pendingEvents.push(eventRecord);
  if (G.worldState.pendingEvents.length > 20) {
    G.worldState.pendingEvents.shift();
  }

  recordWorldEvent({
    type: 'scale_event',
    title: ev.name,
    desc: `${ev.desc} ${result}`,
    zoneId,
  });

  showNotif(`🌍 ${ev.name} en ${zone.name}: ${result}`, 'system');
  return eventRecord;
}

/**
 * Aplica cambios de poder de facciones aleatorios.
 */
export function tickFactionPower() {
  const factions = Object.keys(G.factionPower || {});
  if (factions.length === 0) return;

  const factionId = factions[Math.floor(Math.random() * factions.length)];
  const change = Math.random() < 0.5 ? -5 : 5;
  changeFactionPower(factionId, change);
}

/**
 * Avanza el mundo un "tick": eventos + facciones.
 * @param {number} eventChance
 */
export function advanceWorld(eventChance = 0.15) {
  tickWorldEvent(eventChance);
  tickFactionPower();
}
