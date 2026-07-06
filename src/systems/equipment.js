import { G } from '../state.js';

export function applyEquipEffects() {
  // Reset any previous equipment-driven statuses
  // Effects are read dynamically in combat — no permanent stat change needed here
  // Just trigger visual if legendary
  const hasLegendary = ['weapon','armor','accessory'].some(s => G.equipment[s]?.quality === 'legendary');
  const equipBadge = document.getElementById('equip-legendary-badge');
  if (equipBadge) equipBadge.style.display = hasLegendary ? 'block' : 'none';
}

export function getEquipBonuses() {
  const bonuses = { str: 0, mag: 0, agi: 0, vit: 0 };
  ['weapon','armor','accessory'].forEach(slot => {
    const eq = G.equipment[slot];
    if (!eq) return;
    if (eq.stat && bonuses[eq.stat] !== undefined) bonuses[eq.stat] += eq.bonus;
  });
  return bonuses;
}

export function getEquipEffects() {
  const fx = { critBonus:0, mpRegen:0, hpRegen:0, dmgReduction:0, xpBonus:0 };
  ['weapon','armor','accessory'].forEach(slot => {
    const eq = G.equipment[slot];
    if (!eq?.effect) return;
    const { type, value } = eq.effect;
    if (type === 'crit')         fx.critBonus    += value;
    else if (type === 'mp_regen') fx.mpRegen     += value;
    else if (type === 'hp_regen') fx.hpRegen     += value;
    else if (type === 'damage_reduction') fx.dmgReduction += value;
    else if (type === 'xp_bonus') fx.xpBonus    += value;
  });
  return fx;
}
