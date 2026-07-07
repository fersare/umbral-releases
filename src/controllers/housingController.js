// ═══════════════════════════════════════════════════════════
// HousingController
// ═══════════════════════════════════════════════════════════
//
// Controlador de hogar, propiedades y economía pasiva.
// Responsabilidades:
// - Comprar, vender, alquilar y mejorar propiedades.
// - Cambiar la propiedad activa (base actual del jugador).
// - Cobrar alquileres periódicos.
// - Calcular bonus de descanso, almacenamiento y forja según hogar.
//
// No contiene UI; solo lógica de estado y validaciones.
// ═══════════════════════════════════════════════════════════

import { G, getDay } from '../state.js';
import {
  PROPERTIES,
  PROPERTY_TYPES,
  PROPERTY_UPGRADES,
  getProperty,
  getPropertyType,
  getUpgrade,
  getUpgradesForType,
} from '../data/properties.js';
import { getZone } from '../data/worldMap.js';
import { getPropertyPrice } from './economyController.js';
import { showNotif } from '../ui/notifications.js';

/**
 * Asegura que el objeto housing tenga todos los campos esperados.
 */
export function initHousing() {
  if (!G.housing) G.housing = {};
  const h = G.housing;
  if (!h.ownedProperties) h.ownedProperties = [];
  if (!h.rentedProperties) h.rentedProperties = [];
  if (!h.rentedOutProperties) h.rentedOutProperties = [];
  if (!h.upgradesByProperty) h.upgradesByProperty = {};
  if (h.lastRentCollection === undefined) h.lastRentCollection = null;
  if (h.totalRentEarned === undefined) h.totalRentEarned = 0;
  if (h.totalInvested === undefined) h.totalInvested = 0;
}

/**
 * Compra una propiedad.
 * @param {string} propertyId
 * @returns {{ok:boolean, reason?:string}}
 */
export function buyProperty(propertyId) {
  initHousing();
  const p = getProperty(propertyId);
  if (!p) return { ok: false, reason: 'Propiedad no encontrada.' };

  const type = getPropertyType(p.type);
  if (!type || !type.canOwn) {
    return { ok: false, reason: 'Esta propiedad no se puede comprar.' };
  }

  if (G.housing.ownedProperties.includes(propertyId)) {
    return { ok: false, reason: 'Ya posees esta propiedad.' };
  }

  const price = getPropertyPrice(p.zoneId, p.price);
  if (G.gold < price) {
    return { ok: false, reason: `Necesitas ${price} de oro.` };
  }

  G.gold -= price;
  G.housing.ownedProperties.push(propertyId);
  G.housing.totalInvested += price;

  if (!G.housing.activeProperty) {
    G.housing.activeProperty = propertyId;
  }

  showNotif(`🏠 Compraste ${p.name} por ${price}g.`, 'item');
  return { ok: true };
}

/**
 * Alquila una propiedad temporal (tipo room).
 * @param {string} propertyId
 * @returns {{ok:boolean, reason?:string}}
 */
export function rentProperty(propertyId) {
  initHousing();
  const p = getProperty(propertyId);
  if (!p) return { ok: false, reason: 'Propiedad no encontrada.' };

  if (G.housing.rentedProperties.includes(propertyId)) {
    return { ok: false, reason: 'Ya alquilas esta propiedad.' };
  }

  const price = getPropertyPrice(p.zoneId, p.price);
  if (G.gold < price) {
    return { ok: false, reason: `Necesitas ${price} de oro para alquilar.` };
  }

  G.gold -= price;
  G.housing.rentedProperties.push(propertyId);
  G.housing.activeProperty = propertyId;

  showNotif(`🛏️ Alquilaste ${p.name} por ${price}g.`, 'item');
  return { ok: true };
}

/**
 * Vende una propiedad poseída.
 * @param {string} propertyId
 * @returns {{ok:boolean, reason?:string, gold:number}}
 */
export function sellProperty(propertyId) {
  initHousing();
  const p = getProperty(propertyId);
  if (!p) return { ok: false, reason: 'Propiedad no encontrada.' };

  const idx = G.housing.ownedProperties.indexOf(propertyId);
  if (idx === -1) return { ok: false, reason: 'No posees esta propiedad.' };

  const currentPrice = getPropertyPrice(p.zoneId, p.price);
  const sellPrice = Math.floor(currentPrice * 0.6);
  G.gold += sellPrice;
  G.housing.ownedProperties.splice(idx, 1);

  // Retirar de alquiler si estaba en renta
  const rentIdx = G.housing.rentedOutProperties.indexOf(propertyId);
  if (rentIdx !== -1) G.housing.rentedOutProperties.splice(rentIdx, 1);

  // Limpiar mejoras
  delete G.housing.upgradesByProperty[propertyId];

  if (G.housing.activeProperty === propertyId) {
    G.housing.activeProperty = G.housing.ownedProperties[0] || null;
  }

  showNotif(`💰 Vendiste ${p.name} por ${sellPrice}g.`, 'gold');
  return { ok: true, gold: sellPrice };
}

/**
 * Establece la propiedad activa (base actual).
 * @param {string} propertyId
 * @returns {{ok:boolean, reason?:string}}
 */
export function setActiveProperty(propertyId) {
  initHousing();
  const owned = G.housing.ownedProperties.includes(propertyId);
  const rented = G.housing.rentedProperties.includes(propertyId);

  if (!owned && !rented) {
    return { ok: false, reason: 'No tienes acceso a esta propiedad.' };
  }

  G.housing.activeProperty = propertyId;
  const p = getProperty(propertyId);
  showNotif(`🏠 Base cambiada a ${p?.name || propertyId}.`, 'info');
  return { ok: true };
}

/**
 * Añade o quita una propiedad de alquiler para ingresos.
 * @param {string} propertyId
 * @returns {{ok:boolean, reason?:string, rentedOut:boolean}}
 */
export function toggleRentOut(propertyId) {
  initHousing();
  const p = getProperty(propertyId);
  if (!p) return { ok: false, reason: 'Propiedad no encontrada.' };

  if (!G.housing.ownedProperties.includes(propertyId)) {
    return { ok: false, reason: 'Solo puedes alquilar propiedades que posees.' };
  }

  const type = getPropertyType(p.type);
  if (!type || !type.canRent) {
    return { ok: false, reason: 'Este tipo de propiedad no se puede alquilar.' };
  }

  const idx = G.housing.rentedOutProperties.indexOf(propertyId);
  if (idx === -1) {
    G.housing.rentedOutProperties.push(propertyId);
    showNotif(`📜 ${p.name} se ofrece en alquiler.`, 'info');
    return { ok: true, rentedOut: true };
  } else {
    G.housing.rentedOutProperties.splice(idx, 1);
    showNotif(`🏠 ${p.name} deja de estar en alquiler.`, 'info');
    return { ok: true, rentedOut: false };
  }
}

/**
 * Compra y aplica una mejora a una propiedad.
 * @param {string} propertyId
 * @param {string} upgradeId
 * @returns {{ok:boolean, reason?:string}}
 */
export function buyUpgrade(propertyId, upgradeId) {
  initHousing();
  const p = getProperty(propertyId);
  if (!p) return { ok: false, reason: 'Propiedad no encontrada.' };

  if (!G.housing.ownedProperties.includes(propertyId)) {
    return { ok: false, reason: 'No posees esta propiedad.' };
  }

  const upgrade = getUpgrade(upgradeId);
  if (!upgrade) return { ok: false, reason: 'Mejora no encontrada.' };

  const upgrades = G.housing.upgradesByProperty[propertyId] || [];
  if (upgrades.includes(upgradeId)) {
    return { ok: false, reason: 'Esta mejora ya está instalada.' };
  }

  const type = getPropertyType(p.type);
  const allowed = upgrade.type === 'any' || upgrade.type === p.type;
  if (!allowed) {
    return { ok: false, reason: 'Esta mejora no es compatible con este tipo de propiedad.' };
  }

  const maxSlots = type?.upgradeSlots || 1;
  if (upgrades.length >= maxSlots) {
    return { ok: false, reason: 'No quedan espacios de mejora disponibles.' };
  }

  if (G.gold < upgrade.cost) {
    return { ok: false, reason: `Necesitas ${upgrade.cost} de oro.` };
  }

  G.gold -= upgrade.cost;
  upgrades.push(upgradeId);
  G.housing.upgradesByProperty[propertyId] = upgrades;
  G.housing.totalInvested += upgrade.cost;

  showNotif(`🔨 Mejora ${upgrade.name} instalada en ${p.name}.`, 'item');
  return { ok: true };
}

/**
 * Calcula el ingreso diario por alquileres.
 * @returns {number}
 */
export function calculateDailyRent() {
  initHousing();
  return G.housing.rentedOutProperties.reduce((sum, pid) => {
    const p = getProperty(pid);
    return sum + (p?.rent || 0);
  }, 0);
}

/**
 * Cobra los alquileres acumulados desde el último cobro.
 * @returns {{ok:boolean, gold:number, days:number}}
 */
export function collectRent() {
  initHousing();
  const currentDay = getDay();
  const lastDay = G.housing.lastRentCollection || currentDay;
  const days = Math.max(0, currentDay - lastDay);

  const dailyRent = calculateDailyRent();
  const totalRent = dailyRent * days;

  if (totalRent > 0) {
    G.gold += totalRent;
    G.housing.totalRentEarned += totalRent;
    showNotif(`💰 Cobraste ${totalRent}g de alquileres (${days} días).`, 'gold');
  }

  G.housing.lastRentCollection = currentDay;
  return { ok: true, gold: totalRent, days };
}

/**
 * Devuelve la propiedad activa con todos sus datos.
 * @returns {object|null}
 */
export function getActiveProperty() {
  initHousing();
  const id = G.housing.activeProperty;
  return id ? getProperty(id) : null;
}

/**
 * Calcula el bonus total de descanso según el hogar activo.
 * @returns {number}
 */
export function getRestBonus() {
  const p = getActiveProperty();
  if (!p) return 0;

  const type = getPropertyType(p.type);
  let bonus = type?.baseRestBonus || 0;

  const upgrades = G.housing.upgradesByProperty[p.id] || [];
  for (const uid of upgrades) {
    const u = getUpgrade(uid);
    if (u?.effect?.type === 'restBonus') {
      bonus += u.effect.value;
    }
  }

  return bonus;
}

/**
 * Calcula la capacidad de almacenamiento según el hogar activo.
 * @returns {number}
 */
export function getStorageCapacity() {
  const p = getActiveProperty();
  if (!p) return 10; // campamento provisional

  const type = getPropertyType(p.type);
  let capacity = type?.baseStorage || 10;

  const upgrades = G.housing.upgradesByProperty[p.id] || [];
  for (const uid of upgrades) {
    const u = getUpgrade(uid);
    if (u?.effect?.type === 'storageBonus') {
      capacity += u.effect.value;
    }
  }

  return capacity;
}

/**
 * Calcula la capacidad de party según la propiedad activa y sus mejoras.
 * @returns {number}
 */
export function getPartyCapacity() {
  const p = getActiveProperty();
  let capacity = 1; // el jugador siempre puede llevar 1 aliado

  if (p) {
    const upgrades = G.housing.upgradesByProperty[p.id] || [];
    for (const uid of upgrades) {
      const u = getUpgrade(uid);
      if (u?.effect?.type === 'allyCapacity') {
        capacity += u.effect.value;
      }
    }
  }

  return capacity;
}

/**
 * Devuelve propiedades disponibles en una zona.
 * @param {string} zoneId
 * @returns {object[]}
 */
export function getPropertiesInZone(zoneId) {
  return Object.values(PROPERTIES).filter(p => p.zoneId === zoneId);
}

/**
 * Devuelve si el jugador tiene acceso a una propiedad.
 * @param {string} propertyId
 * @returns {boolean}
 */
export function hasAccess(propertyId) {
  initHousing();
  return (
    G.housing.ownedProperties.includes(propertyId) ||
    G.housing.rentedProperties.includes(propertyId)
  );
}

/**
 * Devuelve resumen económico de vivienda.
 * @returns {object}
 */
export function getHousingSummary() {
  initHousing();
  return {
    activeProperty: G.housing.activeProperty,
    ownedCount: G.housing.ownedProperties.length,
    rentedCount: G.housing.rentedProperties.length,
    rentedOutCount: G.housing.rentedOutProperties.length,
    dailyRent: calculateDailyRent(),
    totalRentEarned: G.housing.totalRentEarned,
    totalInvested: G.housing.totalInvested,
    restBonus: getRestBonus(),
    storageCapacity: getStorageCapacity(),
  };
}
