// ═══════════════════════════════════════════════════════════
// MapRenderer
// ═══════════════════════════════════════════════════════════
//
// Responsabilidad única: renderizar el mapa mundial de Umbral como SVG.
// No contiene lógica de viaje ni estado; recibe el estado global G y
// los datos del mapa para producir HTML.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { ZONES, getZone } from '../data/worldMap.js';
import {
  getDiscoveredZoneIds,
  canTravelTo,
  canFastTravelTo,
  hasFastTravelUnlocked,
  getTravelTimeCost,
  initZoneStatus,
  getZoneStateFor,
  ZONE_STATUS,
  getDistance,
} from '../controllers/mapController.js';

const MAP_WIDTH = 100;
const MAP_HEIGHT = 85;

/** @typedef {(zoneId:string) => object|undefined} ZoneResolver */

/**
 * Construye el SVG del mapa mundial.
 * @param {boolean} isFull - Si es true, muestra zonas ocultas tenues; si es false, las omite.
 * @returns {string} HTML del SVG.
 */
export function buildMapSVG(isFull = false) {
  initZoneStatus();
  const status = G.worldState.zoneStatus;

  let svg = `<svg viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%">`;

  // Background gradient
  svg += `<defs>
    <radialGradient id="mapbg" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#1a1025" stop-opacity="1"/>
      <stop offset="100%" stop-color="#0d0812" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="${MAP_WIDTH}" height="${MAP_HEIGHT}" fill="url(#mapbg)"/>`;

  // Connections
  svg += renderConnections(status);

  // Anchors / event summary
  const zoneEvents = buildZoneEvents();

  // Zones
  Object.values(ZONES).forEach(z => {
    const node = renderZoneNode(z, status[z.id], isFull, zoneEvents[z.id]);
    if (node) svg += node;
  });

  svg += '</svg>';
  return svg;
}

function renderConnections(status) {
  const drawn = new Set();
  let svg = '';

  Object.values(ZONES).forEach(z => {
    (z.connections || []).forEach(cid => {
      const key = [z.id, cid].sort().join('-');
      if (drawn.has(key)) return;
      drawn.add(key);

      const c = ZONES[cid];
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

  return svg;
}

function renderZoneNode(z, entry, isFull, events) {
  const zStatus = entry?.status ?? ZONE_STATUS.UNKNOWN;
  const discovered = zStatus !== ZONE_STATUS.UNKNOWN;
  const isCurrent = G.currentZone === z.id;
  const state = getZoneStateFor(z.id);
  const hasState = state.id !== 'safe';

  const opacity = isFull ? (discovered ? 1 : 0.25) : (discovered ? 1 : 0);
  if (opacity <= 0) return '';

  const r = isCurrent ? 3.2 : discovered ? 2.2 : 1.5;
  const baseFill = isCurrent ? z.color : discovered ? z.color + 'cc' : '#1e1428';
  const fill = hasState ? state.color : baseFill;
  const stroke = isCurrent ? '#ffffff' : discovered ? (hasState ? state.color : z.color) : '#3a2a4a';
  const strokeWidth = isCurrent ? '0.6' : '0.3';

  const hasEvents = events && events.length > 0;
  const isClickable = discovered;
  const clickHandler = isClickable
    ? `onclick="${isFull ? '' : "openOverlay('map-overlay');"}showMapZoneDetail('${z.id}')" style="cursor:pointer"`
    : '';

  const zoneLabel = discovered ? z.name : '???';
  const textSize = isFull ? '3.2' : '2.4';
  const textFill = isCurrent ? '#fff' : 'rgba(220,200,240,0.85)';

  const tooltipLines = [
    `${z.icon || '📍'} ${z.name}`,
    `Peligro: ${'★'.repeat(z.danger || 1)}${'☆'.repeat(Math.max(0, 10 - (z.danger || 1)))}`,
  ];
  if (state.id !== 'safe') tooltipLines.push(`${state.icon} ${state.label}`);
  if (hasEvents) tooltipLines.push('⚠ Evento activo');
  const title = tooltipLines.join(' \u000A');

  let svg = `<g opacity="${opacity}" ${clickHandler}>`;
  svg += `<title>${title}</title>`;

  if (isCurrent) {
    svg += `<circle cx="${z.x}" cy="${z.y}" r="${r + 2.5}" fill="none"
      stroke="${z.color}" stroke-width="0.4" opacity="0.4"/>`;
  }

  // Estado de zona: anillo exterior
  if (hasState && discovered) {
    svg += `<circle cx="${z.x}" cy="${z.y}" r="${r + 1.2}" fill="none"
      stroke="${state.color}" stroke-width="0.5" opacity="0.7"/>`;
  }

  if (hasEvents && discovered) {
    svg += `<circle cx="${z.x + r + 0.8}" cy="${z.y - r - 0.8}" r="1.2"
      fill="#ff88aa" stroke="none" opacity="0.9"/>`;
  }

  svg += `<circle cx="${z.x}" cy="${z.y}" r="${r}"
    fill="${fill}"
    stroke="${stroke}"
    stroke-width="${strokeWidth}"/>`;

  if (discovered) {
    svg += `<text x="${z.x}" y="${z.y + r + 3.5}"
      text-anchor="middle"
      style="font-size:${textSize}px;fill:${textFill};font-family:Lora,serif"
    >${z.icon ? z.icon + ' ' : ''}${zoneLabel}</text>`;
    // Icono de estado pequeño
    if (hasState) {
      svg += `<text x="${z.x}" y="${z.y - r - 1.5}"
        text-anchor="middle"
        style="font-size:2.2px;fill:${state.color};font-family:Segoe UI Emoji,sans-serif"
      >${state.icon}</text>`;
    }
  } else {
    svg += `<text x="${z.x}" y="${z.y + r + 3.5}"
      text-anchor="middle"
      style="font-size:2px;fill:rgba(155,114,207,0.3);font-family:monospace"
    >???</text>`;
  }

  svg += '</g>';
  return svg;
}

function buildZoneEvents() {
  const zoneEvents = {};

  if (G.anchors) {
    G.anchors.forEach(a => {
      if (!a.scene) return;
      Object.values(ZONES).forEach(z => {
        if (z.name.toLowerCase().includes(a.scene.toLowerCase()) ||
            a.scene.toLowerCase().includes(z.name.toLowerCase())) {
          if (!zoneEvents[z.id]) zoneEvents[z.id] = [];
          zoneEvents[z.id].push({ type: 'anchor', emotion: a.emotion, summary: a.summary });
        }
      });
    });
  }

  return zoneEvents;
}

/**
 * Renderiza el panel de información de una zona.
 * @param {string} zoneId
 * @param {object} options
 * @param {ZoneResolver} [options.resolveZone] - Función opcional para resolver zonas legacy.
 * @returns {string} HTML del panel.
 */
export function renderZoneInfo(zoneId, options = {}) {
  const resolve = options.resolveZone || getZone;
  const z = resolve(zoneId);
  if (!z) return '';

  initZoneStatus();
  const state = getZoneStateFor(zoneId);
  const isCurrent = G.currentZone === zoneId;
  const entry = G.worldState.zoneStatus[zoneId];
  const visitCount = entry?.visits || 0;
  const canTravel = canTravelTo(zoneId);
  const travelCost = canTravel ? getTravelTimeCost(G.currentZone, zoneId) : 0;

  const anchors = getZoneAnchors(z);
  const anchorHTML = anchors.length
    ? `<div style="margin-top:8px">
        ${anchors.map(a => `<div style="font-size:0.58rem;color:#ff88aa;margin:2px 0">◈ "${a.summary}"</div>`).join('')}
      </div>`
    : '';

  const travelHTML = !isCurrent && canTravel
    ? `<button class="btn small" style="margin-top:8px" onclick="window.gameTravelTo('${zoneId}')">
        Viajar (${Math.ceil(travelCost)} min)
       </button>`
    : '';

  const fastTravelPossible = !isCurrent && canFastTravelTo(zoneId);
  const fastTravelHTML = fastTravelPossible
    ? `<button class="btn small" style="margin-top:4px;background:rgba(100,60,180,0.2);border-color:rgba(100,60,180,0.4)" onclick="window.fastTravelTo('${zoneId}')">
        🌀 Viaje rápido (${50 + Math.round(getDistance(G.currentZone, zoneId) * 20)}g · 5 min)
       </button>`
    : '';

  const stateInfo = state.id !== 'safe'
    ? `<div style="font-size:0.55rem;color:${state.color};margin-top:4px">
        ${state.icon} ${state.label}: ${state.desc}
       </div>
       <div style="font-size:0.5rem;color:rgba(180,160,200,0.6);margin-top:2px">
         Viaje ×${state.travelMult.toFixed(1)} · Precios ×${state.priceMult.toFixed(2)} · Botín ×${state.lootMult.toFixed(2)}
       </div>`
    : '';

  return `
    <div style="font-size:0.9rem;color:${z.color};margin-bottom:4px">${z.icon || '📍'} ${z.name}</div>
    ${isCurrent ? '<div style="font-size:0.55rem;color:#ffd700;margin-bottom:6px">◉ Ubicación actual</div>' : ''}
    ${isCurrent && hasFastTravelUnlocked() ? '<div style="font-size:0.5rem;color:#a070e0;margin-bottom:4px">🌀 Portal activo — Viaje rápido disponible</div>' : ''}
    <div style="font-size:0.65rem;color:rgba(220,200,240,0.75);line-height:1.5;font-style:italic">${z.desc || ''}</div>
    <div style="font-size:0.55rem;color:rgba(180,160,200,0.6);margin-top:4px">
      Peligro: ${'★'.repeat(z.danger || 1)}${'☆'.repeat(Math.max(0, 10 - (z.danger || 1)))}
      ${visitCount > 0 ? ` · Visitada ${visitCount} veces` : ''}
    </div>
    ${stateInfo}
    ${anchorHTML}
    ${travelHTML}
    ${fastTravelHTML}
  `;
}

function getZoneAnchors(z) {
  if (!G.anchors) return [];
  return G.anchors.filter(a =>
    a.scene && (
      z.name.toLowerCase().includes(a.scene.toLowerCase()) ||
      a.scene.toLowerCase().includes(z.name.toLowerCase())
    )
  );
}

/**
 * Actualiza el panel de detalle de zona en el DOM.
 * @param {string} zoneId
 * @param {object} options
 * @param {ZoneResolver} [options.resolveZone]
 */
export function showMapZoneDetail(zoneId, options = {}) {
  const infoEl = document.getElementById('map-zone-info');
  if (!infoEl) return;
  infoEl.innerHTML = renderZoneInfo(zoneId, options);
}
