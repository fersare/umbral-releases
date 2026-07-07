// ═══════════════════════════════════════════════════════════
// PartyController
// ═══════════════════════════════════════════════════════════
//
// Gestión de NPCs, romance, familia y aliados de party.
// Centraliza todo lo relacionado con personajes que acompañan o
// interactúan con el jugador.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { ROMANCE_STAGES } from '../data/world.js';
import { ALLY_ORDERS } from '../data/combat.js';
import { showNotif, flash, showToast } from '../ui/notifications.js';
import { renderAvatar } from '../ui/avatarRenderer.js';
import { Music } from '../systems/audio.js';
import { addSystem } from '../app.js';
import { markNpcDead } from './worldMemoryController.js';
import { getPartyCapacity } from './housingController.js';
import { refreshPartySynergy, refreshCompatibility, describePartySynergy } from '../systems/partySynergy.js';

/**
 * Añade o actualiza un NPC conocido.
 * @param {object} npcData
 */
export function getNPC(name) {
  if (!name) return null;
  return G.npcs.find(n => n.name.toLowerCase() === name.toLowerCase()) || null;
}

// ═══════════════════════════════════════════════════════════
// RECLUTAMIENTO POR ETAPAS — Fase 5D
// ═══════════════════════════════════════════════════════════

export const RECRUIT_STAGES = [
  { id: 'unknown',    label: 'Desconocido',    minAff: -100 },
  { id: 'known',      label: 'Conocido',       minAff: 0 },
  { id: 'interested', label: 'Interesado',     minAff: 10 },
  { id: 'tested',     label: 'Probado',        minAff: 25 },
  { id: 'provisional',label: 'Provisional',    minAff: 50 },
  { id: 'permanent',  label: 'Permanente',     minAff: 75 },
];

const STAGE_LOYALTY = {
  met: 5,
  dialogue: 3,
  gift: 8,
  quest: 15,
  battle: 10,
  intimate: 25,
};

function ensureRecruitFields(npc) {
  if (!npc.recruitStage) npc.recruitStage = 'unknown';
  if (npc.relation === 'ally' && stageIndex(npc.recruitStage) < 3) {
    npc.recruitStage = 'interested';
  }
  if (typeof npc.loyalty !== 'number') npc.loyalty = 0;
  if (!npc.defaultOrder || !ALLY_ORDERS[npc.defaultOrder]) npc.defaultOrder = 'balanced';
  if (!['active','camp'].includes(npc.partyLocation)) npc.partyLocation = 'camp';
}

function stageIndex(stageId) {
  return RECRUIT_STAGES.findIndex(s => s.id === stageId);
}

function canAdvanceStage(npc, eventType) {
  const idx = stageIndex(npc.recruitStage);
  if (idx >= RECRUIT_STAGES.length - 1) return false;

  const next = RECRUIT_STAGES[idx + 1];
  if ((npc.affinity || 0) < next.minAff) return false;

  switch (npc.recruitStage) {
    case 'unknown':
      return ['met','dialogue','quest','gift','battle'].includes(eventType);
    case 'known':
      return ['dialogue','quest','gift','intimate','battle'].includes(eventType);
    case 'interested':
      return ['quest','battle','gift'].includes(eventType);
    case 'tested':
      return ['quest','battle','intimate'].includes(eventType);
    case 'provisional':
      return ['quest','battle','intimate'].includes(eventType);
    default:
      return false;
  }
}

/**
 * Avanza un NPC en el proceso de reclutamiento.
 * @param {string} npcName
 * @param {{type:string, value?:number}} event
 */
export function recruitStageAdvance(npcName, event) {
  if (!npcName || !event || !event.type) return { ok: false, reason: 'Datos insuficientes.' };

  let npc = getNPC(npcName);
  if (!npc) {
    // Primer encuentro: crear como conocido
    addOrUpdateNPC({ name: npcName, relation: 'neutral', recruitStage: 'known', lastInteraction: 'Primer encuentro' });
    npc = getNPC(npcName);
  }
  ensureRecruitFields(npc);

  // Sumar lealtad
  const loyaltyGain = event.value || STAGE_LOYALTY[event.type] || 3;
  npc.loyalty = Math.min(100, (npc.loyalty || 0) + loyaltyGain);

  const oldStage = npc.recruitStage;
  if (canAdvanceStage(npc, event.type)) {
    const idx = stageIndex(npc.recruitStage);
    npc.recruitStage = RECRUIT_STAGES[idx + 1].id;
  }

  if (npc.recruitStage === 'permanent' && oldStage !== 'permanent') {
    const capacity = getPartyCapacity();
    const activeCount = G.npcs.filter(n => n.recruitStage === 'permanent' && n.partyLocation === 'active' && n.status === 'alive').length;
    if (activeCount < capacity) {
      npc.partyLocation = 'active';
      showNotif(`🛡️ ${npc.name} se ha unido a tu party.`, 'lvl');
      showToast('Aliado permanente', `${npc.name} se ha unido a tu party.`, { type: 'success', icon: '🛡️' });
      addSystem(`🛡️ ${npc.name} es ahora un aliado permanente.`);
      Music.sfx('levelup');
    } else {
      npc.partyLocation = 'camp';
      showNotif(`⛺ ${npc.name} es permanente pero espera en el campamento (party llena).`, 'system');
      showToast('Party llena', `${npc.name} espera en el campamento.`, { type: 'info', icon: '⛺' });
    }
  }

  if (npc.recruitStage !== oldStage) {
    const label = RECRUIT_STAGES.find(s => s.id === npc.recruitStage)?.label || npc.recruitStage;
    showNotif(`🤝 ${npc.name}: ${label}`, 'item');
  }

  refreshPartySynergy();
  refreshCompatibility();
  updatePartyUI();
  updateNPCUI();
  return { ok: true, npc };
}

/**
 * Cambia la ubicación de un aliado permanente entre activo y campamento.
 */
export function setAllyLocation(npcName, location) {
  const npc = getNPC(npcName);
  if (!npc || npc.recruitStage !== 'permanent') {
    return { ok: false, reason: 'Solo aliados permanentes pueden cambiar de ubicación.' };
  }
  if (location === 'active') {
    const capacity = getPartyCapacity();
    const activeCount = G.npcs.filter(n => n.recruitStage === 'permanent' && n.partyLocation === 'active' && n.status === 'alive').length;
    if (activeCount >= capacity) {
      return { ok: false, reason: 'Party llena. Mejora los barracones o deja a alguien en el campamento.' };
    }
  }
  npc.partyLocation = location;
  refreshPartySynergy();
  refreshCompatibility();
  updatePartyUI();
  return { ok: true };
}

/**
 * Cambia la orden por defecto de un aliado.
 */
export function setAllyDefaultOrder(npcName, orderId) {
  const npc = getNPC(npcName);
  if (!npc || !ALLY_ORDERS[orderId]) return { ok: false, reason: 'Aliado u orden inválidos.' };
  npc.defaultOrder = orderId;
  updatePartyUI();
  return { ok: true };
}

/**
 * Devuelve un resumen de la party.
 */
export function getPartySummary() {
  const permanent = G.npcs.filter(n => n.recruitStage === 'permanent' && n.status === 'alive');
  return {
    active: permanent.filter(n => n.partyLocation === 'active'),
    reserve: permanent.filter(n => n.partyLocation === 'camp'),
    capacity: getPartyCapacity(),
  };
}

/**
 * Descansa con la party en el campamento.
 * Aumenta lealtad de aliados permanentes y refresca sinergia.
 * @returns {{ok:boolean, rested:number}}
 */
export function restPartyAtCamp() {
  const permanent = G.npcs.filter(n => n.recruitStage === 'permanent' && (!n.status || n.status === 'alive'));
  let rested = 0;
  for (const npc of permanent) {
    npc.loyalty = Math.min(100, (npc.loyalty || 0) + 3);
    rested++;
  }
  refreshPartySynergy();
  refreshCompatibility();
  updatePartyUI();
  if (rested > 0) {
    showNotif(`⛺ Descansaste con ${rested} aliado${rested > 1 ? 's' : ''}. Lealtad +3.`, 'system');
  }
  return { ok: true, rested };
}

export function addOrUpdateNPC(npcData) {
  if (!npcData || !npcData.name) return;
  const existing = getNPC(npcData.name);

  if (existing) {
    if (npcData.avatar)  existing.avatar = npcData.avatar;
    if (npcData.role)    existing.role   = npcData.role;
    if (npcData.mood)    existing.mood   = npcData.mood;
    if (npcData.status)  existing.status = npcData.status; // 'alive'|'dead'|'missing'|'unknown'
    if (npcData.location) existing.location = npcData.location;

    if (npcData.relationChange) {
      const prev = existing.affinity;
      existing.affinity = Math.max(-100, Math.min(100, existing.affinity + npcData.relationChange));
      if (existing.affinity >= 40)  existing.relation = 'ally';
      else if (existing.affinity <= -40) existing.relation = 'hostile';
      else existing.relation = 'neutral';
      // Flash relation change notification
      if (npcData.relationChange >= 15) showNotif(`💕 ${existing.name} te aprecia más`, 'item');
      else if (npcData.relationChange <= -15) showNotif(`⚠ ${existing.name} te mira diferente`, 'system');
    }
    if (npcData.relation) existing.relation = npcData.relation;

    // Log interaction to memory (max 4 entries)
    if (npcData.lastInteraction) {
      if (!existing.memory) existing.memory = [];
      existing.memory.push({ turn: G.turn, text: npcData.lastInteraction });
      if (existing.memory.length > 4) existing.memory.shift();
    }

    // Mark death with drama
    if (npcData.status === 'dead' && existing.status !== 'dead') {
      showNotif(`💀 ${existing.name} ha muerto`, 'system');
      flash('red');
      existing.deathTurn = G.turn;
      markNpcDead(existing.name, G.storyId);
    }
    ensureRecruitFields(existing);
  } else {
    G.npcs.push({
      id:       'npc_' + Date.now(),
      name:     npcData.name,
      avatar:   npcData.avatar   || '👤',
      role:     npcData.role     || 'Desconocido',
      relation: npcData.relation || 'unknown',
      affinity: npcData.relationChange || 0,
      mood:     npcData.mood     || null,
      status:   npcData.status   || 'alive',
      location: npcData.location || null,
      memory:   npcData.lastInteraction
                  ? [{ turn: G.turn, text: npcData.lastInteraction }]
                  : [],
      metTurn:  G.turn,
      deathTurn: null,
      recruitStage: npcData.recruitStage || 'unknown',
      loyalty:  npcData.loyalty || 0,
      defaultOrder: npcData.defaultOrder || 'balanced',
      partyLocation: npcData.partyLocation || 'camp',
    });
    showNotif(`👤 Conociste a ${npcData.name}`, 'item');
  }
  updateNPCUI();
}

/**
 * Renderiza la lista de NPCs en la UI.
 */
export function updateNPCUI() {
  const list = document.getElementById('npc-list');
  if (!list) return;
  if (G.npcs.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.65rem;font-style:italic;padding:4px">No has conocido a nadie aún...</div>';
    updateRomanceUI();
    return;
  }

  const MOOD_ICONS = {
    feliz:'😊', triste:'😔', enojado:'😠', asustado:'😨',
    desconfiado:'🤨', agradecido:'🙏', herido:'🤕', neutro:'😐',
    enamorado:'😍', desesperado:'😰', resignado:'😶',
  };
  const RELATION_LABELS = {
    ally:    { icon:'♥', label:'Aliado',  color:'#44ff88' },
    hostile: { icon:'⚔', label:'Hostil',  color:'#ff4444' },
    neutral: { icon:'◈', label:'Neutral', color:'#aaaaaa' },
    unknown: { icon:'?', label:'???',     color:'#666666' },
  };
  const STATUS_STYLES = {
    dead:    { opacity:'0.45', badge:'💀 Muerto', color:'#884444' },
    missing: { opacity:'0.65', badge:'? Desaparecido', color:'#886644' },
    alive:   { opacity:'1',    badge:null, color:null },
    unknown: { opacity:'0.8',  badge:null, color:null },
  };

  // Sort: alive first, then by affinity desc
  const sorted = [...G.npcs].sort((a,b) => {
    const aAlive = (!a.status || a.status === 'alive') ? 0 : 1;
    const bAlive = (!b.status || b.status === 'alive') ? 0 : 1;
    if (aAlive !== bAlive) return aAlive - bAlive;
    return (b.affinity||0) - (a.affinity||0);
  });

  list.innerHTML = sorted.map(n => {
    const isPartner   = G.romance.partnerId && G.npcs.find(p=>p.id===G.romance.partnerId)?.name === n.name;
    const rel         = RELATION_LABELS[n.relation] || RELATION_LABELS.unknown;
    const statusStyle = STATUS_STYLES[n.status || 'alive'] || STATUS_STYLES.alive;
    const moodIcon    = n.mood ? (MOOD_ICONS[n.mood] || '') : '';
    const lastMem     = n.memory?.length ? n.memory[n.memory.length - 1] : null;
    const affinityPct = Math.round(((n.affinity || 0) + 100) / 2); // 0-100
    const affinityColor = n.affinity >= 40 ? '#44ff88' : n.affinity <= -40 ? '#ff4444' : '#aaaaaa';

    return `<div class="npc-entry" style="opacity:${statusStyle.opacity};${isPartner ? 'border-left-color:#ff6b8a' : ''}">
      <div class="npc-avatar" style="${n.status==='dead' ? 'filter:grayscale(1)' : ''}">${renderAvatar(n.name, { icon: n.avatar || '👤', size: 32, className: n.status === 'dead' ? 'grayscale' : '' })}</div>
      <div class="npc-info" style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:4px">
          <span class="npc-name">${n.name}${isPartner ? ' 💕' : ''}</span>
          ${moodIcon ? `<span style="font-size:0.7rem" title="${n.mood||''}">${moodIcon}</span>` : ''}
          ${statusStyle.badge ? `<span style="font-size:0.42rem;color:${statusStyle.color};font-family:'JetBrains Mono',monospace">${statusStyle.badge}</span>` : ''}
        </div>
        <div class="npc-role" style="font-size:0.52rem">${n.role}${n.location ? ` · ${n.location}` : ''}</div>
        ${lastMem ? `<div style="font-size:0.48rem;color:var(--text3);font-style:italic;margin-top:2px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${lastMem.text}">"${lastMem.text}"</div>` : ''}
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;min-width:52px">
        <div style="font-size:0.55rem;color:${rel.color};font-family:'JetBrains Mono',monospace">${rel.icon} ${rel.label}</div>
        <div style="width:44px;height:3px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden">
          <div style="height:100%;width:${affinityPct}%;background:${affinityColor};transition:width 0.5s"></div>
        </div>
      </div>
    </div>`;
  }).join('');

  updateRomanceUI();
}

/**
 * Añade o actualiza un interés romántico.
 * @param {object} data
 */
export function addOrUpdateRomance(data) {
  if (!data || !data.name) return;
  let r = G.romance.find(x => x.name.toLowerCase() === data.name.toLowerCase());
  if (r) {
    if (data.affectionChange) {
      r.affection = Math.max(0, Math.min(100, r.affection + data.affectionChange));
    }
    if (data.milestone && !r.milestones.includes(data.milestone)) {
      r.milestones.push(data.milestone);
      showNotif(`💕 ${data.milestone}`, 'item');
      flash('gold');
    }
    if (data.petName) r.petName = data.petName;
    // Update stage
    const oldStage = r.stage;
    for (let i = ROMANCE_STAGES.length - 1; i >= 0; i--) {
      if (r.affection >= ROMANCE_STAGES[i].minAff) { r.stage = ROMANCE_STAGES[i].id; break; }
    }
    if (r.stage !== oldStage) {
      const stageLabel = ROMANCE_STAGES.find(s => s.id === r.stage)?.label || r.stage;
      showNotif(`💗 Relación con ${r.name}: ${stageLabel}`, 'lvl');
      addSystem(`💕 Tu relación con ${r.name} ha avanzado: ${stageLabel}`);
      Music.sfx('levelup');
    }
    // Marriage
    if (data.married && !G.married) {
      G.married = true;
      G.spouseName = r.name;
      r.stage = 'married';
      r.affection = Math.max(r.affection, 95);
      showNotif(`💍 ¡Te has casado con ${r.name}!`, 'lvl');
      addSystem(`💍 La unión se ha sellado. ${r.name} y tú estáis unidos ante Valdris.`);
      Music.sfx('levelup'); flash('gold');
    }
  } else {
    const newR = {
      name: data.name,
      avatar: data.avatar || '💜',
      affection: data.affectionChange || 5,
      stage: 'stranger',
      milestones: data.milestone ? [data.milestone] : [],
      petName: data.petName || null,
    };
    for (let i = ROMANCE_STAGES.length - 1; i >= 0; i--) {
      if (newR.affection >= ROMANCE_STAGES[i].minAff) { newR.stage = ROMANCE_STAGES[i].id; break; }
    }
    G.romance.push(newR);
    showNotif(`💕 Has conocido a ${data.name}...`, 'item');
  }
  updateRomanceUI();
}

/**
 * Añade un miembro a la familia.
 * @param {object} data
 */
export function addFamilyMember(data) {
  if (!data || !data.name) return;
  if (G.family.find(f => f.name === data.name)) return;
  G.family.push({
    name: data.name,
    avatar: data.avatar || (data.role === 'hijo' ? '👦' : '👧'),
    role: data.role || 'hijo',
    age: data.age || 0,
    trait: data.trait || 'Curioso/a',
  });
  showNotif(`👶 ¡${data.name} ha nacido!`, 'lvl');
  addSystem(`✦ Un nuevo miembro se une a tu familia: ${data.name}`);
  Music.sfx('levelup'); flash('gold');
  updateRomanceUI();
}

/**
 * Renderiza la UI de romance y familia.
 */
export function updateRomanceUI() {
  const list = document.getElementById('romance-list');
  if (G.romance.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.65rem;font-style:italic;padding:4px">Nadie ha cautivado tu corazón...</div>';
  } else {
    list.innerHTML = G.romance.map(r => {
      const stageInfo = ROMANCE_STAGES.find(s => s.id === r.stage) || ROMANCE_STAGES[0];
      const hearts = Array.from({length:5}, (_,i) =>
        `<span class="romance-heart ${i < stageInfo.hearts ? 'filled' : 'empty'}">${i < stageInfo.hearts ? '♥' : '♡'}</span>`
      ).join('');
      return `<div class="romance-card">
        <div class="romance-header">
          <span class="romance-avatar">${renderAvatar(r.name, { icon: r.avatar || '💜', size: 32 })}</span>
          <span class="romance-name">${r.name}${r.petName ? ` (${r.petName})` : ''}</span>
          <span class="romance-stage ${r.stage}">${stageInfo.label}</span>
        </div>
        <div class="romance-hearts">${hearts}</div>
        ${r.milestones.length ? `<div class="romance-milestone">✦ ${r.milestones[r.milestones.length-1]}</div>` : ''}
        <div class="romance-details">Afinidad: ${r.affection}/100</div>
      </div>`;
    }).join('');
  }

  // Family section
  const famSection = document.getElementById('family-section-sidebar');
  if (G.family.length > 0 || G.married) {
    let html = '<div class="family-section"><div class="family-title">👨‍👩‍👧‍👦 Familia</div>';
    if (G.spouseName) {
      const spouse = G.romance.find(r => r.name === G.spouseName);
      html += `<div class="family-member"><span class="family-member-icon">💍</span>${G.spouseName}</div>`;
    }
    G.family.forEach(f => {
      html += `<div class="family-member"><span class="family-member-icon">${f.avatar}</span>${f.name} (${f.role}, ${f.age} años) — ${f.trait}</div>`;
    });
    html += '</div>';
    famSection.innerHTML = html;
  } else {
    famSection.innerHTML = '';
  }
}

/**
 * Devuelve los aliados activos del jugador.
 * @returns {object[]}
 */
export function getActiveAllies() {
  return G.npcs.filter(n =>
    n.recruitStage === 'permanent' &&
    n.partyLocation === 'active' &&
    (!n.status || n.status === 'alive') &&
    n.name && n.name.length > 0
  );
}

/**
 * Renderiza el panel de party.
 */
export function updatePartyUI() {
  const list = document.getElementById('party-list');
  const reserveSection = document.getElementById('party-reserve-section');
  const reserveList = document.getElementById('party-reserve-list');
  const badge = document.getElementById('party-capacity-badge');
  if (!list) return;

  const summary = getPartySummary();
  if (badge) badge.textContent = `${summary.active.length}/${summary.capacity}`;

  if (summary.active.length === 0 && summary.reserve.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.65rem;font-style:italic;padding:4px">No tienes aliados permanentes...</div>';
    if (reserveSection) reserveSection.style.display = 'none';
    return;
  }

  const renderAlly = (npc, isReserve) => `
    <div class="party-ally-row ${isReserve ? 'reserve' : ''}">
      <div class="party-ally-avatar">${renderAvatar(npc.name, { icon: npc.avatar || '👤', size: 28 })}</div>
      <div class="party-ally-info">
        <div class="party-ally-name">${npc.name}${npc.status === 'injured' ? ' 🤕' : ''}</div>
        <div class="party-ally-role">${npc.role || 'Aliado'} · Lealtad ${npc.loyalty || 0}%</div>
      </div>
      <div class="party-ally-actions">
        <select class="party-order-select" onchange="window.setAllyDefaultOrderUI('${npc.name}', this.value)" title="Orden por defecto">
          ${Object.values(ALLY_ORDERS).map(o => `
            <option value="${o.id}" ${(npc.defaultOrder || 'balanced') === o.id ? 'selected' : ''}>${o.icon} ${o.name}</option>
          `).join('')}
        </select>
        <button class="btn small" onclick="window.toggleAllyLocationUI('${npc.name}')">${isReserve ? 'Llamar' : 'Dejar'}</button>
      </div>
    </div>
  `;

  list.innerHTML = summary.active.map(npc => renderAlly(npc, false)).join('');

  if (reserveSection && reserveList) {
    if (summary.reserve.length > 0) {
      reserveSection.style.display = 'block';
      reserveList.innerHTML = summary.reserve.map(npc => renderAlly(npc, true)).join('');
    } else {
      reserveSection.style.display = 'none';
    }
  }

  const synergy = refreshPartySynergy();
  refreshCompatibility();
  if (summary.active.length > 0) {
    const synergyLine = document.createElement('div');
    synergyLine.style.cssText = 'margin-top:6px;font-size:0.55rem;color:var(--text3);font-family:"JetBrains Mono",monospace';
    synergyLine.textContent = describePartySynergy();
    list.appendChild(synergyLine);
  }
}
