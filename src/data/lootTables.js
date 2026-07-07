// ═══════════════════════════════════════════════════════════
// Tablas de botín — Fase 5B
// ═══════════════════════════════════════════════════════════
//
// Define drops por zona y por enemigo. Cada entrada tiene peso,
// tipo y parámetros. El motor de loot (`rollLoot`) selecciona
// según probabilidad y devuelve objetos listos para añadir al
// inventario.
// ═══════════════════════════════════════════════════════════

import { getZone } from './worldMap.js';

/**
 * Tablas de botín por zona.
 * Cada tabla mezcla materiales, consumibles y equipo ligado a la región.
 */
export const ZONE_LOOT = {
  // Bosques salvajes
  bosque_ecos: {
    common: [
      { type: 'material', id: 'madera_comun', name: 'Madera común', icon: '🪵', qty: [1, 3], weight: 25 },
      { type: 'material', id: 'hierba_silvestre', name: 'Hierba silvestre', icon: '🌿', qty: [1, 2], weight: 20 },
      { type: 'consumable', id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 30, qty: 1, weight: 10 },
    ],
    uncommon: [
      { type: 'material', id: 'piel_lobo', name: 'Piel de lobo', icon: '🐺', qty: [1, 2], weight: 8 },
      { type: 'material', id: 'madera_roble', name: 'Madera de roble', icon: '🌳', qty: [1, 2], weight: 6 },
      { type: 'gold', amount: [10, 25], weight: 6 },
    ],
    rare: [
      { type: 'material', id: 'esencia_arcana', name: 'Esencia arcana', icon: '✨', qty: 1, weight: 3 },
      { type: 'equipment', slot: 'weapon', name: 'Daga de cazador', icon: '🗡️', stat: 'agi', bonus: [2, 4], quality: 'uncommon', weight: 2 },
    ],
  },
  // Aldenmoor — decadencia real y sombras
  palacio_aldenmoor: {
    common: [
      { type: 'material', id: 'tela_real', name: 'Tela real desgastada', icon: '🧵', qty: [1, 2], weight: 20 },
      { type: 'consumable', id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 35, qty: 1, weight: 12 },
    ],
    uncommon: [
      { type: 'material', id: 'sello_corona', name: 'Sello de la Corona', icon: '👑', qty: 1, weight: 8 },
      { type: 'gold', amount: [15, 40], weight: 6 },
    ],
    rare: [
      { type: 'material', id: 'runa_oscura', name: 'Runa oscura', icon: '🌑', qty: 1, weight: 3 },
      { type: 'equipment', slot: 'accessory', name: 'Anillo de la Casa Aldenmoor', icon: '💍', stat: 'mag', bonus: [3, 6], quality: 'rare', weight: 2 },
    ],
  },
  slums_aldenmoor: {
    common: [
      { type: 'material', id: 'cuero_grueso', name: 'Cuero grueso', icon: '🟫', qty: [1, 2], weight: 20 },
      { type: 'consumable', id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 25, qty: 1, weight: 14 },
    ],
    uncommon: [
      { type: 'material', id: 'daga_rota', name: 'Daga rota', icon: '🗡️', qty: 1, weight: 10 },
      { type: 'gold', amount: [5, 20], weight: 8 },
    ],
    rare: [
      { type: 'equipment', slot: 'weapon', name: 'Cuchillo de los Subsuelos', icon: '🗡️', stat: 'agi', bonus: [3, 5], quality: 'uncommon', weight: 3 },
    ],
  },

  // Velcarn — cicatrices y cazadores
  aldea_velcarn: {
    common: [
      { type: 'material', id: 'hierba_silvestre', name: 'Hierba silvestre', icon: '🌿', qty: [1, 2], weight: 20 },
      { type: 'material', id: 'cuero_grueso', name: 'Cuero grueso', icon: '🟫', qty: 1, weight: 14 },
    ],
    uncommon: [
      { type: 'consumable', id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 30, qty: 1, weight: 10 },
      { type: 'gold', amount: [8, 18], weight: 8 },
    ],
    rare: [
      { type: 'material', id: 'cicatriz_viva', name: 'Fragmento de cicatriz viva', icon: '🔥', qty: 1, weight: 3 },
    ],
  },
  fortaleza_coleccionista_velcarn: {
    common: [
      { type: 'material', id: 'grilletes', name: 'Grilletes rotos', icon: '⛓️', qty: [1, 2], weight: 18 },
      { type: 'consumable', id: 'pocion_mp', name: 'Poción de Maná', icon: '💙', effect: 'mp', value: 25, qty: 1, weight: 10 },
    ],
    uncommon: [
      { type: 'material', id: 'cristal_lector', name: 'Cristal de lector', icon: '🔮', qty: 1, weight: 8 },
      { type: 'gold', amount: [20, 50], weight: 6 },
    ],
    rare: [
      { type: 'equipment', slot: 'armor', name: 'Manto de Cicatriz', icon: '🧥', stat: 'vit', bonus: [4, 7], quality: 'rare', weight: 2 },
    ],
  },

  // Zonas genéricas (fallback)
  default: {
    common: [
      { type: 'material', id: 'mineral_hierro', name: 'Mineral de hierro', icon: '⛏️', qty: [1, 2], weight: 20 },
      { type: 'consumable', id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 25, qty: 1, weight: 12 },
    ],
    uncommon: [
      { type: 'gold', amount: [5, 15], weight: 10 },
      { type: 'material', id: 'cuero_grueso', name: 'Cuero grueso', icon: '🟫', qty: 1, weight: 8 },
    ],
    rare: [
      { type: 'material', id: 'piedra_preciosa', name: 'Piedra preciosa', icon: '💎', qty: 1, weight: 3 },
      { type: 'equipment', slot: 'armor', name: 'Armadura viajera', icon: '🛡️', stat: 'vit', bonus: [2, 3], quality: 'uncommon', weight: 2 },
    ],
  },
};

/**
 * Tablas de botín por tipo/nombre de enemigo.
 */
export const ENEMY_LOOT = {
  'Lobo hambriento': {
    common: [
      { type: 'material', id: 'piel_lobo', name: 'Piel de lobo', icon: '🐺', qty: [1, 2], weight: 20 },
      { type: 'material', id: 'colmillo_afilado', name: 'Colmillo afilado', icon: '🦷', qty: [1, 2], weight: 15 },
    ],
    uncommon: [
      { type: 'consumable', id: 'carne_lobo', name: 'Carne de lobo', icon: '🍖', effect: 'heal', value: 20, qty: 1, weight: 6 },
    ],
    rare: [
      { type: 'material', id: 'garra_alfa', name: 'Garra de alfa', icon: '🐾', qty: 1, weight: 2 },
    ],
  },
  'Jabalí': {
    common: [
      { type: 'material', id: 'colmillo_afilado', name: 'Colmillo afilado', icon: '🦷', qty: [1, 2], weight: 18 },
      { type: 'material', id: 'cuero_grueso', name: 'Cuero grueso', icon: '🟫', qty: 1, weight: 12 },
    ],
    uncommon: [
      { type: 'consumable', id: 'carne_jabali', name: 'Carne de jabalí', icon: '🥩', effect: 'heal', value: 35, qty: 1, weight: 5 },
    ],
  },
  'Esqueleto': {
    common: [
      { type: 'material', id: 'hueso_antiguo', name: 'Hueso antiguo', icon: '🦴', qty: [1, 3], weight: 20 },
    ],
    uncommon: [
      { type: 'gold', amount: [5, 12], weight: 8 },
    ],
    rare: [
      { type: 'material', id: 'esencia_arcana', name: 'Esencia arcana', icon: '✨', qty: 1, weight: 3 },
    ],
  },
  'Cazador de Cicatrices': {
    common: [
      { type: 'material', id: 'cuero_grueso', name: 'Cuero grueso', icon: '🟫', qty: [1, 2], weight: 18 },
      { type: 'gold', amount: [8, 18], weight: 12 },
    ],
    uncommon: [
      { type: 'material', id: 'cuchilla_cazador', name: 'Cuchilla de cazador', icon: '🗡️', qty: 1, weight: 8 },
    ],
    rare: [
      { type: 'equipment', slot: 'weapon', name: 'Sable de Cazador', icon: '⚔️', stat: 'str', bonus: [4, 7], quality: 'rare', weight: 2 },
    ],
  },
  'Sombra Maldita': {
    common: [
      { type: 'material', id: 'esencia_sombría', name: 'Esencia sombría', icon: '🌑', qty: [1, 2], weight: 20 },
    ],
    uncommon: [
      { type: 'material', id: 'runa_oscura', name: 'Runa oscura', icon: '🌑', qty: 1, weight: 8 },
      { type: 'gold', amount: [10, 25], weight: 6 },
    ],
    rare: [
      { type: 'material', id: 'fragmento_maldicion', name: 'Fragmento de maldición', icon: '💀', qty: 1, weight: 3 },
    ],
  },
  default: {
    common: [
      { type: 'gold', amount: [1, 8], weight: 15 },
    ],
    uncommon: [
      { type: 'material', id: 'mineral_hierro', name: 'Mineral de hierro', icon: '⛏️', qty: 1, weight: 8 },
    ],
  },
};

/**
 * Tablas de cofre por zona/dificultad.
 */
export const CHEST_LOOT = {
  default: {
    common: [
      { type: 'gold', amount: [10, 30], weight: 20 },
      { type: 'consumable', id: 'pocion_hp', name: 'Poción de Vida', icon: '🧪', effect: 'heal', value: 40, qty: [1, 2], weight: 15 },
    ],
    uncommon: [
      { type: 'material', id: 'piedra_preciosa', name: 'Piedra preciosa', icon: '💎', qty: [1, 2], weight: 8 },
      { type: 'consumable', id: 'pocion_mp', name: 'Poción de Maná', icon: '💙', effect: 'mp', value: 30, qty: 1, weight: 8 },
    ],
    rare: [
      { type: 'equipment', slot: 'accessory', name: 'Anillo viajero', icon: '💍', stat: 'mag', bonus: [2, 5], quality: 'rare', weight: 3 },
      { type: 'equipment', slot: 'weapon', name: 'Espada curtida', icon: '⚔️', stat: 'str', bonus: [3, 6], quality: 'rare', weight: 2 },
    ],
  },
};

function roll(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickWeighted(pool) {
  const total = pool.reduce((s, e) => s + (e.weight || 1), 0);
  let r = Math.random() * total;
  for (const e of pool) {
    r -= (e.weight || 1);
    if (r <= 0) return e;
  }
  return pool[pool.length - 1];
}

function buildItem(entry) {
  if (entry.type === 'gold') {
    return { type: 'gold', amount: roll(entry.amount[0], entry.amount[1]) };
  }
  if (entry.type === 'material') {
    return {
      type: 'material',
      item: {
        id: `${entry.id}_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,
        name: entry.name,
        icon: entry.icon,
        qty: Array.isArray(entry.qty) ? roll(entry.qty[0], entry.qty[1]) : (entry.qty || 1),
      },
    };
  }
  if (entry.type === 'consumable') {
    return {
      type: 'consumable',
      item: {
        id: entry.id,
        name: entry.name,
        icon: entry.icon,
        effect: entry.effect,
        value: entry.value,
        qty: Array.isArray(entry.qty) ? roll(entry.qty[0], entry.qty[1]) : (entry.qty || 1),
      },
    };
  }
  if (entry.type === 'equipment') {
    const quality = entry.quality || 'common';
    const qMap = { common:'#aaaaaa', uncommon:'#2ecc71', rare:'#3498db', epic:'#9b59b6', legendary:'#f1c40f' };
    const qLabelMap = { common:'Común', uncommon:'Poco común', rare:'Raro', epic:'Épico', legendary:'Legendario' };
    const bonus = Array.isArray(entry.bonus) ? roll(entry.bonus[0], entry.bonus[1]) : entry.bonus;
    return {
      type: 'equipment',
      item: {
        id: `eq_${Date.now()}_${Math.random().toString(36).slice(2,5)}`,
        name: entry.name,
        icon: entry.icon,
        slot: entry.slot,
        stat: entry.stat,
        bonus,
        quality,
        qColor: qMap[quality],
        qLabel: qLabelMap[quality],
        desc: entry.desc || 'Equipo encontrado en el mundo.',
      },
    };
  }
  return null;
}

/**
 * Tira botín de una tabla compuesta.
 * @param {object} table
 * @param {number} rolls número de tiradas
 * @param {number} luckBonus 0-1 mejora la rareza
 * @returns {object[]} resultados con type y item/amount
 */
export function rollLootTable(table, rolls = 1, luckBonus = 0) {
  if (!table) return [];
  const results = [];
  for (let i = 0; i < rolls; i++) {
    const rarityRoll = Math.random() + luckBonus;
    let pool = table.common || [];
    if (rarityRoll > 0.92 && table.rare?.length) pool = table.rare;
    else if (rarityRoll > 0.75 && table.uncommon?.length) pool = table.uncommon;

    const entry = pickWeighted(pool);
    const built = buildItem(entry);
    if (built) results.push(built);
  }
  return results;
}

/**
 * Devuelve la tabla de botín para una zona.
 * @param {string} zoneId
 * @returns {object}
 */
export function getZoneLootTable(zoneId) {
  return ZONE_LOOT[zoneId] || ZONE_LOOT.default;
}

/**
 * Devuelve la tabla de botín para un enemigo.
 * @param {string} enemyName
 * @returns {object}
 */
export function getEnemyLootTable(enemyName) {
  return ENEMY_LOOT[enemyName] || ENEMY_LOOT.default;
}

/**
 * Devuelve la tabla de cofre.
 * @param {string} [key]
 * @returns {object}
 */
export function getChestLootTable(key = 'default') {
  return CHEST_LOOT[key] || CHEST_LOOT.default;
}

/**
 * Tira botín combinado para una victoria de combate.
 * @param {string} zoneId
 * @param {string} enemyName
 * @param {boolean} isBoss
 * @returns {object[]}
 */
export function rollCombatLoot(zoneId, enemyName, isBoss = false) {
  const zoneTable = getZoneLootTable(zoneId);
  const enemyTable = getEnemyLootTable(enemyName);
  const rolls = isBoss ? 3 : 1;
  const luck = isBoss ? 0.15 : 0;

  return [
    ...rollLootTable(zoneTable, rolls, luck),
    ...rollLootTable(enemyTable, 1, luck),
  ];
}
