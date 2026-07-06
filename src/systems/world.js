import { G } from '../state.js';
import { STORIES_DATA } from '../data/stories.js';
import { REZERO_ZONES, FALLBACK_ZONES } from '../data/world.js';
import { showNotif } from '../ui/notifications.js';
import { Music } from '../systems/audio.js';
import {
  getZone,
  getAllZoneIds,
  getZonesByStory,
  getStartZoneForStory,
  visitZone,
  learnZone,
  travelTo,
  canTravelTo,
  getTravelTimeCost,
  getDiscoveredZoneIds,
  getVisitedZoneIds,
  setStartZoneForCurrentStory,
  initZoneStatus,
  ZONE_STATUS,
  ZONES,
} from '../controllers/mapController.js';

// ═══════════════════════════════════════════════════════════
// Capa de compatibilidad y rendering del mapa.
// La lógica de viaje/descubrimiento está en controllers/mapController.js.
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
 * @deprecated Usar getZone(id) desde mapController.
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
 * Construye el SVG del mapa usando el mapa mundial unificado.
 * Las zonas no descubiertas aparecen tenues pero visibles en el modo completo.
 */
export function buildMapSVG(isFull) {
  const zones = ZONES;
  const w = 100, h = 85;
  let svg = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">`;

  // Background subtle gradient
  svg += `<defs>
    <radialGradient id="mapbg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#1a1025" stop-opacity="1"/>
      <stop offset="100%" stop-color="#0d0812" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#mapbg)"/>`;

  initZoneStatus();
  const status = G.worldState.zoneStatus;
  const discoveredIds = getDiscoveredZoneIds();

  // Connections — solo entre zonas descubiertas o parcialmente conocidas
  const drawn = new Set();
  Object.values(zones).forEach(z => {
    (z.connections || []).forEach(cid => {
      const key = [z.id, cid].sort().join('-');
      if (drawn.has(key)) return;
      drawn.add(key);
      const c = zones[cid];
      if (!c) return;
      const fromKnown = status[z.id]?.status !== ZONE_STATUS.UNKNOWN;
      const toKnown = status[cid]?.status !== ZONE_STATUS.UNKNOWN;
      if (!fromKnown && !toKnown) return;
      const bothKnown = fromKnown && toKnown;
      svg += `<line x1="${z.x}" y1="${z.y}" x2="${c.x}" y2="${c.y}"
        stroke="${bothKnown ? 'rgba(155,114,207,0.35)' : 'rgba(155,114,207,0.1)'}"
        stroke-width="${bothKnown ? '0.5' : '0.3'}"
        stroke-dasharray="${bothKnown ? '' : '1.5,1.5'}"/>`;
    });
  });

  // Build per-zone event summary (anchors + flags)
  const zoneEvents = {};
  if (G.anchors) {
    G.anchors.forEach(a => {
      if (a.scene) {
        Object.values(zones).forEach(z => {
          if (z.name.toLowerCase().includes(a.scene.toLowerCase()) ||
              a.scene.toLowerCase().includes(z.name.toLowerCase())) {
            if (!zoneEvents[z.id]) zoneEvents[z.id] = [];
            zoneEvents[z.id].push({ type: 'anchor', emotion: a.emotion });
          }
        });
      }
    });
  }

  // Zones
  Object.values(zones).forEach(z => {
    const zStatus = status[z.id]?.status ?? ZONE_STATUS.UNKNOWN;
    const discovered = zStatus !== ZONE_STATUS.UNKNOWN;
    const visited = zStatus === ZONE_STATUS.VISITED;
    const isCurrent = G.currentZone === z.id;
    const r = isCurrent ? 3.2 : discovered ? 2.2 : 1.5;
    const fill = isCurrent ? z.color : discovered ? z.color + 'cc' : '#1e1428';
    const opacity = isFull ? (discovered ? 1 : 0.25) : (discovered ? 1 : 0);
    const hasEvents = zoneEvents[z.id] && zoneEvents[z.id].length > 0;

    if (opacity <= 0) return; // En mini-map, no renderizar zonas ocultas

    // Pulse ring for current zone
    if (isCurrent) {
      svg += `<circle cx="${z.x}" cy="${z.y}" r="${r + 2.5}" fill="none"
        stroke="${z.color}" stroke-width="0.4" opacity="0.4"/>`;
    }
    // Event dot for zones with anchors
    if (hasEvents && discovered) {
      svg += `<circle cx="${z.x + r + 0.8}" cy="${z.y - r - 0.8}" r="1.2"
        fill="#ff88aa" stroke="none" opacity="0.9"/>`;
    }

    const zoneLabel = discovered ? z.name : '???';
    const isClickable = isFull && discovered;
    const clickHandler = isClickable
      ? `onclick="showMapZoneDetail('${z.id}')" style="cursor:pointer"`
      : '';

    svg += `<g opacity="${opacity}" ${clickHandler}>
      <circle cx="${z.x}" cy="${z.y}" r="${r}"
        fill="${fill}"
        stroke="${isCurrent ? '#ffffff' : discovered ? z.color : '#3a2a4a'}"
        stroke-width="${isCurrent ? '0.6' : '0.3'}"/>
      ${discovered
        ? `<text x="${z.x}" y="${z.y + r + 3.5}"
            text-anchor="middle"
            style="font-size:${isFull ? '3.2' : '2.4'}px;fill:${isCurrent ? '#fff' : 'rgba(220,200,240,0.85)'};font-family:Lora,serif"
          >${z.icon ? z.icon + ' ' : ''}${zoneLabel}</text>`
        : `<text x="${z.x}" y="${z.y + r + 3.5}"
            text-anchor="middle"
            style="font-size:2px;fill:rgba(155,114,207,0.3);font-family:monospace"
          >???</text>`
      }
    </g>`;
  });

  svg += '</svg>';
  return svg;
}

export function showMapZoneDetail(zoneId) {
  const z = getZone(zoneId) || getActiveZone(zoneId);
  if (!z) return;

  const infoEl = document.getElementById('map-zone-info');
  if (!infoEl) return;

  initZoneStatus();
  const isCurrent = G.currentZone === zoneId;
  const entry = G.worldState.zoneStatus[zoneId];
  const visitCount = entry?.visits || 0;
  const canTravel = canTravelTo(zoneId);
  const travelCost = canTravel ? getTravelTimeCost(G.currentZone, zoneId) : 0;

  const zoneAnchors = G.anchors
    ? G.anchors.filter(a => a.scene && (
        z.name.toLowerCase().includes(a.scene.toLowerCase()) ||
        a.scene.toLowerCase().includes(z.name.toLowerCase())
      ))
    : [];

  const anchorHTML = zoneAnchors.length
    ? `<div style="margin-top:8px">
        ${zoneAnchors.map(a => `<div style="font-size:0.58rem;color:#ff88aa;margin:2px 0">◈ "${a.summary}"</div>`).join('')}
      </div>`
    : '';

  const travelHTML = !isCurrent && canTravel
    ? `<button class="btn small" style="margin-top:8px" onclick="window.gameTravelTo('${zoneId}')">
        Viajar (${Math.ceil(travelCost)} min)
       </button>`
    : '';

  infoEl.innerHTML = `
    <div style="font-size:0.9rem;color:${z.color};margin-bottom:4px">${z.icon || '📍'} ${z.name}</div>
    ${isCurrent ? '<div style="font-size:0.55rem;color:#ffd700;margin-bottom:6px">◉ Ubicación actual</div>' : ''}
    <div style="font-size:0.65rem;color:rgba(220,200,240,0.75);line-height:1.5;font-style:italic">${z.desc || ''}</div>
    <div style="font-size:0.55rem;color:rgba(180,160,200,0.6);margin-top:4px">
      Peligro: ${'★'.repeat(z.danger || 1)}${'☆'.repeat(Math.max(0, 10 - (z.danger || 1)))}
      ${visitCount > 0 ? ` · Visitada ${visitCount} veces` : ''}
    </div>
    ${anchorHTML}
    ${travelHTML}
  `;
}

// Exponer helpers que app.js pueda necesitar.
export {
  travelTo,
  canTravelTo,
  getTravelTimeCost,
  getDiscoveredZoneIds,
  getVisitedZoneIds,
  setStartZoneForCurrentStory,
  getZone,
  ZONES,
  ZONE_STATUS,
};
