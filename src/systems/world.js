import { G } from '../state.js';
import { STORIES_DATA } from '../data/stories.js';
import { REZERO_ZONES, FALLBACK_ZONES } from '../data/world.js';
import { showNotif } from '../ui/notifications.js';
import { Music } from '../systems/audio.js';
import { getZone } from '../data/worldMap.js';
import {
  getStartZoneForStory,
  visitZone,
  travelTo,
  getDiscoveredZoneIds,
  getVisitedZoneIds,
  setStartZoneForCurrentStory,
  initZoneStatus,
  getZoneStatusEntry,
  getZoneStateFor,
  setZoneState,
} from '../controllers/mapController.js';
import { buildMapSVG, showMapZoneDetail as renderShowMapZoneDetail, renderZoneInfo } from '../ui/mapRenderer.js';

// ═══════════════════════════════════════════════════════════
// Sistema de mundo — capa de compatibilidad y coordenación.
//
// - Lógica de viaje/descubrimiento: controllers/mapController.js
// - Renderizado SVG: ui/mapRenderer.js
// - Datos maestros del mundo: data/worldMap.js
//
// Este archivo mantiene compatibilidad con zonas legacy de historias
// y crossovers que no están en el mapa mundial unificado.
// ═══════════════════════════════════════════════════════════

/**
 * @deprecated Preferir controllers/mapController.js para lógica de mapa.
 * Devuelve las zonas activas de la historia (compatibilidad con crossovers).
 */
export function getActiveZones() {
  if (G.storyId === 'rezero') return REZERO_ZONES;
  const story = STORIES_DATA[G.storyId];
  if (story && story.zones) return story.zones;
  return FALLBACK_ZONES;
}

/**
 * @deprecated Usar getZone(id) desde data/worldMap.js.
 */
export function getActiveZone(id) {
  return getActiveZones()[id] || getZone(id);
}

export function getValidZones() {
  const zones = getActiveZones();
  return Object.keys(zones).join(', ');
}

/**
 * @deprecated Usar setStartZoneForCurrentStory().
 */
export function getStartZone() {
  const story = STORIES_DATA[G.storyId];
  if (story && story.startZone) return story.startZone;
  if (G.storyId === 'rezero') return 'barrios_bajos';
  const fallback = Object.keys(getActiveZones())[0];
  return getStartZoneForStory(G.storyId) || fallback;
}

/**
 * Descubre una zona y la marca como actual.
 * Mantiene compatibilidad con G.discoveredZones.
 */
export function discoverZone(zoneId) {
  if (!zoneId) return;
  initZoneStatus();

  const z = getZone(zoneId) || getActiveZone(zoneId);
  if (!z) return;

  // Compatibilidad: asegurar que G.discoveredZones incluya la zona.
  if (!G.discoveredZones) G.discoveredZones = [];
  if (!G.discoveredZones.includes(zoneId)) {
    G.discoveredZones.push(zoneId);
    showNotif(`🗺️ ${z.icon || '🗺️'} ${z.name}`, 'item');
  }

  visitZone(zoneId);
  renderMiniMap();
  if (!G.inCombat) {
    Music.updateAmbientMusic(G.currentZone, G.timeOfDay, G.weather);
  }
}

export function renderMiniMap() {
  const container = document.getElementById('mini-map');
  if (!container) return;
  container.innerHTML = buildMapSVG(false);
}

export function renderMapFull() {
  const container = document.getElementById('map-full');
  if (!container) return;
  container.innerHTML = buildMapSVG(true);
}

/**
 * Muestra detalle de zona con fallback a zonas legacy.
 * Esta es la función expuesta a window para onclick.
 */
export function showMapZoneDetail(zoneId) {
  renderShowMapZoneDetail(zoneId, { resolveZone: id => getZone(id) || getActiveZone(id) });
}

// Re-exports para consumidores existentes.
export {
  buildMapSVG,
  renderZoneInfo,
  travelTo,
  getDiscoveredZoneIds,
  getVisitedZoneIds,
  setStartZoneForCurrentStory,
  getZone,
  getZoneStatusEntry,
  getZoneStateFor,
  setZoneState,
};
