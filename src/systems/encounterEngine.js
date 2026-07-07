// ═══════════════════════════════════════════════════════════
// EncounterEngine — Fase 4A
// ═══════════════════════════════════════════════════════════
//
// Genera encuentros emergentes cuando el jugador viaja o pasa
// tiempo en una zona. Es determinista: tira probabilidades,
// elige un tipo de encuentro y aplica efectos mecánicos.
// La narración puede enriquecerse llamando a la IA desde app.js
// si se desea, pero el motor no depende de ella.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { getZone } from '../data/worldMap.js';
import { getZoneStateFor } from '../controllers/mapController.js';
import { getFactionsForZone } from '../controllers/economyController.js';
import { addOrUpdateNPC } from '../controllers/partyController.js';
import { recordWorldEvent } from '../controllers/worldMemoryController.js';
import { showNotif } from '../ui/notifications.js';
import { getZoneLootTable, getChestLootTable, rollLootTable } from '../data/lootTables.js';
import { applyLoot, formatLootSummary } from './lootEngine.js';

const ENCOUNTER_TYPES = {
  ambush: {
    id: 'ambush',
    label: 'Emboscada',
    weight: 30,
    icon: '⚔️',
    canHappen: () => true,
  },
  patrol: {
    id: 'patrol',
    label: 'Patrulla',
    weight: 15,
    icon: '🛡️',
    canHappen: (zone) => getFactionsForZone(zone.id).length > 0,
  },
  merchant: {
    id: 'merchant',
    label: 'Comerciante ambulante',
    weight: 15,
    icon: '⚖️',
    canHappen: () => true,
  },
  refugee: {
    id: 'refugee',
    label: 'Refugiado',
    weight: 10,
    icon: '🚶',
    canHappen: () => true,
  },
  resource_find: {
    id: 'resource_find',
    label: 'Hallazgo',
    weight: 15,
    icon: '💎',
    canHappen: (zone) => true,
  },
  chest: {
    id: 'chest',
    label: 'Cofre',
    weight: 8,
    icon: '📦',
    canHappen: () => true,
  },
  wandering_scholar: {
    id: 'wandering_scholar',
    label: 'Erudito errante',
    weight: 8,
    icon: '📚',
    canHappen: () => true,
  },
};

/**
 * Calcula la probabilidad base de encuentro en una zona.
 * @param {string} zoneId
 * @param {string} context 'travel' | 'rest'
 * @returns {number} 0-1
 */
export function getEncounterChance(zoneId, context = 'travel') {
  const zone = getZone(zoneId);
  if (!zone) return 0;
  const state = getZoneStateFor(zoneId);
  let chance = state.encounterChance || 0;

  // Modificadores contextuales
  if (context === 'travel') chance += 0.05;
  if (G.timeOfDay === 'noche') chance += 0.08;
  if (['tormenta', 'niebla'].includes(G.weather)) chance += 0.05;

  // Peligro base de la zona
  chance += (zone.danger || 1) * 0.01;

  // Límite razonable
  return Math.max(0, Math.min(0.75, chance));
}

/**
 * Intenta generar un encuentro para una zona.
 * @param {string} zoneId
 * @param {string} context
 * @returns {object|null}
 */
export function rollEncounter(zoneId, context = 'travel') {
  const zone = getZone(zoneId);
  if (!zone) return null;

  // Solo un encuentro por día en la misma zona para no saturar
  if (G.lastEncounterDay === G.time?.day && G.lastEncounterZone === zoneId) return null;

  const chance = getEncounterChance(zoneId, context);
  if (Math.random() > chance) return null;

  const types = Object.values(ENCOUNTER_TYPES).filter(t => t.canHappen(zone));
  const total = types.reduce((s, t) => s + t.weight, 0);
  let r = Math.random() * total;
  for (const t of types) {
    r -= t.weight;
    if (r <= 0) return buildEncounter(t.id, zone, context);
  }
  return buildEncounter(types[types.length - 1].id, zone, context);
}

function buildEncounter(typeId, zone, context) {
  const base = ENCOUNTER_TYPES[typeId];
  return {
    id: `${typeId}_${Date.now()}`,
    type: typeId,
    label: base.label,
    icon: base.icon,
    zoneId: zone.id,
    zoneName: zone.name,
    context,
  };
}

/**
 * Resuelve un encuentro y devuelve un resultado con narración y efectos.
 * No muta UI directamente salvo notificaciones mínimas.
 * @param {object} encounter
 * @returns {object}
 */
export function resolveEncounter(encounter) {
  if (!encounter) return { type: 'none' };

  G.lastEncounterDay = G.time?.day;
  G.lastEncounterZone = encounter.zoneId;

  switch (encounter.type) {
    case 'ambush':
      return resolveAmbush(encounter);
    case 'patrol':
      return resolvePatrol(encounter);
    case 'merchant':
      return resolveMerchant(encounter);
    case 'refugee':
      return resolveRefugee(encounter);
    case 'resource_find':
      return resolveResourceFind(encounter);
    case 'chest':
      return resolveChest(encounter);
    case 'wandering_scholar':
      return resolveScholar(encounter);
    default:
      return { type: 'none' };
  }
}

function resolveAmbush(encounter) {
  const zone = getZone(encounter.zoneId);
  const state = getZoneStateFor(encounter.zoneId);
  const level = G.level || 1;
  const danger = Math.min(10, (zone.danger || 1) + (state.dangerBonus || 0));

  const namesByType = {
    wild: ['Lobo hambriento', 'Oso rabioso', 'Bandido errante', 'Alimaña gigante'],
    dungeon: ['Araña de cueva', 'Esqueleto', 'Trampa viviente', 'Cazador de la oscuridad'],
    city: ['Ratero', 'Matón de callejón', 'Asesino a sueldo'],
    hub: ['Bandido', 'Espía de facción', 'Asaltante'],
    resource: ['Bestia territorial', 'Saqueador', 'Cazador furtivo'],
    instance: ['Guardián menor', 'Eco roto', 'Sombra hambrienta'],
  };
  const pool = namesByType[zone.type] || namesByType.wild;
  const name = pool[Math.floor(Math.random() * pool.length)];
  const avatar = '👹';

  const hp = Math.round((level * 15 + 30) * (1 + danger * 0.08));
  const atk = Math.round((level * 2 + 5) * (1 + danger * 0.05));

  return {
    type: 'combat',
    narration: `Mientras cruzas ${zone.name}, un ${name} te corta el paso. No hay tiempo para hablar.`,
    journalEntry: `Emboscado por ${name} en ${zone.name}.`,
    combatData: {
      name,
      avatar,
      title: 'Enemigo salvaje',
      hp,
      maxHp: hp,
      atk,
      pattern: danger >= 5 ? 'aggressive' : 'default',
    },
  };
}

function resolvePatrol(encounter) {
  const zone = getZone(encounter.zoneId);
  const factions = getFactionsForZone(zone.id);
  const faction = factions[Math.floor(Math.random() * factions.length)];
  const rep = G.reputation[faction.id] || 0;

  let narration, effects = [];
  if (rep >= 30) {
    narration = `Una patrulla de ${faction.name} te saluda con respeto. Te ofrecen provisiones.`;
    G.hp = Math.min(G.maxHp, G.hp + 10);
    effects.push({ type: 'hp', value: 10 });
  } else if (rep <= -30) {
    narration = `Los soldados de ${faction.name} te reconocen. Empuñan armas antes de hablar.`;
    changeReputation(faction.id, -3);
    effects.push({ type: 'reputation', faction: faction.id, delta: -3 });
  } else {
    narration = `Una patrulla de ${faction.name} te interroga brevemente y te deja pasar.`;
    changeReputation(faction.id, 1);
    effects.push({ type: 'reputation', faction: faction.id, delta: 1 });
  }

  return {
    type: 'encounter',
    narration,
    journalEntry: `Patrulla de ${faction.name} en ${zone.name}.`,
    effects,
  };
}

function resolveMerchant(encounter) {
  const zone = getZone(encounter.zoneId);
  const gold = Math.max(5, Math.round((G.level || 1) * 3 + Math.random() * 10));
  const narration = `Un comerciante ambulante cruza tu camino en ${zone.name}. Cambia unas monedas por información y un pequeño víver.`;
  G.gold += gold;

  return {
    type: 'encounter',
    narration,
    journalEntry: `Comerciante ambulante en ${zone.name}: +${gold} oro.`,
    effects: [{ type: 'gold', value: gold }],
  };
}

function resolveRefugee(encounter) {
  const zone = getZone(encounter.zoneId);
  const factions = getFactionsForZone(zone.id);
  const faction = factions.length ? factions[Math.floor(Math.random() * factions.length)].name : 'una facción desconocida';
  const narration = `Un refugiado llega cojeando desde ${zone.name}. Habla de ${faction}, de casas quemadas y de un camino bloqueado al norte.`;

  addOrUpdateNPC({ name: 'Refugiado de ' + zone.name, mood: 'asustado', status: 'alive', lastInteraction: 'Pidió ayuda cerca de ' + zone.name });

  return {
    type: 'encounter',
    narration,
    journalEntry: `Refugiado en ${zone.name}: tensión con ${faction}.`,
    effects: [{ type: 'npc' }],
  };
}

function resolveResourceFind(encounter) {
  const zone = getZone(encounter.zoneId);
  const state = getZoneStateFor(encounter.zoneId);
  const table = getZoneLootTable(zone.id);
  const luckBonus = (state.resourceBonus || 0) * 0.05;
  const loot = applyLoot(rollLootTable(table, 1 + Math.floor(Math.random() * 2), luckBonus));

  const narration = `Revisas la zona de ${zone.name} y encuentras algo útil.`;

  return {
    type: 'encounter',
    narration,
    journalEntry: `Hallazgo en ${zone.name}: ${loot.map(l => l.text).join(', ') || 'nada'}.`,
    effects: loot.map(l => ({ type: l.type, text: l.text })),
  };
}

function resolveScholar(encounter) {
  const zone = getZone(encounter.zoneId);
  const xp = Math.max(5, Math.round((G.level || 1) * 2));
  G.xp += xp;
  const narration = `Un erudito errante te reconoce en ${zone.name}. Intercambias unas palabras y anotas algo valioso en tu diario.`;

  return {
    type: 'encounter',
    narration,
    journalEntry: `Erudito errante en ${zone.name}: +${xp} XP.`,
    effects: [{ type: 'xp', value: xp }],
  };
}

function resolveChest(encounter) {
  const zone = getZone(encounter.zoneId);
  const states = ['locked', 'cursed', 'sealed'];
  const chestState = states[Math.floor(Math.random() * states.length)];
  const table = getChestLootTable('default');
  const loot = applyLoot(rollLootTable(table, 2, 0.05));

  const labels = {
    locked: 'cerrado',
    cursed: 'maldito',
    sealed: 'sellado',
  };

  return {
    type: 'chest',
    chestState,
    narration: `Encuentras un cofre ${labels[chestState]} en ${zone.name}. Tras abrirlo, descubres su contenido.`,
    journalEntry: `Cofre ${labels[chestState]} en ${zone.name}.`,
    loot,
    effects: loot.map(l => ({ type: l.type, text: l.text })),
  };
}

function ensureInventory2() {
  if (!G.inventory2 || typeof G.inventory2 !== 'object') {
    G.inventory2 = { weapons: [], armors: [], accessories: [], materials: [], consumables: [], questItems: [], misc: [] };
  }
  if (!Array.isArray(G.inventory2.materials)) G.inventory2.materials = [];
}

