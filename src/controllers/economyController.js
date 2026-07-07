// ═══════════════════════════════════════════════════════════
// EconomyController
// ═══════════════════════════════════════════════════════════
//
// Controlador de economía dinámica y facciones.
// Responsabilidades:
// - Calcular multiplicadores de precio según facción, reputación y estado de zona.
// - Gestionar reputación con facciones.
// - Calcular poder/influencia de facciones por región.
// - Aplicar descuentos/primas en propiedades y recompensas de misiones.
//
// No contiene UI; solo lógica de estado y cálculo.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { FACTIONS, getFaction, getFactionsByRegion, getFactionsRelation } from '../data/factions.js';
import { REGIONS, getZone, getZonesByRegion } from '../data/worldMap.js';
import { getZoneStateFor, getZoneStatusEntry, initZoneStatus } from './mapController.js';
import { showNotif } from '../ui/notifications.js';
import { scaleRewardByLevel, scaleReputationByTension } from '../systems/balance.js';

/**
 * Inicializa el estado de reputación y poder de facciones.
 */
export function initEconomy() {
  if (typeof G.reputation !== 'object' || G.reputation === null) {
    G.reputation = {};
  }
  if (!G.factionPower || typeof G.factionPower !== 'object') {
    G.factionPower = {};
  }
  if (!G.worldState.factionPower || typeof G.worldState.factionPower !== 'object') {
    G.worldState.factionPower = {};
  }

  // Asegurar que todas las facciones tengan entrada
  for (const faction of Object.values(FACTIONS)) {
    if (typeof G.reputation[faction.id] !== 'number') {
      G.reputation[faction.id] = 0;
    }
    if (typeof G.factionPower[faction.id] !== 'number') {
      G.factionPower[faction.id] = 50;
    }
  }
}

/**
 * Devuelve la reputación con una facción.
 * @param {string} factionId
 * @returns {number}
 */
export function getReputation(factionId) {
  initEconomy();
  return G.reputation[factionId] ?? 0;
}

/**
 * Modifica la reputación con una facción.
 * @param {string} factionId
 * @param {number} amount
 */
export function changeReputation(factionId, amount) {
  initEconomy();
  const faction = getFaction(factionId);
  if (!faction) return;

  const before = G.reputation[factionId];
  G.reputation[factionId] = Math.max(-100, Math.min(100, before + amount));

  if (amount !== 0) {
    const sign = amount > 0 ? '+' : '';
    showNotif(`${faction.icon} ${faction.name}: ${sign}${amount} reputación`, amount > 0 ? 'info' : 'system');
  }
}

/**
 * Devuelve las facciones asociadas a una zona.
 * @param {string} zoneId
 * @returns {object[]}
 */
export function getFactionsForZone(zoneId) {
  const zone = getZone(zoneId);
  if (!zone) return [];
  return getFactionsByRegion(zone.region);
}

/**
 * Calcula el multiplicador de precios para una zona.
 * @param {string} zoneId
 * @returns {number}
 */
export function getPriceMultiplier(zoneId) {
  initEconomy();
  const zone = getZone(zoneId);
  if (!zone) return 1.0;

  const state = getZoneStateFor(zoneId);
  let mult = state.priceMult;

  // Reputación con la facción dominante
  const factions = getFactionsForZone(zoneId);
  if (factions.length > 0) {
    const primary = factions[0];
    const rep = getReputation(primary.id);
    // Cada 10 puntos de reputación modifica un 1%
    mult *= 1 - (rep / 1000);
  }

  // Facciones aliadas/enemigas del jugador afectan ligeramente
  for (const faction of factions) {
    const rep = getReputation(faction.id);
    if (rep >= 50) mult *= 0.98;
    if (rep <= -50) mult *= 1.05;
  }

  return Math.max(0.5, Math.min(3.0, mult));
}

/**
 * Establece el multiplicador base de precios de una zona.
 * @param {string} zoneId
 * @param {number} value
 */
export function setPriceMultiplier(zoneId, value) {
  initEconomy();
  const state = getZoneStateFor(zoneId);
  state.priceMult = Math.max(0.5, Math.min(3.0, value));
}

/**
 * Calcula el precio de una propiedad en una zona.
 * @param {string} zoneId
 * @param {number} basePrice
 * @returns {number}
 */
export function getPropertyPrice(zoneId, basePrice) {
  const mult = getPriceMultiplier(zoneId);
  return Math.round(basePrice * mult);
}

/**
 * Calcula la recompensa de una misión según reputación con la facción emisora.
 * @param {string} factionId
 * @param {object} rewards
 * @returns {object}
 */
export function scaleQuestRewards(factionId, rewards) {
  initEconomy();
  const rep = getReputation(factionId);
  const repBonus = 1 + (rep / 200); // -50% a +50% según reputación
  const levelScale = 1 + ((G.level || 1) - 1) * 0.05;
  const tensionScale = 1 + (G.arc?.tension || 0) * 0.05;

  const scaledGold = Math.round((rewards.gold || 0) * repBonus * levelScale * tensionScale);
  const scaledXp = Math.round((rewards.xp || 0) * repBonus * levelScale * tensionScale);

  return {
    gold: scaledGold,
    xp: scaledXp,
    reputation: scaleReputationByTension(rewards.reputation || 0, G.arc?.tension || 0),
  };
}

/**
 * Aplica cambio de poder a una facción.
 * @param {string} factionId
 * @param {number} amount
 */
export function changeFactionPower(factionId, amount) {
  initEconomy();
  if (typeof G.factionPower[factionId] !== 'number') {
    G.factionPower[factionId] = 50;
  }
  G.factionPower[factionId] = Math.max(0, Math.min(100, G.factionPower[factionId] + amount));
  G.worldState.factionPower[factionId] = G.factionPower[factionId];
}

/**
 * Devuelve el resumen económico del jugador.
 * @returns {object}
 */
export function getEconomySummary() {
  initEconomy();
  return {
    reputation: { ...G.reputation },
    factionPower: { ...G.factionPower },
    currentZoneMult: G.currentZone ? getPriceMultiplier(G.currentZone) : 1.0,
  };
}

// ═══════════════════════════════════════════════════════════
// PODER TERRITORIAL DE FACcIONES — Fase 4C
// ═══════════════════════════════════════════════════════════

/**
 * Inicializa el control de facciones por zona.
 * Cada zona parte controlada por la facción predominante de su región.
 */
export function initFactionInfluence() {
  initEconomy();
  initZoneStatus();

  for (const regionId of Object.keys(REGIONS)) {
    const factions = getFactionsByRegion(regionId);
    const zones = getZonesByRegion(regionId);
    const dominant = factions[0] || null;

    for (const zone of zones) {
      const entry = getZoneStatusEntry(zone.id);
      if (!entry.factionControl) {
        entry.factionControl = dominant ? dominant.id : 'independent';
      }
    }
  }

  recalcFactionPower();
}

/**
 * Devuelve la facción que controla una zona.
 * @param {string} zoneId
 * @returns {string|null}
 */
export function getZoneControllingFaction(zoneId) {
  initZoneStatus();
  return getZoneStatusEntry(zoneId).factionControl || null;
}

/**
 * Cambia el control de una zona a otra facción.
 * @param {string} zoneId
 * @param {string} factionId
 */
export function setZoneControl(zoneId, factionId) {
  initZoneStatus();
  const entry = getZoneStatusEntry(zoneId);
  const old = entry.factionControl;
  entry.factionControl = factionId;
  if (old !== factionId) {
    const faction = getFaction(factionId);
    showNotif(`🏛️ ${getZone(zoneId)?.name || zoneId} bajo control de ${faction?.name || factionId}`, 'system');
  }
  recalcFactionPower();
}

/**
 * Recalcula el poder de cada facción según cuántas zonas controla
 * dentro de sus territorios declarados.
 */
export function recalcFactionPower() {
  initEconomy();
  initZoneStatus();

  for (const faction of Object.values(FACTIONS)) {
    const zones = getZonesByRegion(faction.territories).filter(z => faction.territories.includes(z.region));
    if (zones.length === 0) continue;

    let controlled = 0;
    for (const z of zones) {
      const entry = getZoneStatusEntry(z.id);
      if (entry.factionControl === faction.id) controlled++;
    }

    // Poder base 20 + hasta 60 por control territorial + hasta 20 por reputación del jugador
    const controlRatio = controlled / zones.length;
    const repBonus = Math.max(-10, Math.min(10, (G.reputation[faction.id] || 0) / 10));
    const newPower = Math.round(20 + controlRatio * 60 + repBonus);

    G.factionPower[faction.id] = Math.max(0, Math.min(100, newPower));
    G.worldState.factionPower[faction.id] = G.factionPower[faction.id];
  }
}

/**
 * Devuelve las zonas controladas por una facción.
 * @param {string} factionId
 * @returns {string[]}
 */
export function getControlledZones(factionId) {
  initZoneStatus();
  return Object.keys(G.worldState.zoneStatus).filter(zoneId => {
    return G.worldState.zoneStatus[zoneId].factionControl === factionId;
  });
}

/**
 * Devuelve un resumen territorial por facción.
 */
export function getFactionTerritorySummary() {
  initFactionInfluence();
  const summary = {};
  for (const faction of Object.values(FACTIONS)) {
    const zones = getZonesByRegion(faction.territories).filter(z => faction.territories.includes(z.region));
    const controlled = getControlledZones(faction.id);
    summary[faction.id] = {
      total: zones.length,
      controlled: controlled.length,
      controlledIds: controlled,
      contested: zones.filter(z => {
        const ctrl = getZoneStatusEntry(z.id).factionControl;
        return ctrl && ctrl !== faction.id;
      }).map(z => z.id),
    };
  }
  return summary;
}
