// ═══════════════════════════════════════════════════════════
// WorldEventsController — Fase 4B
// ═══════════════════════════════════════════════════════════
//
// Generador y resolvedor de eventos mundiales/zona.
// Ahora los eventos no solo mutan estados: persisten como
// "eventos pendientes" con opciones de resolución para el jugador.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { getAllZoneIds, getZone } from '../data/worldMap.js';
import { setZoneState } from './mapController.js';
import { changeReputation, changeFactionPower, setZoneControl, recalcFactionPower, initFactionInfluence, getZoneControllingFaction } from './economyController.js';
import { recordWorldEvent } from './worldMemoryController.js';
import { showNotif, showToast } from '../ui/notifications.js';

// ═══════════════════════════════════════════════════════════
// VALIDACIÓN DE ESQUEMA SIMPLE (sin dependencias externas)
// ═══════════════════════════════════════════════════════════

class WorldEventValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WorldEventValidationError';
  }
}

function fail(message) {
  throw new WorldEventValidationError(message);
}

function assertObject(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (typeof value !== 'object' || Array.isArray(value)) {
    fail(`${name} debe ser un objeto.`);
  }
}

function assertString(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (typeof value !== 'string') fail(`${name} debe ser un string.`);
}

function assertOptionalString(value, name) {
  assertString(value, name, false);
}

function assertNumber(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (typeof value !== 'number' || Number.isNaN(value)) {
    fail(`${name} debe ser un número.`);
  }
}

function assertOptionalNumber(value, name) {
  assertNumber(value, name, false);
}

function assertArray(value, name, required = true) {
  if (value === undefined || value === null) {
    if (required) fail(`${name} es obligatorio.`);
    return;
  }
  if (!Array.isArray(value)) fail(`${name} debe ser un array.`);
}

function assertOptionalArray(value, name) {
  assertArray(value, name, false);
}

/**
 * Plantillas de eventos de zona con opciones de resolución.
 */
export const WORLD_EVENT_TEMPLATES = {
  bandit_raid: {
    id: 'bandit_raid',
    name: 'Asalto de bandidos',
    desc: 'Bandidos atacan {zoneName}. Los viajeros huyen y el humo se eleva desde las casas.',
    icon: '⚔️',
    weight: 20,
    expiresAfterDays: 3,
    choices: [
      {
        id: 'defend',
        text: 'Defender la zona',
        cost: { hp: 15 },
        effects: { zoneState: 'safe', reputation: { gremio_aventureros: 5 }, zoneControl: 'gremio_aventureros' },
        narration: 'Luchas junto a los locales hasta que los bandidos huyen. El pueblo te lo agradece.',
      },
      {
        id: 'ignore',
        text: 'Ignorar y seguir',
        effects: { zoneState: 'tense', reputation: { gremio_aventureros: -3 } },
        narration: 'Pasas de largo. Detrás, el fuego sigue ardiendo.',
      },
      {
        id: 'loot',
        text: 'Aprovechar el caos',
        effects: { gold: 40, zoneState: 'dangerous', reputation: { gremio_aventureros: -8, comerciantes_libres: -3 } },
        narration: 'Recoges lo que otros dejan atrás. Tu bolsa pesa más, pero tu nombre empieza a oler a ceniza.',
      },
    ],
  },
  monster_surge: {
    id: 'monster_surge',
    name: 'Aumento de bestias',
    desc: 'Las bestias de {zoneName} se vuelven inquietas. Los caminos ya no son seguros.',
    icon: '☠️',
    weight: 15,
    expiresAfterDays: 4,
    choices: [
      {
        id: 'hunt',
        text: 'Cazar alfa',
        cost: { mp: 15 },
        effects: { zoneState: 'safe', reputation: { gremio_aventureros: 4 } },
        narration: 'Rastreas y derrotas al alfa. El rebaño se dispersa.',
      },
      {
        id: 'evacuate',
        text: 'Ayudar a evacuar',
        effects: { zoneState: 'tense', reputation: { gremio_aventureros: 2, comerciantes_libres: 3 } },
        narration: 'No puedes detener a las bestias, pero salvas a varios viajeros.',
      },
      {
        id: 'wait',
        text: 'Esperar a que pase',
        effects: { zoneState: 'dangerous' },
        narration: 'Las bestias reclaman el territorio. Cruzar será más peligroso ahora.',
      },
    ],
  },
  corruption_spread: {
    id: 'corruption_spread',
    name: 'Propagación de corrupción',
    desc: 'La corrupción mágica avanza por {zoneName}. La vegetación se retuerce y el aire pesa.',
    icon: '🔮',
    weight: 10,
    expiresAfterDays: 5,
    choices: [
      {
        id: 'ritual',
        text: 'Realizar un ritual de contención',
        cost: { mp: 25 },
        effects: { zoneState: 'safe', reputation: { templos_aeturnis: 5, eruditos_vaelith: 3 }, zoneControl: 'templos_aeturnis' },
        narration: 'Dibujas sellos provisionales. La corrupción se retrasa.',
      },
      {
        id: 'warn',
        text: 'Advertir a los templos',
        effects: { zoneState: 'corrupted', reputation: { templos_aeturnis: 2 } },
        narration: 'Los sacerdotes llegarán tarde. La corrupción sigue creciendo.',
      },
      {
        id: 'harvest',
        text: 'Recoger muestras',
        effects: { zoneState: 'corrupted', reputation: { eruditos_vaelith: 4, templos_aeturnis: -2 } },
        narration: 'Recoges cristales corruptos. Útiles para alquimia, peligrosos para todos.',
      },
    ],
  },
  trade_boom: {
    id: 'trade_boom',
    name: 'Auge comercial',
    desc: 'Los mercaderes llenan {zoneName}. El dinero fluye y las oportunidades abundan.',
    icon: '✨',
    weight: 12,
    expiresAfterDays: 3,
    choices: [
      {
        id: 'invest',
        text: 'Invertir en mercancía',
        cost: { gold: 50 },
        effects: { gold: 90, zoneState: 'prosperous', reputation: { comerciantes_libres: 5 }, zoneControl: 'comerciantes_libres' },
        narration: 'Vendes tu lote con beneficios cuando los precios suben.',
      },
      {
        id: 'protect',
        text: 'Patrullar las rutas',
        cost: { hp: 10 },
        effects: { zoneState: 'prosperous', reputation: { gremio_aventureros: 3, comerciantes_libres: 4 }, zoneControl: 'gremio_aventureros' },
        narration: 'Los mercaderes te pagan por mantener seguros los caminos.',
      },
      {
        id: 'enjoy',
        text: 'Disfrutar del ambiente',
        effects: { hp: 10, zoneState: 'prosperous' },
        narration: 'Una buena comida, una cama limpia y noticias del mundo.',
      },
    ],
  },
  ruins_uncovered: {
    id: 'ruins_uncovered',
    name: 'Ruinas descubiertas',
    desc: 'Un derrumbe en {zoneName} revela estructuras antiguas. Algo susurra desde abajo.',
    icon: '🏚️',
    weight: 8,
    expiresAfterDays: 6,
    choices: [
      {
        id: 'explore',
        text: 'Explorar las ruinas',
        cost: { hp: 10, mp: 10 },
        effects: { zoneState: 'ruins', reputation: { eruditos_vaelith: 5 }, zoneControl: 'eruditos_vaelith' },
        narration: 'Encuentras inscripciones rotas. El pasado de Umbral respira una vez más.',
      },
      {
        id: 'seal',
        text: 'Sellar la entrada',
        cost: { mp: 15 },
        effects: { zoneState: 'safe', reputation: { templos_aeturnis: 4 }, zoneControl: 'templos_aeturnis' },
        narration: 'Cubres la entrada con piedras y runas. Lo que duerma ahí seguirá dormido.',
      },
      {
        id: 'loot_ruins',
        text: 'Saquear rápido',
        effects: { gold: 60, zoneState: 'ruins', reputation: { eruditos_vaelith: -3 } },
        narration: 'Cargas todo lo que brilla. Los eruditos no lo olvidarán.',
      },
    ],
  },
};

function getTemplate(eventId) {
  return WORLD_EVENT_TEMPLATES[eventId];
}

function pickWeighted(templates) {
  const total = templates.reduce((s, t) => s + (t.weight || 1), 0);
  let r = Math.random() * total;
  for (const t of templates) {
    r -= (t.weight || 1);
    if (r <= 0) return t;
  }
  return templates[templates.length - 1];
}

function pickRandomZone() {
  const zones = getAllZoneIds();
  return zones[Math.floor(Math.random() * zones.length)];
}

function formatDesc(template, zone) {
  return template.desc.replace(/\{zoneName\}/g, zone?.name || 'la zona');
}

/**
 * Genera una instancia de evento a partir de una plantilla.
 * Valida la estructura mínima de la plantilla.
 */
function instantiateEvent(template, zoneId) {
  assertObject(template, 'template');
  assertString(template.id, 'template.id');
  assertString(template.name, 'template.name');
  assertString(template.desc, 'template.desc');
  assertArray(template.choices, 'template.choices');
  assertOptionalString(zoneId, 'zoneId');

  const zone = getZone(zoneId);
  const expires = template.expiresAfterDays || 3;
  return {
    instanceId: `${template.id}_${Date.now()}`,
    templateId: template.id,
    name: template.name,
    desc: formatDesc(template, zone),
    icon: template.icon || '🌍',
    zoneId: zoneId || null,
    zoneName: zone?.name || null,
    choices: template.choices,
    expiresDay: (G.time?.day || 1) + expires,
    createdDay: G.time?.day || 1,
    resolved: false,
    source: 'tick',
  };
}

/**
 * Intenta generar un evento mundial aleatorio.
 * @param {number} chance - Probabilidad base (0-1).
 * @returns {object|null}
 */
export function tickWorldEvent(chance = 0.15) {
  if (Math.random() > chance) return null;

  const templates = Object.values(WORLD_EVENT_TEMPLATES);
  const template = pickWeighted(templates);
  const zoneId = pickRandomZone();
  const event = instantiateEvent(template, zoneId);

  pushPendingEvent(event);

  recordWorldEvent({
    type: 'scale_event',
    title: event.name,
    desc: event.desc,
    zoneId,
    storyId: G.storyId,
  });

  showToast(event.name, `Está sucediendo en ${event.zoneName || 'el mundo'}.`, {
    type: 'world',
    icon: event.icon,
    duration: 6000,
  });

  showNotif(`${event.icon} ${event.name} en ${event.zoneName || 'el mundo'}`, 'system');
  return event;
}

/**
 * Genera un evento a partir de datos de la IA (campo worldEvent).
 * @param {object} eventData
 * @returns {object}
 */
export function generateWorldEvent(eventData) {
  assertObject(eventData, 'eventData');
  assertString(eventData.id, 'eventData.id');
  assertOptionalString(eventData.name, 'eventData.name');
  assertOptionalString(eventData.desc, 'eventData.desc');
  assertOptionalString(eventData.zoneId, 'eventData.zoneId');
  assertOptionalString(eventData.icon, 'eventData.icon');
  assertOptionalNumber(eventData.expiresAfterDays, 'eventData.expiresAfterDays');

  const template = getTemplate(eventData.id);
  let event;
  if (template) {
    event = instantiateEvent(template, eventData.zoneId || pickRandomZone());
    if (eventData.name) event.name = eventData.name;
    if (eventData.desc) event.desc = formatDesc({ desc: eventData.desc }, getZone(event.zoneId));
  } else {
    // Evento genérico para IDs desconocidos
    const zoneId = eventData.zoneId || pickRandomZone();
    const zone = getZone(zoneId);
    event = {
      instanceId: `generic_${eventData.id}_${Date.now()}`,
      templateId: eventData.id,
      name: eventData.name || 'Evento en el mundo',
      desc: eventData.desc || 'Algo está cambiando en el mundo.',
      icon: eventData.icon || '🌍',
      zoneId,
      zoneName: zone?.name || null,
      expiresDay: (G.time?.day || 1) + (eventData.expiresAfterDays || 3),
      createdDay: G.time?.day || 1,
      resolved: false,
      source: 'ai',
      choices: [
        {
          id: 'investigate',
          text: 'Investigar',
          effects: { reputation: { gremio_aventureros: 2 } },
          narration: 'Recopilas información y ayudas como puedes.',
        },
        {
          id: 'ignore',
          text: 'Ignorar',
          effects: {},
          narration: 'Decides no involucrarte... por ahora.',
        },
      ],
    };
  }

  pushPendingEvent(event);
  showToast(event.name, event.desc, {
    type: 'world',
    icon: event.icon,
    duration: 6000,
  });
  showNotif(`${event.icon} Evento: ${event.name}`, 'system');
  return event;
}

function pushPendingEvent(event) {
  assertObject(event, 'event');
  assertString(event.instanceId, 'event.instanceId');
  assertString(event.templateId, 'event.templateId');
  assertString(event.name, 'event.name');
  assertString(event.desc, 'event.desc');
  assertArray(event.choices, 'event.choices');
  assertNumber(event.expiresDay, 'event.expiresDay');

  if (!G.worldState) G.worldState = {};
  if (!Array.isArray(G.worldState.pendingEvents)) G.worldState.pendingEvents = [];
  G.worldState.pendingEvents.push(event);
  if (G.worldState.pendingEvents.length > 20) {
    G.worldState.pendingEvents.shift();
  }
}

/**
 * Devuelve los eventos pendientes no resueltos.
 * @returns {object[]}
 */
export function getActiveEvents() {
  if (!G.worldState?.pendingEvents) return [];
  return G.worldState.pendingEvents.filter(e => !e.resolved);
}

/**
 * Resuelve un evento aplicando la elección del jugador.
 * @param {string} instanceId
 * @param {string} choiceId
 * @returns {{ok:boolean, reason?:string, event?:object}}
 */
export function resolveEvent(instanceId, choiceId) {
  if (!G.worldState?.pendingEvents) return { ok: false, reason: 'No hay eventos.' };
  const event = G.worldState.pendingEvents.find(e => e.instanceId === instanceId);
  if (!event) return { ok: false, reason: 'Evento no encontrado.' };
  if (event.resolved) return { ok: false, reason: 'El evento ya fue resuelto.' };

  const choice = event.choices?.find(c => c.id === choiceId);
  if (!choice) return { ok: false, reason: 'Opción no válida.' };

  // Aplicar costes
  if (choice.cost) {
    if (choice.cost.hp && G.hp < choice.cost.hp) return { ok: false, reason: 'No tienes suficiente HP.' };
    if (choice.cost.mp && G.mp < choice.cost.mp) return { ok: false, reason: 'No tienes suficiente MP.' };
    if (choice.cost.gold && G.gold < choice.cost.gold) return { ok: false, reason: 'No tienes suficiente oro.' };
    if (choice.cost.hp) G.hp = Math.max(0, G.hp - choice.cost.hp);
    if (choice.cost.mp) G.mp = Math.max(0, G.mp - choice.cost.mp);
    if (choice.cost.gold) G.gold = Math.max(0, G.gold - choice.cost.gold);
  }

  applyEffects(choice.effects, event);

  event.resolved = true;
  event.resolvedDay = G.time?.day || 1;
  event.resolvedChoice = choiceId;

  recordWorldEvent({
    type: 'event_resolved',
    title: `${event.name} resuelto`,
    desc: choice.narration || `Resuelto con: ${choice.text}`,
    zoneId: event.zoneId,
    storyId: G.storyId,
  });

  showNotif(`${event.icon} ${event.name} resuelto`, 'info');
  return { ok: true, event };
}

function applyEffects(effects, event) {
  if (!effects) return;

  if (effects.gold) G.gold = Math.max(0, G.gold + effects.gold);
  if (effects.hp) G.hp = Math.min(G.maxHp, G.hp + effects.hp);
  if (effects.mp) G.mp = Math.min(G.maxMp, G.mp + effects.mp);

  if (effects.reputation) {
    for (const [factionId, delta] of Object.entries(effects.reputation)) {
      changeReputation(factionId, delta);
    }
  }

  if (effects.factionPower) {
    for (const [factionId, delta] of Object.entries(effects.factionPower)) {
      changeFactionPower(factionId, delta);
    }
  }

  if (effects.zoneState && event.zoneId) {
    setZoneState(event.zoneId, effects.zoneState);
  }

  if (effects.zoneControl && event.zoneId) {
    setZoneControl(event.zoneId, effects.zoneControl);
  }

  // Asegurar que el poder territorial se recalcule tras cambios de control
  recalcFactionPower();
}

/**
 * Expira eventos cuyo plazo se agotó.
 */
export function expireEvents() {
  if (!G.worldState?.pendingEvents) return;
  const currentDay = G.time?.day || 1;
  for (const event of G.worldState.pendingEvents) {
    if (!event.resolved && event.expiresDay <= currentDay) {
      event.resolved = true;
      event.expired = true;
      recordWorldEvent({
        type: 'event_expired',
        title: `${event.name} expiró`,
        desc: 'El momento de actuar pasó. Las consecuencias seguirán su curso.',
        zoneId: event.zoneId,
        storyId: G.storyId,
      });
    }
  }
}

/**
 * Aplica cambios de poder de facciones basados en territorio.
 * Pequeño evento aleatorio de influencia que puede cambiar el control
 * de una zona disputada entre facciones de la misma región.
 */
export function tickFactionPower() {
  initFactionInfluence();

  // 20% de probabilidad de que una facción gane/pierda influencia en una zona
  if (Math.random() > 0.20) {
    recalcFactionPower();
    return;
  }

  const zones = getAllZoneIds();
  const zoneId = zones[Math.floor(Math.random() * zones.length)];
  const zone = getZone(zoneId);
  if (!zone) {
    recalcFactionPower();
    return;
  }

  const factions = getFactionsByRegion(zone.region);
  if (factions.length < 2) {
    recalcFactionPower();
    return;
  }

  const current = getZoneControllingFaction(zoneId);
  const candidates = factions.filter(f => f.id !== current);
  if (candidates.length === 0) {
    recalcFactionPower();
    return;
  }

  const challenger = candidates[Math.floor(Math.random() * candidates.length)];
  setZoneControl(zoneId, challenger.id);
  recalcFactionPower();
}

/**
 * Avanza el mundo un "tick": eventos + facciones + expiración.
 * @param {number} eventChance
 */
export function advanceWorld(eventChance = 0.15) {
  expireEvents();
  tickWorldEvent(eventChance);
  tickFactionPower();
}
