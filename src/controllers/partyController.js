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
import { showNotif, flash } from '../ui/notifications.js';
import { Music } from '../systems/audio.js';
import { addSystem } from '../app.js';

/**
 * Añade o actualiza un NPC conocido.
 * @param {object} npcData
 */
export function addOrUpdateNPC(npcData) {
  if (!npcData || !npcData.name) return;
  const existing = G.npcs.find(n => n.name.toLowerCase() === npcData.name.toLowerCase());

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
    }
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
      <div class="npc-avatar" style="${n.status==='dead' ? 'filter:grayscale(1)' : ''}">${n.avatar}</div>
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
          <span class="romance-avatar">${r.avatar}</span>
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
    (n.relation === 'ally' || n.relation === 'partner' || n.affinity >= 65) &&
    n.name && n.name.length > 0
  );
}
