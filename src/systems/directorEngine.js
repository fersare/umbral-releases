// ═══════════════════════════════════════════════════════════
// DirectorEngine — Fase 3C
// ═══════════════════════════════════════════════════════════
//
// Sistema que da poder a la IA directora para ofrecer misiones
// secundarias dinámicas y aplicar consecuencias mecánicas reales
// sobre el mundo, facciones, NPCs y economía.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { showNotif } from '../ui/notifications.js';
import { initQuests } from '../controllers/questController.js';
import { changeReputation, getPriceMultiplier, setPriceMultiplier } from '../controllers/economyController.js';
import { addOrUpdateNPC, getNPC } from '../controllers/partyController.js';
import { recordWorldEvent } from '../controllers/worldMemoryController.js';

// ═══════════════════════════════════════════════════════════
// MISIONES DE LA IA DIRECTORA
// ═══════════════════════════════════════════════════════════

let pendingDirectorQuest = null;

export function getPendingDirectorQuest() {
  return pendingDirectorQuest;
}

export function clearPendingDirectorQuest() {
  pendingDirectorQuest = null;
}

/**
 * Recibe una propuesta de misión de la IA y la guarda pendiente.
 * @param {object} questData
 */
export function offerDirectorQuest(questData) {
  if (!questData || !questData.id || !questData.title || !questData.type) return null;
  pendingDirectorQuest = questData;
  return pendingDirectorQuest;
}

/**
 * Convierte una propuesta de directora en misión activa.
 * @param {object} [questData]
 * @returns {{ok:boolean, reason?:string, quest?:object}}
 */
export function acceptDirectorQuest(questData = pendingDirectorQuest) {
  if (!questData) return { ok: false, reason: 'No hay misión pendiente.' };

  initQuests();
  const maxSecondary = 5;
  if (G.quests.secondary.length >= maxSecondary) {
    return { ok: false, reason: 'Tienes demasiadas misiones secundarias activas.' };
  }

  const quest = buildDirectorQuest(questData);
  G.quests.secondary.push(quest);
  pendingDirectorQuest = null;
  showNotif(`📜 Misión aceptada: ${quest.title}`, 'info');
  return { ok: true, quest };
}

/**
 * Rechaza la misión pendiente.
 */
export function declineDirectorQuest() {
  if (!pendingDirectorQuest) return { ok: false, reason: 'No hay misión pendiente.' };
  const title = pendingDirectorQuest.title;
  pendingDirectorQuest = null;
  showNotif(`📜 Misión rechazada: ${title}`, 'system');
  return { ok: true };
}

function buildDirectorQuest(data) {
  const baseReward = estimateReward(data.urgency, data.type);
  return {
    id: `director_${data.id}_${Date.now()}`,
    templateId: null,
    type: data.type === 'custom' ? 'investigate' : data.type,
    title: data.title,
    desc: `${data.hook}\n\n${data.targetDesc || ''}${data.conditionDescription ? '\nCondición: ' + data.conditionDescription : ''}`,
    target: {
      ...(data.targetZone ? { zoneId: data.targetZone } : {}),
      ...(data.targetNPC ? { npcName: data.targetNPC } : {}),
      ...(data.suggestedSteps ? { steps: data.suggestedSteps } : {}),
    },
    progress: 0,
    completed: false,
    failed: false,
    rewards: baseReward,
    giver: 'IA directora',
    factionId: null,
    acceptedAt: { day: G.time?.day ?? 1 },
    source: 'director',
    directorId: data.id,
  };
}

function estimateReward(urgency, type) {
  const mult = { baja: 0.6, media: 1, alta: 1.4, urgente: 2 }[urgency] || 1;
  const base = { hunt: 80, gather: 60, escort: 70, explore: 50, investigate: 60, bounty: 120, custom: 50 }[type] || 50;
  const xp = { hunt: 40, gather: 30, escort: 35, explore: 25, investigate: 35, bounty: 70, custom: 25 }[type] || 25;
  return {
    gold: Math.round(base * mult),
    xp: Math.round(xp * mult),
    reputation: Math.round(5 * mult),
  };
}

// ═══════════════════════════════════════════════════════════
// MOTOR DE CONSECUENCIAS
// ═══════════════════════════════════════════════════════════

/**
 * Aplica un array de consecuencias y devuelve un resumen.
 * @param {Array<object>} consequences
 * @returns {Array<string>} mensajes de resumen
 */
export function applyConsequences(consequences) {
  if (!Array.isArray(consequences)) return [];
  const summary = [];

  for (const c of consequences) {
    if (!c || !c.type) continue;
    try {
      const msg = applyConsequence(c);
      if (msg) summary.push(msg);
    } catch (err) {
      console.error('[applyConsequence]', c, err);
    }
  }

  if (summary.length) {
    showNotif('🌐 El mundo ha cambiado', 'system');
  }
  return summary;
}

function applyConsequence(c) {
  switch (c.type) {
    case 'reputation': {
      if (!c.target) return null;
      const delta = c.delta || 0;
      const result = changeReputation(c.target, delta);
      return `Reputación con ${result.factionName || c.target}: ${delta > 0 ? '+' : ''}${delta}`;
    }

    case 'zone': {
      if (!c.target) return null;
      initWorldState();
      const zone = G.worldState.zoneStatus[c.target] || {};
      if (c.value && typeof c.value === 'string') zone.status = c.value;
      if (typeof c.delta === 'number') zone.danger = clamp((zone.danger || 0) + c.delta, 0, 10);
      G.worldState.zoneStatus[c.target] = zone;
      return `Zona ${c.target}: ${c.value || (c.delta ? `peligro ${c.delta > 0 ? '+' : ''}${c.delta}` : 'actualizada')}`;
    }

    case 'npc': {
      if (!c.target) return null;
      const npc = getNPC(c.target);
      if (!npc) {
        addOrUpdateNPC({ name: c.target, relation: c.delta || 0, status: c.value === false ? 'dead' : 'alive' });
      } else {
        if (typeof c.delta === 'number') npc.relation = clamp((npc.relation || 0) + c.delta, -100, 100);
        if (c.value === false) npc.status = 'dead';
        if (c.value === true) npc.status = 'alive';
        addOrUpdateNPC(npc);
      }
      return `${c.target}: ${c.delta ? `disposición ${c.delta > 0 ? '+' : ''}${c.delta}` : (c.value === false ? 'muerto' : 'actualizado')}`;
    }

    case 'flag': {
      if (!c.target) return null;
      if (!Array.isArray(G.worldFlags)) G.worldFlags = [];
      const idx = G.worldFlags.indexOf(c.target);
      if (c.value === false) {
        if (idx !== -1) G.worldFlags.splice(idx, 1);
      } else {
        if (idx === -1) G.worldFlags.push(c.target);
      }
      return `Flag ${c.target}: ${c.value === false ? 'desactivado' : 'activado'}`;
    }

    case 'economy': {
      if (!c.target) return null;
      const current = getPriceMultiplier(c.target);
      const next = clamp(current + (c.delta || 0), 0.5, 3);
      setPriceMultiplier(c.target, next);
      return `Precios en ${c.target}: ×${next.toFixed(2)}`;
    }

    case 'relationship': {
      if (!c.target) return null;
      const romance = (G.romance || []).find(r => r.name === c.target);
      if (romance && typeof c.delta === 'number') {
        romance.affection = clamp((romance.affection || 0) + c.delta, 0, 100);
      }
      return `Relación con ${c.target}: ${c.delta > 0 ? '+' : ''}${c.delta}`;
    }

    case 'world': {
      if (!c.target) return null;
      recordWorldEvent({
        id: c.target,
        type: 'director_consequence',
        title: c.reason || 'Evento del director',
        desc: c.reason || '',
        storyId: G.storyId,
      });
      return `Evento mundial registrado: ${c.reason || c.target}`;
    }

    case 'custom': {
      return c.reason || null;
    }

    default:
      return null;
  }
}

function initWorldState() {
  if (!G.worldState) G.worldState = {};
  if (!G.worldState.zoneStatus || typeof G.worldState.zoneStatus !== 'object') {
    G.worldState.zoneStatus = {};
  }
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
