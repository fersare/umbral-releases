// ═══════════════════════════════════════════════════════════
// QuestController
// ═══════════════════════════════════════════════════════════
//
// Controlador de misiones: aceptar, progresar, completar y fallar.
// Conecta actividades, combate y exploración con recompensas.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { getQuestTemplate, QUEST_TYPES } from '../data/quests.js';
import { showNotif } from '../ui/notifications.js';
import { scaleQuestRewards, changeReputation } from './economyController.js';
import { setQuestDeadline } from '../systems/worldCalendar.js';
import { recruitStageAdvance } from './partyController.js';
import { addGuildRankPoints } from '../systems/guildRankSystem.js';

/**
 * Inicializa el estado de misiones si es necesario.
 */
export function initQuests() {
  if (!G.quests || typeof G.quests !== 'object') {
    G.quests = { main: null, secondary: [], completed: [], failed: [] };
  }
  if (!Array.isArray(G.quests.secondary)) G.quests.secondary = [];
  if (!Array.isArray(G.quests.completed)) G.quests.completed = [];
  if (!Array.isArray(G.quests.failed)) G.quests.failed = [];
}

function allQuests() {
  initQuests();
  const quests = [...G.quests.secondary];
  if (G.quests.main) quests.push(G.quests.main);
  return quests;
}

function findActiveQuest(questId) {
  return allQuests().find(q => q.id === questId);
}

/**
 * Genera una instancia de misión a partir de una plantilla.
 * @param {string} templateId
 * @returns {object|null}
 */
export function generateQuest(templateId) {
  const template = getQuestTemplate(templateId);
  if (!template) return null;

  return {
    id: `${template.id}_${Date.now()}`,
    templateId: template.id,
    type: template.type,
    title: template.title,
    desc: template.desc,
    target: { ...template.target },
    progress: 0,
    completed: false,
    failed: false,
    rewards: { ...template.rewards },
    giver: template.giver,
    factionId: template.factionId || null,
    acceptedAt: { day: G.time?.day ?? 1 },
  };
}

/**
 * Acepta una misión.
 * @param {string} templateId
 * @returns {{ok:boolean, reason?:string, quest?:object}}
 */
export function acceptQuest(templateId) {
  initQuests();
  const quest = generateQuest(templateId);
  if (!quest) return { ok: false, reason: 'Plantilla de misión no encontrada.' };

  const maxSecondary = 5;
  if (G.quests.secondary.length >= maxSecondary) {
    return { ok: false, reason: 'Tienes demasiadas misiones secundarias activas.' };
  }

  // Plazo por defecto según tipo y urgencia
  const deadlineDays = { hunt: 8, gather: 10, escort: 6, explore: 12, investigate: 14, bounty: 9 }[quest.type] || 10;
  setQuestDeadline(quest, deadlineDays);

  G.quests.secondary.push(quest);
  showNotif(`📜 Misión aceptada: ${quest.title}`, 'info');
  return { ok: true, quest };
}

/**
 * Abandona una misión activa.
 * @param {string} questId
 * @returns {{ok:boolean, reason?:string}}
 */
export function abandonQuest(questId) {
  initQuests();
  const idx = G.quests.secondary.findIndex(q => q.id === questId);
  if (idx === -1) return { ok: false, reason: 'Misión no encontrada.' };

  const quest = G.quests.secondary[idx];
  quest.failed = true;
  G.quests.failed.push(quest);
  G.quests.secondary.splice(idx, 1);
  showNotif(`📜 Misión abandonada: ${quest.title}`, 'system');
  return { ok: true };
}

/**
 * Reporta progreso en misiones de caza.
 * @param {string} enemyName
 */
export function reportKill(enemyName) {
  for (const quest of allQuests()) {
    if (quest.completed || quest.failed) continue;
    if (quest.type === 'hunt' && quest.target.enemyName === enemyName) {
      quest.progress = Math.min(quest.target.count, quest.progress + 1);
      checkCompletion(quest);
    }
    if (quest.type === 'bounty' && quest.target.enemyName === enemyName) {
      quest.progress = Math.min(quest.target.count, quest.progress + 1);
      checkCompletion(quest);
    }
  }
}

/**
 * Reporta progreso en misiones de recolección.
 * @param {string} itemId
 * @param {number} qty
 */
export function reportGather(itemId, qty = 1) {
  for (const quest of allQuests()) {
    if (quest.completed || quest.failed) continue;
    if (quest.type === 'gather' && quest.target.itemId === itemId) {
      quest.progress = Math.min(quest.target.count, quest.progress + qty);
      checkCompletion(quest);
    }
  }
}

/**
 * Reporta progreso en misiones de exploración.
 * @param {string} zoneType
 */
export function reportExplore(zoneType) {
  for (const quest of allQuests()) {
    if (quest.completed || quest.failed) continue;
    if (quest.type === 'explore' && quest.target.zoneType === zoneType) {
      quest.progress = Math.min(quest.target.count, quest.progress + 1);
      checkCompletion(quest);
    }
  }
}

/**
 * Reporta progreso en misiones de investigación.
 * @param {string} clueType
 */
export function reportInvestigate(clueType = 'generic') {
  for (const quest of allQuests()) {
    if (quest.completed || quest.failed) continue;
    if (quest.type === 'investigate') {
      quest.progress = Math.min(quest.target.count, quest.progress + 1);
      checkCompletion(quest);
    }
  }
}

function checkCompletion(quest) {
  if (quest.progress >= quest.target.count) {
    quest.completed = true;
    showNotif(`✅ Misión completada: ${quest.title}`, 'gold');
  }
}

/**
 * Entrega una misión completada y otorga recompensas.
 * @param {string} questId
 * @returns {{ok:boolean, reason?:string, rewards?:object}}
 */
export function completeQuest(questId) {
  initQuests();
  const idx = G.quests.secondary.findIndex(q => q.id === questId);
  if (idx === -1) return { ok: false, reason: 'Misión no encontrada.' };

  const quest = G.quests.secondary[idx];
  if (!quest.completed) return { ok: false, reason: 'Esta misión aún no está completa.' };

  const scaled = quest.factionId
    ? scaleQuestRewards(quest.factionId, quest.rewards)
    : { ...quest.rewards };

  if (scaled.gold) G.gold += scaled.gold;
  if (scaled.xp) G.xp = (G.xp || 0) + scaled.xp;
  if (quest.factionId && scaled.reputation) {
    changeReputation(quest.factionId, scaled.reputation);
  }

  G.quests.completed.push(quest);
  G.quests.secondary.splice(idx, 1);
  showNotif(`🎉 Recompensas: ${scaled.gold || 0}g, ${scaled.xp || 0} XP${scaled.reputation ? `, rep +${scaled.reputation}` : ''}`, 'gold');

  if (G.storyId === 'aventurero') {
    const points = Math.max(10, Math.round((scaled.xp || 0) / 5));
    addGuildRankPoints(points, 'quest_complete');
  }

  if (quest.npcName) {
    recruitStageAdvance(quest.npcName, { type: 'quest', value: scaled.reputation ? 10 + scaled.reputation : 15 });
  }

  return { ok: true, rewards: scaled };
}

/**
 * Devuelve el resumen de misiones.
 * @returns {object}
 */
export function getQuestSummary() {
  initQuests();
  return {
    main: G.quests.main,
    active: G.quests.secondary.length,
    completed: G.quests.completed.length,
    failed: G.quests.failed.length,
    secondary: [...G.quests.secondary],
  };
}

/**
 * Devuelve misiones activas listadas.
 * @returns {object[]}
 */
export function getActiveQuests() {
  initQuests();
  return allQuests();
}
