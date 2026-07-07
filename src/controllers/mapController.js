// ═══════════════════════════════════════════════════════════
// MapController
// ═══════════════════════════════════════════════════════════
//
// Controlador de estado y lógica del mapa mundial de Umbral.
// Responsabilidades:
// - Descubrir zonas y regiones.
// - Viajar entre zonas con coste temporal.
// - Validar conexiones y desbloqueos.
// - Consultar zonas por región/historia.
// - Mantener worldState.zoneStatus.
//
// NO contiene rendering; eso sigue en systems/world.js y ui/mapRenderer.js.
// ═══════════════════════════════════════════════════════════

import { G, getDay, setDay } from '../state.js';
import { advanceMinutes, formatDuration } from '../systems/time.js';
import {
  ZONES,
  REGIONS,
  getZone,
  getRegion,
  getZonesByRegion,
  getZonesByStory,
  getStartZoneForStory,
  getAllZoneIds,
  getAllRegionIds,
  getZoneState,
  getDefaultZoneState,
} from '../data/worldMap.js';
import { STORIES_DATA } from '../data/stories.js';
import { showNotif } from '../ui/notifications.js';
import { getProperty, getUpgrade } from '../data/properties.js';

/** Estados posibles de descubrimiento de una zona. */
export const ZONE_STATUS = {
  UNKNOWN: 'unknown',   // No aparece en el mapa.
  KNOWN: 'known',       // Nombre visible, pero no visitada.
  VISITED: 'visited',   // Visitada al menos una vez.
};

/**
 * Devuelve la distancia euclídea entre dos zonas en coordenadas 0-100.
 * @param {string} aId
 * @param {string} bId
 * @returns {number}
 */
export function getDistance(aId, bId) {
  const a = getZone(aId);
  const b = getZone(bId);
  if (!a || !b) return Infinity;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Coste base de viaje en minutos.
 * Depende de la distancia, peligro y tipo de zona destino.
 * @param {string} fromId
 * @param {string} toId
 * @returns {number}
 */
export function getTravelTimeCost(fromId, toId) {
  const from = getZone(fromId);
  const to = getZone(toId);
  if (!from || !to) return 60;

  const distance = getDistance(fromId, toId);
  let cost = Math.max(15, Math.round(distance * 3)); // 15-60 min aprox.

  // Penalización por peligro base
  cost += (to.danger || 1) * 3;

  // Tipos difíciles
  if (to.type === 'dungeon') cost += 15;
  if (to.type === 'wild') cost += 5;
  if (to.type === 'instance') cost += 20;

  // Multiplicador por estado de zona destino
  const state = getZoneStateFor(toId);
  cost = Math.round(cost * state.travelMult);

  return Math.min(cost, 300); // cap 5h
}

/**
 * Comprueba si dos zonas están conectadas directamente.
 * @param {string} aId
 * @param {string} bId
 * @returns {boolean}
 */
export function areConnected(aId, bId) {
  const a = getZone(aId);
  if (!a) return false;
  return (a.connections || []).includes(bId);
}

/**
 * Inicializa el estado de zonas si no existe o si faltan entradas.
 */
export function initZoneStatus() {
  if (!G.worldState) G.worldState = {};
  if (!G.worldState.zoneStatus) G.worldState.zoneStatus = {};

  const status = G.worldState.zoneStatus;
  for (const id of getAllZoneIds()) {
    if (!status[id]) {
      status[id] = {
        id,
        status: ZONE_STATUS.UNKNOWN,
        state: getDefaultZoneState(),
        visits: 0,
        lastVisited: null,
        discoveredAt: null,
      };
    } else if (!status[id].state) {
      status[id].state = getDefaultZoneState();
    }
  }
}

/**
 * Devuelve el estado de una zona.
 * @param {string} zoneId
 * @returns {object}
 */
export function getZoneStatusEntry(zoneId) {
  initZoneStatus();
  return G.worldState.zoneStatus[zoneId] || { state: getDefaultZoneState() };
}

/**
 * Devuelve el estado activo de una zona.
 * @param {string} zoneId
 * @returns {object}
 */
export function getZoneStateFor(zoneId) {
  const entry = getZoneStatusEntry(zoneId);
  return getZoneState(entry.state) || getZoneState(getDefaultZoneState());
}

/**
 * Cambia el estado de una zona.
 * @param {string} zoneId
 * @param {string} stateId
 * @returns {{ok:boolean, reason?:string}}
 */
export function setZoneState(zoneId, stateId) {
  const z = getZone(zoneId);
  if (!z) return { ok: false, reason: 'Zona desconocida.' };
  const state = getZoneState(stateId);
  if (!state) return { ok: false, reason: 'Estado desconocido.' };

  initZoneStatus();
  G.worldState.zoneStatus[zoneId].state = stateId;
  return { ok: true };
}

/**
 * Marca una zona como conocida. No cambia la ubicación actual.
 * @param {string} zoneId
 */
export function learnZone(zoneId) {
  initZoneStatus();
  const z = getZone(zoneId);
  if (!z) return;

  const entry = G.worldState.zoneStatus[zoneId];
  if (entry.status === ZONE_STATUS.UNKNOWN) {
    entry.status = ZONE_STATUS.KNOWN;
    entry.discoveredAt = getDay();
    showNotif(`🗺️ ${z.icon || '📍'} ${z.name} añadida al mapa.`, 'item');
  }
}

/**
 * Marca una zona como visitada y actualiza la ubicación actual.
 * @param {string} zoneId
 */
export function visitZone(zoneId) {
  initZoneStatus();
  const z = getZone(zoneId);
  if (!z) return;

  learnZone(zoneId);

  const entry = G.worldState.zoneStatus[zoneId];
  entry.status = ZONE_STATUS.VISITED;
  entry.visits += 1;
  entry.lastVisited = getDay();

  G.currentZone = zoneId;
}

/**
 * Viaja a una zona conectada, gastando tiempo.
 * @param {string} targetId
 * @returns {{ok:boolean, reason?:string, timeCost:number}}
 */
export function travelTo(targetId) {
  initZoneStatus();

  const target = getZone(targetId);
  if (!target) return { ok: false, reason: 'Zona desconocida.', timeCost: 0 };

  const fromId = G.currentZone;
  if (!fromId) {
    // Sin ubicación previa, teletransporte seguro.
    visitZone(targetId);
    return { ok: true, timeCost: 0 };
  }

  if (fromId === targetId) {
    return { ok: false, reason: 'Ya estás aquí.', timeCost: 0 };
  }

  const connected = areConnected(fromId, targetId);
  const targetKnown = G.worldState.zoneStatus[targetId]?.status !== ZONE_STATUS.UNKNOWN;

  // Se puede viajar a zonas conocidas conectadas directamente.
  // También se puede viajar a zonas desconocidas si están conectadas (exploración).
  if (!connected) {
    return {
      ok: false,
      reason: 'No hay camino directo. Debes viajar a una zona intermedia.',
      timeCost: 0,
    };
  }

  const timeCost = getTravelTimeCost(fromId, targetId);
  advanceMinutes(timeCost);
  visitZone(targetId);

  showNotif(`🚶 Viajaste a ${target.icon || '📍'} ${target.name} (${formatDuration(timeCost)}).`, 'info');
  return { ok: true, timeCost };
}

/**
 * Establece la zona inicial para la historia activa.
 * @returns {string|null}
 */
export function setStartZoneForCurrentStory() {
  initZoneStatus();
  const story = STORIES_DATA[G.storyId];
  let startId = null;

  if (story && story.startZone) {
    // Si la historia declara startZone, intentamos mapearlo al mapa mundial.
    startId = normalizeStoryZoneId(story.startZone);
  }
  if (!startId || !getZone(startId)) {
    startId = getStartZoneForStory(G.storyId);
  }
  if (!startId) {
    startId = getAllZoneIds()[0];
  }

  visitZone(startId);
  return startId;
}

/**
 * Normaliza ids de zonas legacy a ids del mapa mundial.
 * @param {string} id
 * @returns {string}
 */
function normalizeStoryZoneId(id) {
  const z = getZone(id);
  if (z) return id;
  // Mapeos legacy
  const legacyMap = {
    altar_inicio: 'altar_septimo',
    ciudad_vaelith: 'ciudad_vaelith',
    gremio: 'gremio_miredan',
    miredan: 'miredan',
    llano_caido: 'llanura_caida',
    ciudad_mortales: 'ciudad_mortales',
  };
  return legacyMap[id] || id;
}

/**
 * Obtiene zonas actualmente relevantes para la historia activa.
 * Incluye todas las zonas del mundo para viaje libre, pero prioriza las de la historia.
 * @returns {object[]}
 */
export function getRelevantZones() {
  const storyZones = getZonesByStory(G.storyId);
  if (storyZones.length > 0) return storyZones;
  return Object.values(ZONES);
}

/**
 * Obtiene ids de zonas descubiertas.
 * @returns {string[]}
 */
export function getDiscoveredZoneIds() {
  initZoneStatus();
  return Object.values(G.worldState.zoneStatus)
    .filter(e => e.status !== ZONE_STATUS.UNKNOWN)
    .map(e => e.id);
}

/**
 * Obtiene ids de zonas visitadas.
 * @returns {string[]}
 */
export function getVisitedZoneIds() {
  initZoneStatus();
  return Object.values(G.worldState.zoneStatus)
    .filter(e => e.status === ZONE_STATUS.VISITED)
    .map(e => e.id);
}

/**
 * Determina si una zona es accesible desde la actual.
 * @param {string} targetId
 * @returns {boolean}
 */
export function canTravelTo(targetId) {
  const fromId = G.currentZone;
  if (!fromId) return true;
  if (fromId === targetId) return false;
  return areConnected(fromId, targetId);
}

/**
 * Verifica si el jugador tiene desbloqueado el viaje rápido
 * desde su propiedad activa.
 * @returns {boolean}
 */
export function hasFastTravelUnlocked() {
  if (!G.housing) return false;
  const propId = G.housing.activeProperty;
  if (!propId) return false;
  const upgrades = G.housing.upgradesByProperty?.[propId] || [];
  return upgrades.includes('travel_portal');
}

/**
 * Determina si se puede hacer viaje rápido a una zona objetivo.
 * Requiere: propiedad activa con portal + estar en la zona de la propiedad + zona descubierta.
 * @param {string} targetId
 * @returns {boolean}
 */
export function canFastTravelTo(targetId) {
  if (!hasFastTravelUnlocked()) return false;
  const propId = G.housing.activeProperty;
  const prop = getProperty(propId);
  if (!prop) return false;
  if (G.currentZone !== prop.zoneId) return false;
  if (G.currentZone === targetId) return false;
  const entry = G.worldState.zoneStatus?.[targetId];
  return entry && entry.status !== ZONE_STATUS.UNKNOWN;
}

/**
 * Viaje rápido a cualquier zona descubierta desde la propiedad activa.
 * Cuesta 50g base + 20g por zona de distancia. Tiempo: 5 min fijos.
 * @param {string} targetId
 * @returns {{ok:boolean, reason?:string, timeCost:number, goldCost:number}}
 */
export function fastTravelTo(targetId) {
  initZoneStatus();

  if (!canFastTravelTo(targetId)) {
    return { ok: false, reason: 'No puedes usar viaje rápido desde aquí.', timeCost: 0, goldCost: 0 };
  }

  const target = getZone(targetId);
  if (!target) return { ok: false, reason: 'Zona desconocida.', timeCost: 0, goldCost: 0 };

  const distance = getDistance(G.currentZone, targetId);
  const goldCost = 50 + Math.round(distance * 20);

  if (G.gold < goldCost) {
    return { ok: false, reason: `Necesitas ${goldCost}g para activar el portal.`, timeCost: 0, goldCost };
  }

  G.gold -= goldCost;
  const timeCost = 5;
  advanceMinutes(timeCost);
  visitZone(targetId);

  showNotif(`🌀 Viaje rápido a ${target.icon || '📍'} ${target.name} (${goldCost}g · ${formatDuration(timeCost)}).`, 'gold');
  return { ok: true, timeCost, goldCost };
}

// ── Re-exports de worldMap para conveniencia ──
export { getZone, getRegion, getZonesByRegion, getZonesByStory, getStartZoneForStory, getAllZoneIds, getAllRegionIds, ZONES, REGIONS };
