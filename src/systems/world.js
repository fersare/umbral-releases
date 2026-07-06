import { G } from '../state.js';
import { STORIES_DATA } from '../data/stories.js';
import { REZERO_ZONES, FALLBACK_ZONES } from '../data/world.js';
import { showNotif } from '../ui/notifications.js';
import { Music } from '../systems/audio.js';

export function getActiveZones() {
  if (G.storyId === 'rezero') return REZERO_ZONES;
  const story = STORIES_DATA[G.storyId];
  if (story && story.zones) return story.zones;
  return FALLBACK_ZONES;
}

export function getActiveZone(id) {
  return getActiveZones()[id];
}

export function getValidZones() {
  const zones = getActiveZones();
  return Object.keys(zones).join(', ');
}

export function getStartZone() {
  const story = STORIES_DATA[G.storyId];
  if (story && story.startZone) return story.startZone;
  if (G.storyId === 'rezero') return 'barrios_bajos';
  return Object.keys(getActiveZones())[0];
}

export function discoverZone(zoneId) {
  const zones = getActiveZones();
  if (!zones[zoneId]) return;
  if (!G.discoveredZones.includes(zoneId)) {
    G.discoveredZones.push(zoneId);
    showNotif(`🗺️ ${zones[zoneId].icon || '🗺️'} ${zones[zoneId].name}`, 'item');
  }
  G.currentZone = zoneId;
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

export function buildMapSVG(isFull) {
  const zones = getActiveZones();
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

  // Connections — solo entre zonas del mapa activo
  const drawn = new Set();
  Object.entries(zones).forEach(([id, z]) => {
    (z.connections || []).forEach(cid => {
      const key = [id,cid].sort().join('-');
      if (drawn.has(key)) return;
      drawn.add(key);
      const c = zones[cid];
      if (!c) return;
      const bothDiscovered = G.discoveredZones.includes(id) && G.discoveredZones.includes(cid);
      const eitherDiscovered = G.discoveredZones.includes(id) || G.discoveredZones.includes(cid);
      if (!eitherDiscovered) return; // No mostrar conexiones totalmente desconocidas
      svg += `<line x1="${z.x}" y1="${z.y}" x2="${c.x}" y2="${c.y}"
        stroke="${bothDiscovered ? 'rgba(155,114,207,0.35)' : 'rgba(155,114,207,0.1)'}"
        stroke-width="${bothDiscovered ? '0.5' : '0.3'}"
        stroke-dasharray="${bothDiscovered ? '' : '1.5,1.5'}"/>`;
    });
  });

  // Build per-zone event summary (anchors + flags)
  const zoneEvents = {};
  if (G.anchors) {
    G.anchors.forEach(a => {
      if (a.scene) {
        // Match anchor scene to zone name
        Object.entries(zones).forEach(([zid, z]) => {
          if (z.name.toLowerCase().includes(a.scene.toLowerCase()) ||
              a.scene.toLowerCase().includes(z.name.toLowerCase())) {
            if (!zoneEvents[zid]) zoneEvents[zid] = [];
            zoneEvents[zid].push({ type:'anchor', emotion: a.emotion });
          }
        });
      }
    });
  }
  if (G.worldFlags) {
    G.worldFlags.filter(f => f.resolved).forEach(f => {
      // Associate resolved flags with current zone at resolve time — simplified
      // For now tag the startZone as fallback
    });
  }

  // Zones
  Object.entries(zones).forEach(([id, z]) => {
    const discovered = G.discoveredZones.includes(id);
    const isCurrent = G.currentZone === id;
    const r = isCurrent ? 3.2 : discovered ? 2.2 : 1.5;
    const fill = isCurrent ? z.color : discovered ? z.color + 'cc' : '#1e1428';
    const opacity = discovered ? 1 : 0.25;
    const hasEvents = zoneEvents[id] && zoneEvents[id].length > 0;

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
    const clickHandler = isFull && discovered
      ? `onclick="showMapZoneDetail('${id}')" style="cursor:pointer"`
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
  const zones = getActiveZones();
  const z = zones[zoneId];
  if (!z) return;

  const infoEl = document.getElementById('map-zone-info');
  if (!infoEl) return;

  const isCurrent = G.currentZone === zoneId;
  const visitCount = G.discoveredZones.includes(zoneId) ? 1 : 0;

  // Anchors en esta zona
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

  infoEl.innerHTML = `
    <div style="font-size:0.9rem;color:${z.color};margin-bottom:4px">${z.icon || '📍'} ${z.name}</div>
    ${isCurrent ? '<div style="font-size:0.55rem;color:#ffd700;margin-bottom:6px">◉ Ubicación actual</div>' : ''}
    <div style="font-size:0.65rem;color:rgba(220,200,240,0.75);line-height:1.5;font-style:italic">${z.desc || ''}</div>
    ${anchorHTML}
  `;
}
