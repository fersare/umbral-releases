import { sendChat, sendPrompt, sendChatStream } from './ai/llmAdapter.js';
import {
  CLASSES, CLASS_SKILLS, SPEC_TREE, WORLD_SKILLS_POOL, TRANSFORMS_POOL
} from './data/classes.js';
import { STORIES_DATA, STORY_CATEGORIES } from './data/stories.js';
import {
  ROMANCE_STAGES, TIME_CYCLE, TIME_ICONS, TIME_LABELS, WEATHER_ICONS, WEATHER_LABELS,
  ECO_PERSONALITIES
} from './data/world.js';
import { TRANSFORM_CD } from './data/combat.js';
import { Music } from './systems/audio.js';
import { SAVE_KEY, storySaveKey, saveGame, loadGame, exportSave, importSave } from './systems/saveLoad.js';
import { flash, flashTransform, showTransformName, getTransformColor, showNotif } from './ui/notifications.js';
import { extractPartialResponse } from './systems/narrative.js';
import {
  logCombat, updateEnemyBar, updateEnemyStatusUI, showEnemyIntent,
  updateCombatItemButtons, updateCombatSkillButtons, showCombatToggleBar, hideCombatToggleBar,
  showAttackWarning, spawnDamageNumber, hitEnemyAvatar, shakePanel, stunEnemyAvatar,
  toggleCombatNarrative, updateTransformUI
} from './ui/combatUI.js';
import { applyEquipEffects, getEquipBonuses, getEquipEffects } from './systems/equipment.js';
import { getActiveAllies } from './systems/party.js';
import {
  getActiveZones, getActiveZone, getValidZones, getStartZone, discoverZone,
  renderMiniMap, renderMapFull, buildMapSVG, showMapZoneDetail,
  setStartZoneForCurrentStory, initZoneStatus, travelTo, ZONES, ZONE_STATUS
} from './systems/world.js';
import {
  startCombat, beginBattle, endCombat, combatAction, useSkill, useCombatItem,
  triggerAistairDeath, roll, stopEnemyLoop
} from './combat/combat.js';

import { G, createDefaultGameState, resetGameState, setGameState } from './state.js';
import {
  callNarrative,
  parseNarrativeResponse,
  getNarrativeErrorMessage,
} from './controllers/narrativeController.js';
import {
  initHousing,
  buyProperty,
  rentProperty,
  sellProperty,
  setActiveProperty,
  toggleRentOut,
  buyUpgrade,
  collectRent,
  getRestBonus,
  getStorageCapacity,
  getPropertiesInZone,
  getHousingSummary,
} from './controllers/housingController.js';
import { getProperty, getUpgrade, PROPERTY_TYPES, PROPERTY_UPGRADES } from './data/properties.js';
import {
  initActivityState,
  canDoActivity,
  doActivity as doActivitySystem,
  getActivitySummary,
} from './controllers/activitiesController.js';
import {
  initForge,
  craftItem,
  upgradeItem,
  listCraftableRecipes,
  getForgeSummary,
} from './controllers/forgeController.js';
import {
  initQuests,
  acceptQuest,
  abandonQuest,
  completeQuest,
  getQuestSummary,
  getActiveQuests,
  reportKill,
  reportGather,
  reportExplore,
  reportInvestigate,
} from './controllers/questController.js';
import { getQuestTemplate, getAvailableTemplates } from './data/quests.js';
import {
  initEconomy,
  getPriceMultiplier,
  getPropertyPrice,
  getReputation,
  changeReputation,
  getEconomySummary,
} from './controllers/economyController.js';
import { getFaction } from './data/factions.js';
import { advanceWorld } from './controllers/worldEventsController.js';
import {
  getWorldMemory,
  summarizeWorldMemory,
  initWorldMemory,
  recordWorldEvent,
  markZoneDestroyed,
  markNpcDead,
  markFactionStatus,
  markStoryCompleted,
  recordKeyChoice,
} from './controllers/worldMemoryController.js';

// ═════════════════════════════════════
// GAME STATE
// ═════════════════════════════════════
// El objeto de estado global G se importa desde './state.js' para permitir
// que otros módulos (guardado, combate, narrativa) accedan al mismo estado.

/**
 * Añade mensajes al historial de IA manteniendo un límite de 28 entradas
 * (equivalente a 14 turnos de conversación).
 */
function pushHistoryMessages(userMsg, assistantMsg) {
  G.history.push(userMsg);
  G.history.push(assistantMsg);
  if (G.history.length > 28) G.history = G.history.slice(-28);
}

// ─────────────────────────────────────
// SKILLS DATA
// ─────────────────────────────────────
// ─────────────────────────────────────
// STORIES DATA
// ─────────────────────────────────────

function applyStoryModifiers(storyId) {
  const story = STORIES_DATA[storyId];
  if (!story || !story.modifiers) return;
  const m = story.modifiers;

  // AISTAIR — clase siempre condenado, sin importar selección
  if (storyId === 'aistair') G.playerClass = 'condenado';

  const cls = CLASSES[G.playerClass];

  // Apply stat multiplier
  G.hp = G.maxHp = Math.floor(cls.hp * m.statMult);
  G.mp = G.maxMp = Math.floor(cls.mp * m.statMult);
  G.str = Math.floor(cls.str * m.statMult);
  G.mag = Math.floor(cls.mag * m.statMult);
  G.agi = Math.floor(cls.agi * m.statMult);
  G.vit = Math.floor(cls.vit * m.statMult);
  G.gold = m.startGold;

  // Apply xp multiplier to state (used in gainXP)
  G.xpMult = m.xpMult || 1.0;

  // Start items
  if (m.startItems) m.startItems.forEach(item => G.inventory.push(item));

  // Zona inicial según la historia — dinámica (mapa mundial unificado)
  initZoneStatus();
  initHousing();
  initForge();
  initQuests();
  initEconomy();
  initWorldMemory();
  const startZ = setStartZoneForCurrentStory();
  if (startZ) {
    G.discoveredZones = Array.from(new Set([startZ, ...(G.discoveredZones || [])]));
    renderMiniMap();
  }

  // AISTAIR — guardar checkpoint inicial
  if (storyId === 'aistair') {
    G.aistairCheckpoint = {
      hp: G.hp, maxHp: G.maxHp, mp: G.mp, maxMp: G.maxMp,
      str: G.str, mag: G.mag, agi: G.agi, vit: G.vit,
      gold: G.gold, level: G.level, xp: G.xp, xpNext: G.xpNext,
      inventory: JSON.parse(JSON.stringify(G.inventory)),
      equipment: JSON.parse(JSON.stringify(G.equipment)),
      skills: JSON.parse(JSON.stringify(G.skills)),
      scene: startZ || 'piso1_entrada',
      currentZone: startZ || 'piso1_entrada',
      discoveredZones: [startZ || 'piso1_entrada'],
    };
  }
}

// ─────────────────────────────────────
// ÁRBOL DE ESPECIALIZACIÓN
// Nivel 5 → Tier 1 (2 opciones)
// Nivel 10 → Tier 2 (2 opciones por rama)
// ─────────────────────────────────────

// World skills - unlocked via story events, boss kills, discoveries

// ─────────────────────────────────────
// TRANSFORMATIONS POOL
// ─────────────────────────────────────

function unlockTransformation(id) {
  const t = TRANSFORMS_POOL[id];
  if (!t) return;
  if (G.transformations.find(x => x.id === id)) return; // already unlocked
  G.transformations.push({ ...t, active: false });
  showNotif(`¡Transformación desbloqueada: ${t.icon} ${t.name}!`, 'item');
  flash('gold');
  updateTransformUI();
  updateTransformSidebar();
}

function activateTransform(id) {
  // Deactivate current if any
  if (G.activeTransform) {
    deactivateCurrentTransform(false);
  }
  const t = G.transformations.find(x => x.id === id);
  if (!t) return;
  t.active = true;
  G.activeTransform = id;

  // Apply bonuses
  G.str  += t.strBonus;
  G.mag  += t.magBonus;
  G.agi  += t.agiBonus;
  G.vit  += t.vitBonus;
  G.maxHp += t.hpBonus;
  G.hp   = Math.min(G.hp + t.hpBonus, G.maxHp);
  G.maxMp += t.mpBonus;
  G.mp   = Math.min(G.mp + t.mpBonus, G.maxMp);

  showNotif(`${t.icon} ${t.name} activada`, 'item');
  addSystem(`🔥 [TRANSFORMACIÓN] ${t.icon} ${t.name} — ${t.desc}`);
  updateUI();
  updateTransformUI();
  updateTransformSidebar();
}

function deactivateCurrentTransform(notify = true) {
  const t = G.transformations.find(x => x.id === G.activeTransform);
  if (!t) return;
  t.active = false;

  // Remove bonuses
  G.str  = Math.max(1, G.str  - t.strBonus);
  G.mag  = Math.max(1, G.mag  - t.magBonus);
  G.agi  = Math.max(1, G.agi  - t.agiBonus);
  G.vit  = Math.max(1, G.vit  - t.vitBonus);
  G.maxHp = Math.max(1, G.maxHp - t.hpBonus);
  G.hp   = Math.min(G.hp, G.maxHp);
  G.maxMp = Math.max(1, G.maxMp - t.mpBonus);
  G.mp   = Math.min(G.mp, G.maxMp);

  G.activeTransform = null;
  if (notify) {
    showNotif(`${t.icon} ${t.name} desactivada`, 'item');
    addSystem(`💨 [TRANSFORMACIÓN] ${t.icon} ${t.name} desactivada`);
  }
  updateUI();
  updateTransformUI();
  updateTransformSidebar();
}

function updateTransformSidebar() {
  const list = document.getElementById('transform-list');
  if (!list) return;
  if (G.transformations.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.6rem;font-family:\'JetBrains Mono\',monospace;padding:4px 0">Ninguna desbloqueada aún</div>';
  } else {
  list.innerHTML = G.transformations.map(t => {
    const isActive = G.activeTransform === t.id;
    const poolData = TRANSFORMS_POOL[t.id] || t;
    const color = poolData.color || 'var(--lavender)';
    return `<div class="transform-card ${isActive ? 'active' : ''}" style="--tc:${color}">
      <div class="transform-card-header">
        <span class="transform-icon">${t.icon}</span>
        <div>
          <div class="transform-name">${t.name}</div>
          ${isActive ? '<div class="transform-active-badge">ACTIVA</div>' : ''}
        </div>
      </div>
      <div class="transform-desc">${t.desc}</div>
      <div class="transform-stats">
        ${t.strBonus ? `<span>STR +${t.strBonus}</span>` : ''}
        ${t.magBonus ? `<span>MAG +${t.magBonus}</span>` : ''}
        ${t.agiBonus ? `<span>AGI +${t.agiBonus}</span>` : ''}
        ${t.vitBonus ? `<span>VIT +${t.vitBonus}</span>` : ''}
        ${t.hpBonus  ? `<span style="color:var(--heal)">HP +${t.hpBonus}</span>` : ''}
        ${t.mpBonus  ? `<span style="color:var(--mana)">MP +${t.mpBonus}</span>` : ''}
      </div>
      <button class="btn-transform-toggle ${isActive ? 'deactivate' : 'activate'}"
        onclick="${isActive ? 'deactivateCurrentTransform()' : `activateTransform('${t.id}')`}">
        ${isActive ? '⏹ Desactivar' : '▶ Activar'}
      </button>
    </div>`;
  }).join('');
  } // end else
  if (typeof renderSpecTree === 'function') renderSpecTree();
}

function getUnlockedClassSkills() {
  const pool = CLASS_SKILLS[G.playerClass] || [];
  return pool.filter(s => G.level >= s.unlockLv);
}

function unlockNewLevelSkills() {
  const pool = CLASS_SKILLS[G.playerClass] || [];
  pool.forEach(s => {
    if (G.level >= s.unlockLv && !G.skills.find(k => k.id === s.id)) {
      G.skills.push({...s});
      showNotif(`✦ Habilidad: ${s.name}`, 'item');
      addSystem(`✦ Nueva habilidad desbloqueada: ${s.icon} ${s.name} — ${s.desc}`);
      flash('gold');
      Music.sfx('levelup');
    }
  });
  updateSkillUI();
}

export function learnWorldSkill(skillId) {
  const sk = WORLD_SKILLS_POOL[skillId];
  if (!sk) return;
  if (G.skills.find(s => s.id === sk.id)) {
    addSystem(`Ya conoces ${sk.icon} ${sk.name}.`);
    return;
  }
  G.skills.push({...sk});
  showNotif(`⭐ Habilidad del mundo: ${sk.name}`, 'item');
  addSystem(`⭐ Habilidad del mundo aprendida: ${sk.icon} ${sk.name} — ${sk.desc}`);
  flash('gold');
  Music.sfx('levelup');
  updateSkillUI();
  updateCombatSkillButtons();
  updateTransformUI();
}

function buildSkillTooltip(s, locked = false) {
  const typeLabels = {
    atk:'Ataque', atk2:'Doble Ataque', mag:'Mágico', heal:'Curación',
    buff:'Mejora', debuff:'Debilitación', exec:'Ejecución', crit:'Crítico',
    multi:'Multi-golpe', shield:'Escudo', barrier:'Barrera', passive:'Pasivo',
  };
  const typeLabel = typeLabels[s.type] || s.type || '—';
  return `<div class="skill-tooltip">
    <div class="skill-tooltip-name">${s.name}</div>
    <div class="skill-tooltip-type">${s.world ? '✦ Habilidad del Mundo' : typeLabel}</div>
    <div class="skill-tooltip-desc">${s.desc || '—'}</div>
    <div class="skill-tooltip-stats">
      <span class="skill-tooltip-stat mp">💙 ${s.mp > 0 ? s.mp + ' MP' : 'Pasivo'}</span>
      ${s.power > 0 ? `<span class="skill-tooltip-stat power">⚡ x${s.power}</span>` : ''}
      ${locked ? `<span class="skill-tooltip-stat locked">🔒 Nv ${s.unlockLv}</span>` : ''}
      ${s.world ? `<span class="skill-tooltip-stat world">Mundo</span>` : ''}
    </div>
  </div>`;
}

function updateSkillUI() {
  const list = document.getElementById('skill-list');
  if (!list) return;
  if (G.skills.length === 0) {
    list.innerHTML = '<li style="color:var(--text3);font-size:0.6rem;font-family:monospace">Aún no tienes habilidades</li>';
    return;
  }
  list.innerHTML = G.skills.map(s => {
    const cls = s.world ? 'skill-item world-skill' : 'skill-item';
    return `<li class="${cls}">
      <span class="skill-icon">${s.icon}</span>
      <div class="skill-info">
        <div class="skill-name">${s.name}</div>
        <div class="skill-mp">${s.mp > 0 ? s.mp+'MP' : 'Pasivo'}</div>
      </div>
      ${buildSkillTooltip(s, false)}
    </li>`;
  }).join('');
  // Locked class skills
  const pool = CLASS_SKILLS[G.playerClass] || [];
  const locked = pool.filter(s => G.level < s.unlockLv);
  if (locked.length > 0) {
    list.innerHTML += locked.map(s =>
      `<li class="skill-item skill-locked">
        <span class="skill-icon">${s.icon}</span>
        <div class="skill-info">
          <div class="skill-name">${s.name} (Nv${s.unlockLv})</div>
          <div class="skill-mp">${s.mp}MP</div>
        </div>
        ${buildSkillTooltip(s, true)}
      </li>`
    ).join('');
  }
}

function openSkillsModal() {
  const modal = document.getElementById('skills-modal');
  const body = document.getElementById('skills-modal-body');
  const pool = CLASS_SKILLS[G.playerClass] || [];
  const typeLabels = {
    atk:'Ataque', atk2:'Doble Ataque', mag:'Mágico', heal:'Curación',
    buff:'Mejora', debuff:'Debilitación', exec:'Ejecución', crit:'Crítico',
    multi:'Multi-golpe', shield:'Escudo', barrier:'Barrera', passive:'Pasivo',
  };

  function cardHTML(s, isLocked = false, isWorld = false) {
    const typeLabel = typeLabels[s.type] || s.type || '—';
    return `<div class="skill-card ${isWorld ? 'world' : ''} ${isLocked ? 'locked' : ''}">
      <div class="skill-card-header">
        <span class="skill-card-icon">${s.icon}</span>
        <div class="skill-card-name ${isLocked ? 'locked' : ''}">${s.name}${isLocked ? ` <span style="font-size:0.6rem;color:var(--text3)">(Nv ${s.unlockLv})</span>` : ''}</div>
      </div>
      <div class="skill-card-desc">${s.desc || '—'}</div>
      <div class="skill-card-tags">
        <span class="skill-card-tag tag-mp">💙 ${s.mp > 0 ? s.mp + ' MP' : 'Pasivo'}</span>
        ${s.power > 0 ? `<span class="skill-card-tag tag-power">⚡ x${s.power}</span>` : ''}
        <span class="skill-card-tag ${isWorld ? 'tag-world' : isLocked ? 'tag-locked' : 'tag-type'}">${isWorld ? '✦ Mundo' : isLocked ? '🔒 Bloqueada' : typeLabel}</span>
      </div>
    </div>`;
  }

  let html = '';

  // Active skills from class
  const activeClassSkills = pool.filter(s => G.level >= s.unlockLv && G.skills.find(gs => gs.id === s.id));
  // World skills
  const worldSkills = G.skills.filter(s => s.world);
  // Locked class skills
  const lockedSkills = pool.filter(s => G.level < s.unlockLv);

  if (G.skills.length === 0 && lockedSkills.length === 0) {
    html = `<div style="color:var(--text3);font-family:'JetBrains Mono',monospace;font-size:0.7rem;text-align:center;padding:24px 0">Sin habilidades aún. Continúa la historia.</div>`;
  } else {
    if (G.skills.filter(s => !s.world).length > 0) {
      html += `<div class="skills-modal-section-title">— Habilidades activas —</div>
        <div class="skills-modal-grid">
          ${G.skills.filter(s => !s.world).map(s => cardHTML(s, false, false)).join('')}
        </div>`;
    }
    if (worldSkills.length > 0) {
      html += `<div class="skills-modal-section-title">— Habilidades del mundo —</div>
        <div class="skills-modal-grid">
          ${worldSkills.map(s => cardHTML(s, false, true)).join('')}
        </div>`;
    }
    if (lockedSkills.length > 0) {
      html += `<div class="skills-modal-section-title">— Bloqueadas (sube de nivel) —</div>
        <div class="skills-modal-grid">
          ${lockedSkills.map(s => cardHTML(s, true, false)).join('')}
        </div>`;
    }
  }

  body.innerHTML = html;
  modal.classList.add('open');
}

function closeSkillsModal() {
  document.getElementById('skills-modal').classList.remove('open');
}

// Close modal clicking outside
document.addEventListener('click', e => {
  const modal = document.getElementById('skills-modal');
  if (e.target === modal) closeSkillsModal();
});

// ─────────────────────────────────────
// COMBAT SKILLS MODAL
// ─────────────────────────────────────
function openCombatSkillsModal() {
  const modal = document.getElementById('skills-modal');
  const body = document.getElementById('skills-modal-body');
  const typeLabels = { atk:'Ataque', atk2:'Doble Ataque', mag:'Magia', heal:'Curación', buff:'Mejora', debuff:'Debilitar', shield:'Escudo', barrier:'Barrera', multi:'Múltiple', exec:'Ejecución', crit:'Crítico', evasion:'Evasión', dot:'Veneno/DoT', passive:'Pasivo' };

  function skillCardHTML(s, locked = false) {
    const cd = G.skillCooldowns[s.id] || 0;
    const noMp = G.mp < s.mp;
    const canUse = G.inCombat && !locked && s.type !== 'passive' && cd === 0 && !noMp;
    const cardClass = locked ? 'skill-card locked' : s.world ? 'skill-card world' : 'skill-card';
    const cdText = cd > 0 ? ` · CD: ${cd}` : '';
    const btnClass = `skills-modal-use-btn${cd>0?' on-cd':''}`;
    return `<div class="${cardClass}">
      <div class="skill-card-header">
        <span class="skill-card-icon">${s.icon}</span>
        <div>
          <div class="skill-card-name ${locked?'locked':''}">${s.name}</div>
          ${s.world ? '<div style="font-family:\'JetBrains Mono\',monospace;font-size:0.48rem;color:var(--gold);letter-spacing:0.15em">MUNDO</div>' : ''}
        </div>
      </div>
      <div class="skill-card-desc">${s.desc}</div>
      <div class="skill-card-tags">
        <span class="skill-card-tag type">${typeLabels[s.type]||s.type}</span>
        <span class="skill-card-tag mp">${s.mp} MP</span>
        ${s.power ? `<span class="skill-card-tag power">x${s.power}</span>` : ''}
        ${cdText ? `<span class="skill-card-tag mp" style="color:#ff9999">${cdText}</span>` : ''}
      </div>
      ${!locked && s.type !== 'passive' ? `<button class="${btnClass}" ${canUse?'':'disabled'} onclick="useCombatSkillFromModal('${s.id}')">
        ${cd>0 ? `⏳ En recarga (${cd})` : noMp ? '❌ Sin MP' : !G.inCombat ? '⚔ Solo en combate' : `▶ Usar — ${s.name}`}
      </button>` : ''}
    </div>`;
  }

  const pool = CLASS_SKILLS[G.playerClass] || [];
  const activeClassSkills = pool.filter(s => G.level >= s.unlockLv && G.skills.find(gs => gs.id === s.id));
  const worldSkills = G.skills.filter(s => s.world);
  const lockedSkills = pool.filter(s => G.level < s.unlockLv);

  let html = '';
  if (activeClassSkills.length === 0 && worldSkills.length === 0) {
    html = `<div style="color:var(--text3);font-family:'JetBrains Mono',monospace;font-size:0.7rem;text-align:center;padding:24px 0">Sin habilidades aún. Continúa la historia.</div>`;
  } else {
    if (activeClassSkills.length) {
      html += `<div class="skills-modal-section-title">— Habilidades de clase —</div><div class="skills-modal-grid">${activeClassSkills.map(s => skillCardHTML(s)).join('')}</div>`;
    }
    if (worldSkills.length) {
      html += `<div class="skills-modal-section-title">— Habilidades del mundo —</div><div class="skills-modal-grid">${worldSkills.map(s => skillCardHTML(s)).join('')}</div>`;
    }
    if (lockedSkills.length) {
      html += `<div class="skills-modal-section-title">— Bloqueadas —</div><div class="skills-modal-grid">${lockedSkills.map(s => skillCardHTML(s, true)).join('')}</div>`;
    }
  }

  // Update title to indicate combat mode
  const titleEl = modal.querySelector('.skills-modal-title');
  if (titleEl) titleEl.textContent = G.inCombat ? '⚔ HABILIDADES — SELECCIONA Y USA' : '✦ LIBRO DE HABILIDADES';

  body.innerHTML = html;
  modal.classList.add('open');
}

function useCombatSkillFromModal(skillId) {
  closeSkillsModal();
  // Small delay so modal closes before combat action fires
  setTimeout(() => useSkill(skillId), 80);
}

// ─────────────────────────────────────
// INTRO
// ─────────────────────────────────────
let selectedClass = 'guerrero';
let selectedStory = 'eco';

// ─────────────────────────────────────
// INTRO IMAGES (embedded base64)
// ─────────────────────────────────────
const PROTO_IMGS = {};
(function loadImgs(){
  // Images injected below by build step
  PROTO_IMGS.full    = 'data:image/jpeg;base64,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';
  PROTO_IMGS.combat  = 'data:image/jpeg;base64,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';
  PROTO_IMGS.portrait= 'data:image/jpeg;base64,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';
  const el = document.getElementById('proto-img-full');
  if (el) el.src = PROTO_IMGS.full;
})();

// ─────────────────────────────────────
// INTRO NAVIGATION
// ─────────────────────────────────────
function goToStep(stepId) {
  document.querySelectorAll('.intro-step').forEach(s => s.style.display = 'none');
  const el = document.getElementById(stepId);
  if (el) { el.style.display = 'flex'; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
  if (stepId === 'step-story') { renderStorySelector(); Music.startMenuMusic(); }
  if (stepId === 'step-char')  renderCharStep();
  if (stepId === 'step-landing') Music.startMenuMusic();
}

let menuMusicMuted = false;
function toggleMenuMusicUI() {
  menuMusicMuted = !menuMusicMuted;
  const toggle = document.getElementById('menu-music-toggle');
  const label  = document.getElementById('menu-music-label');
  if (menuMusicMuted) {
    toggle?.classList.add('muted');
    if (label) label.textContent = 'silencio';
    Music.setVolume(0);
  } else {
    toggle?.classList.remove('muted');
    if (label) label.textContent = 'música';
    Music.setVolume(0.72);
    Music.startMenuMusic();
  }
}

function getStorySave(sid) {
  try { const r = localStorage.getItem(storySaveKey(sid)); return r ? JSON.parse(r) : null; }
  catch(e) { return null; }
}
function deleteStorySave(sid) { localStorage.removeItem(storySaveKey(sid)); }

function renderStorySelector() {
  const container = document.getElementById('story-categories');
  if (!container) return;

  const catOrder = ['estandar','traicion','villano','especial'];
  let html = '';

  for (const catId of catOrder) {
    const stories = Object.values(STORIES_DATA).filter(s => s.category === catId);
    if (!stories.length) continue;
    const cat = STORY_CATEGORIES[catId];
    html += `<div class="story-cat-section">
      <div class="story-cat-label" style="color:${cat.color}">${cat.label}</div>
      <div class="story-grid">`;
    for (const s of stories) {
      const isSelected = selectedStory === s.id;
      const isLocked   = !s.available;
      const modTags    = s.modifiers ? buildModTags(s.modifiers) : '';
      const chapPrev   = s.chapters
        ? '<div style="margin-top:5px;display:flex;flex-wrap:wrap;gap:2px">' +
          s.chapters.map((c,i)=>`<span title="${c}" style="font-family:'JetBrains Mono',monospace;font-size:0.42rem;color:var(--text3);background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:2px;padding:1px 4px">C${i+1}</span>`).join('') +
          '</div>' : '';

      // Per-story save data
      const save    = !isLocked ? getStorySave(s.id) : null;
      const hasSave = !!save;

      let saveOverlay = '';
      let saveDot     = '';
      if (!isLocked) {
        if (hasSave) {
          const savedAt  = save.savedAt ? new Date(save.savedAt).toLocaleDateString('es',{day:'2-digit',month:'short'}) : '—';
          const charName = save.G?.playerName || '?';
          const charLv   = save.G?.level || 1;
          const chap     = save.G?.chapter || 1;
          saveOverlay = `<div class="story-save-overlay">
            <div class="story-save-info">${charName} · Lv.${charLv} · Cap.${chap}<br>${savedAt}</div>
            <button class="story-save-continue" onclick="event.stopPropagation();continueStorySave('${s.id}')">↩ Continuar partida</button>
            <button class="story-save-new"      onclick="event.stopPropagation();startNewStorySave('${s.id}')">✦ Nueva partida</button>
          </div>`;
          saveDot = `<div class="story-save-dot" title="Partida guardada"></div>`;
        } else {
          saveOverlay = `<div class="story-save-overlay">
            <div class="story-save-info" style="color:var(--text2)">Sin partida guardada</div>
            <button class="story-save-continue" onclick="event.stopPropagation();startNewStorySave('${s.id}')">✦ Comenzar</button>
          </div>`;
        }
      }

      html += `<div class="story-card ${isSelected?'selected':''} ${isLocked?'locked':''}"
        onclick="${isLocked ? '' : `selectStory('${s.id}')`}" style="position:relative">
        ${saveDot}
        ${isLocked
          ? `<div class="story-coming-soon">Próximamente</div>`
          : `<div class="story-available-badge">${hasSave ? '💾 Guardada' : 'Disponible'}</div>`
        }
        ${saveOverlay}
        <div class="story-card-header">
          <span class="story-card-icon">${s.icon}</span>
          <div><div class="story-card-title">${s.title}</div></div>
        </div>
        <div class="story-card-subtitle">${s.subtitle}</div>
        <div class="story-card-tagline">${s.tagline}</div>
        <div class="story-card-tone">${s.tone || ''}</div>
        ${modTags ? `<div class="story-modifiers-row">${modTags}</div>` : ''}
        ${chapPrev}
      </div>`;
    }
    html += `</div></div>`;
  }
  container.innerHTML = html;
}

function continueStorySave(storyId) {
  const save = getStorySave(storyId);
  if (!save || !save.G) return;
  document.getElementById('intro-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  initMobileLayout();
  Object.assign(G, save.G);
  if (save.storyHTML) { document.getElementById('story-content').innerHTML = save.storyHTML; scrollStory(); }
  if (save.sceneLabel) setSceneLabel(save.sceneLabel);
  const titleEl = document.getElementById('game-title-display');
  if (titleEl) titleEl.textContent = G.storyTitle || (G.storyId || 'ECO').toUpperCase();
  updateUI(); renderMiniMap();
  if (typeof initStoryPanels === 'function') initStoryPanels();
  Music.stopMenuMusic();
  Music.init();
  Music.updateAmbientMusic(G.currentZone, G.timeOfDay, G.weather);
  addSystem(`↩ Partida de ${G.storyTitle} cargada — Cap.${G.chapter}, Lv.${G.level}`);
}

function startNewStorySave(storyId) {
  const save = getStorySave(storyId);
  if (save) {
    // confirm() está bloqueado en iframes — usar modal propio
    const prev = document.getElementById('ng-modal');
    if (prev) prev.remove();
    const title = STORIES_DATA[storyId]?.title || storyId;
    const modal = document.createElement('div');
    modal.id = 'ng-modal';
    modal.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:99999;display:flex;align-items:center;justify-content:center;font-family:'Crimson Text',serif;`;
    modal.innerHTML = `
      <div style="background:#1a1410;border:1px solid rgba(180,120,60,0.4);border-radius:8px;padding:28px 32px;max-width:340px;text-align:center;color:#c9b99a;">
        <div style="font-size:1.15rem;margin-bottom:8px;color:#e8d5b0;">¿Nueva partida?</div>
        <div style="font-size:0.85rem;color:#7a6a5a;margin-bottom:22px;line-height:1.5;">
          Se borrará la partida guardada de<br><strong style="color:#c9b99a;">${title}</strong>.<br>Esta acción no se puede deshacer.
        </div>
        <div style="display:flex;gap:12px;justify-content:center;">
          <button id="ng-cancel" style="padding:8px 20px;background:transparent;border:1px solid rgba(122,106,90,0.4);border-radius:4px;color:#7a6a5a;cursor:pointer;font-family:inherit;font-size:0.9rem;">Cancelar</button>
          <button id="ng-confirm" style="padding:8px 20px;background:rgba(192,57,43,0.2);border:1px solid rgba(192,57,43,0.5);border-radius:4px;color:#e07060;cursor:pointer;font-family:inherit;font-size:0.9rem;">Sí, borrar y empezar</button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    document.getElementById('ng-cancel').onclick  = () => modal.remove();
    document.getElementById('ng-confirm').onclick = () => {
      modal.remove();
      deleteStorySave(storyId);
      selectedStory = storyId;
      renderStorySelector();
      goToStep('step-char');
    };
    modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
  } else {
    selectedStory = storyId;
    renderStorySelector();
    goToStep('step-char');
  }
}

function buildModTags(m) {
  let tags = '';
  if (m.xpMult > 1)   tags += `<span class="story-mod-tag mod-xp" title="Subes de nivel más rápido">⬆ XP ×${m.xpMult}</span>`;
  if (m.xpMult < 1)   tags += `<span class="story-mod-tag mod-xp" title="Subes de nivel más lento">⬇ XP ×${m.xpMult}</span>`;
  if (m.statMult > 1) tags += `<span class="story-mod-tag mod-str" title="Comienzas más fuerte">⬆ Stats ×${m.statMult}</span>`;
  if (m.statMult < 1) tags += `<span class="story-mod-tag mod-str" title="Comienzas más débil">⬇ Stats ×${m.statMult}</span>`;
  if (m.xpMult === 1 && m.statMult === 1) tags += `<span class="story-mod-tag mod-balanced">⚖ Equilibrado</span>`;
  if (m.startItems && m.startItems.length) {
    m.startItems.forEach(item => {
      tags += `<span class="story-mod-tag" style="background:rgba(212,175,55,0.1);border:1px solid rgba(212,175,55,0.3);color:var(--gold2)" title="${item.desc}">${item.icon} ${item.name}</span>`;
    });
  }
  return tags;
}

function selectStory(id) {
  selectedStory = id;
  renderStorySelector();
}

function renderCharStep() {
  const story = STORIES_DATA[selectedStory] || STORIES_DATA['umbral'];
  const titleEl = document.getElementById('char-step-story-title');
  const subEl   = document.getElementById('char-step-story-sub');
  if (titleEl) titleEl.textContent = `${story.icon} ${story.title}`;
  if (subEl)   subEl.textContent   = story.subtitle;

  // AISTAIR — clase forzada, sin selector
  const picker = document.getElementById('class-picker');
  const detailPanel = document.getElementById('class-detail-panel');
  if (selectedStory === 'aistair') {
    selectedClass = 'condenado';
    if (picker) {
      picker.innerHTML = `<div style="border:1px solid rgba(192,57,43,0.35);background:rgba(192,57,43,0.06);border-radius:5px;padding:12px 16px;color:var(--text2);font-family:'JetBrains Mono',monospace;font-size:0.65rem;letter-spacing:0.08em;line-height:1.7">
        ⛓️ <span style="color:var(--crimson2);font-weight:bold">CONDENADO</span><br>
        <span style="color:var(--text3)">No hay clases en Aistair. Eres una persona común arrojada al dungeon más letal del reino.<br>Sin equipo. Sin habilidades. Sin ventajas. Solo tú y lo que encuentres adentro.</span>
      </div>`;
    }
  } else {
    renderClassPicker();
  }

  renderClassDetail(selectedClass);
  updateStatPreview();
}

function updateStatPreview() {
  const preview = document.getElementById('story-stat-preview');
  if (!preview) return;
  const story = STORIES_DATA[selectedStory] || STORIES_DATA['umbral'];
  const m = story.modifiers;
  if (!m) { preview.innerHTML = ''; return; }
  const cls = CLASSES[selectedClass];
  const hp  = Math.floor(cls.hp  * m.statMult);
  const mp  = Math.floor(cls.mp  * m.statMult);
  const str = Math.floor(cls.str * m.statMult);
  const mag = Math.floor(cls.mag * m.statMult);
  const agi = Math.floor(cls.agi * m.statMult);
  const xpLabel = m.xpMult > 1 ? `<span style="color:var(--heal)">↑ ${m.xpMult}×</span>` :
                  m.xpMult < 1 ? `<span style="color:var(--crimson2)">↓ ${m.xpMult}×</span>` :
                  `<span style="color:var(--text3)">Normal</span>`;
  const startItems = m.startItems?.length ? m.startItems.map(i=>`${i.icon} ${i.name}`).join(', ') : '—';
  preview.innerHTML = `
    <div style="color:var(--gold);margin-bottom:4px;letter-spacing:0.15em">STATS INICIALES</div>
    HP: ${hp} &nbsp;|&nbsp; MP: ${mp} &nbsp;|&nbsp; STR: ${str} &nbsp;|&nbsp; MAG: ${mag} &nbsp;|&nbsp; AGI: ${agi}<br>
    Oro: ${m.startGold} &nbsp;|&nbsp; XP: ${xpLabel}<br>
    ${m.startItems?.length ? `Inicio con: ${startItems}` : ''}
  `;
}

document.getElementById('player-name-input').addEventListener('input', function() {
  document.getElementById('start-btn').disabled = this.value.trim().length < 2;
});

function renderClassPicker() {
  const picker = document.getElementById('class-picker');
  if (!picker) return;
  const baseClasses = ['guerrero','mago','cazador','sanador'];
  const newClasses  = ['asesino','nigromante','paladin'];
  const all = [...baseClasses, ...newClasses];
  picker.innerHTML = all.map((id, i) => {
    const cls = CLASSES[id];
    const isNew = newClasses.includes(id);
    const isSelected = id === selectedClass;
    return `<div class="class-card${isNew ? ' new-class' : ''}${isSelected ? ' selected' : ''}"
      data-class="${id}" onclick="selectClass(this)">
      <div class="class-icon">${cls.icon}</div>
      <div class="class-name">${id.charAt(0).toUpperCase() + id.slice(1)}</div>
      <div class="class-desc">${cls.playstyle}</div>
    </div>`;
  }).join('');
}

function renderClassDetail(classId) {
  const panel = document.getElementById('class-detail-panel');
  if (!panel) return;
  const cls = CLASSES[classId];
  if (!cls) { panel.classList.remove('visible'); return; }

  const bars = cls.statBars;
  const statKeys = ['str','mag','agi','vit','hp','mp'];
  const statColors = {str:'str',mag:'mag',agi:'agi',vit:'vit',hp:'hp',mp:'mp'};
  const statLabels = {str:'STR',mag:'MAG',agi:'AGI',vit:'VIT',hp:'HP',mp:'MP'};

  const barsHTML = statKeys.map(k => `
    <div class="class-stat-row">
      <span class="class-stat-label">${statLabels[k]}</span>
      <div class="class-stat-bar-wrap">
        <div class="class-stat-bar-fill ${statColors[k]}" style="width:${bars[k]}%"></div>
      </div>
      <span class="class-stat-val-label">${bars[k]}</span>
    </div>`).join('');

  panel.innerHTML = `
    <div class="class-detail-title">
      <span>${cls.icon}</span>
      <span>${cls.label}</span>
    </div>
    <div class="class-detail-backstory">${cls.backstory}</div>
    <div class="class-detail-playstyle">▸ ${cls.playstyleDesc}</div>
    <div class="class-stat-bars">${barsHTML}</div>
    <div class="class-passive-box">
      <div class="class-passive-name">${cls.passive.icon} PASIVA — ${cls.passive.name}</div>
      <div class="class-passive-desc">${cls.passive.desc}</div>
    </div>`;
  panel.classList.add('visible');
}

function selectClass(el) {
  document.querySelectorAll('.class-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  selectedClass = el.dataset.class;
  renderClassDetail(selectedClass);
  updateStatPreview();
}

async function startGame() {
  const name = document.getElementById('player-name-input').value.trim();
  if (!name) return;

  G.playerName = name;
  G.playerClass = selectedClass;
  G.storyId = selectedStory || 'umbral';
  const story = STORIES_DATA[G.storyId] || STORIES_DATA['umbral'];
  G.storyTitle = story.title;

  // Apply story modifiers (stats, gold, items)
  applyStoryModifiers(G.storyId);

  document.getElementById('intro-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  initMobileLayout();

  // Update game title with story name
  const titleEl = document.getElementById('game-title-display');
  if (titleEl) titleEl.textContent = story.title;

  updateUI();
  Music.init();
  Music.updateAmbientMusic(G.currentZone, G.timeOfDay, G.weather);
  await initStory();
}

// ─────────────────────────────────────
// ECO & DIVINE UI
// ─────────────────────────────────────
function updateScarUI() {
  const panel = document.getElementById('scar-panel');
  if (!panel || G.storyId !== 'cicatriz') { if(panel) panel.style.display='none'; return; }
  panel.style.display = 'block';
  const countEl = document.getElementById('scar-count-display');
  const warnEl  = document.getElementById('scar-warning');
  if (countEl) countEl.textContent = G.scars;
  if (warnEl) {
    warnEl.textContent = G.scars >= 7 ? '⚠ El Coleccionista te rastrea' :
                         G.scars >= 3 ? '⚠ Los cazadores te han notado' : '';
  }
}

function updateCurseUI() {
  const panel = document.getElementById('curse-panel');
  if (!panel || G.storyId !== 'maldicion') { if(panel) panel.style.display='none'; return; }
  panel.style.display = 'block';
  const daysEl  = document.getElementById('curse-days-display');
  const barEl   = document.getElementById('curse-bar');
  if (daysEl) {
    daysEl.textContent = G.curseDaysLeft;
    daysEl.style.color = G.curseDaysLeft <= 7 ? '#c0392b' : G.curseDaysLeft <= 14 ? '#e67e22' : '#8e44ad';
  }
  if (barEl) barEl.style.width = G.curseProgress + '%';
}

function updateLoopUI() {
  const panel = document.getElementById('loop-panel');
  if (!panel || G.storyId !== 'rezero') { if(panel) panel.style.display='none'; return; }
  panel.style.display = 'block';
  const loopEl = document.getElementById('loop-count-display');
  const cpEl   = document.getElementById('loop-checkpoint-display');
  const memEl  = document.getElementById('loop-memories-list');
  if (loopEl) loopEl.textContent = G.loopCount;
  if (cpEl)   cpEl.textContent   = G.loopCheckpoint || '—';
  if (memEl) {
    if (G.loopMemories.length === 0) {
      memEl.innerHTML = '<div class="loop-memory" style="opacity:0.5;font-style:italic">Sin muertes aún...</div>';
    } else {
      memEl.innerHTML = G.loopMemories.slice(-4).map((m, i) => {
        const isLatest = i === Math.min(G.loopMemories.slice(-4).length - 1, 3);
        return `<div class="loop-memory" style="${isLatest ? 'color:var(--crimson2);border-left-color:var(--crimson2)' : ''}">· ${m}</div>`;
      }).join('');
    }
    // Indicador de arco actual
    const arcLabel = G.chapter <= 1 ? '📍 Arco 1 — Capital Real' :
                     G.chapter <= 2 ? '📍 Arco 2 — Mansión Roswaal' :
                     G.chapter <= 3 ? '📍 Arco 3 — Selección Real' :
                     G.chapter <= 4 ? '📍 Arco 4 — El Santuario' :
                     G.chapter <= 5 ? '📍 Arco 5 — Priestella' : '📍 Arco 6+';
    const arcEl = document.getElementById('rezero-arc-label');
    if (arcEl) arcEl.textContent = arcLabel;
  }
}

function updateKisakiUI() {
  const panel = document.getElementById('kisaki-panel');
  if (!panel || G.storyId !== 'kisaki') { if(panel) panel.style.display='none'; return; }
  panel.style.display = 'block';
  const plEl = document.getElementById('kisaki-player-lv');
  const lrEl = document.getElementById('kisaki-lord-lv');
  if (plEl) plEl.textContent = G.kisakiPlayerLv || G.level;
  if (lrEl) lrEl.textContent = G.kisakiLordLv || 100;
}

function updateEcoUI() {
  const panel = document.getElementById('eco-panel');
  if (!panel) return;
  panel.style.display = G.storyId === 'eco' ? 'block' : 'none';
  if (G.storyId !== 'eco') return;

  const ecoList = document.getElementById('eco-list');
  const ecoCount = document.getElementById('eco-count');
  if (ecoCount) ecoCount.textContent = G.ecos.length;

  const ECO_SLOTS = [
    { id:'kael', name:'Kael', icon:'⚔️', color:'#c0392b', trauma:'Aplastado por la bestia' },
    { id:'lira', name:'Lira', icon:'🔮', color:'#9b72cf', trauma:'Traicionada y silenciada' },
    { id:'sael', name:'Sael', icon:'🕯️', color:'#44bbff', trauma:'Terror a la oscuridad' },
    { id:'vorn', name:'Vorn', icon:'🩸', color:'#ff6600', trauma:'Traicionado por el reino' },
    { id:'sera', name:'Sera', icon:'🕊️', color:'#44ff88', trauma:'Silenciada antes de hablar' },
    { id:'sexto', name:'El Sexto', icon:'👁️', color:'#d4af37', trauma:'Espejo del séptimo' },
  ];

  if (!ecoList) return;
  ecoList.innerHTML = ECO_SLOTS.map((slot, i) => {
    const awakened = G.ecos.find(e => e.id === slot.id);
    if (awakened) {
      return `<div class="eco-entry" style="border-color:${slot.color}20;color:${slot.color}">
        <div class="eco-avatar" style="filter:drop-shadow(0 0 6px ${slot.color})">${slot.icon}</div>
        <div class="eco-info">
          <div class="eco-name" style="color:${slot.color}">${awakened.name}</div>
          <div class="eco-trauma">${awakened.trauma}</div>
          ${awakened.abilityName !== '—' ? `<div style="font-family:'JetBrains Mono',monospace;font-size:0.48rem;color:var(--text3);margin-top:1px">✦ ${awakened.abilityName}</div>` : ''}
        </div>
      </div>`;
    } else {
      return `<div class="eco-locked">
        <span style="opacity:0.4">·</span>
        <span style="opacity:0.35">${i+1}. ${slot.name} — durmiendo</span>
      </div>`;
    }
  }).join('');
}

function updateDivineUI() {
  const panel = document.getElementById('divine-panel');
  if (!panel) return;
  panel.style.display = G.storyId === 'dios_roto' ? 'block' : 'none';
  if (G.storyId !== 'dios_roto') return;

  const nameEl = document.getElementById('divine-name-display');
  const stabilityBar = document.getElementById('divine-stability-bar');
  const fragVal = document.getElementById('divine-fragments-val');
  const burstLog = document.getElementById('divine-burst-log');

  if (nameEl) nameEl.textContent = G.godName || '— Nombre Olvidado —';
  if (fragVal) fragVal.textContent = G.divineFragments;
  if (burstLog) burstLog.classList.toggle('visible', G.divineBursts > 0);

  if (stabilityBar) {
    const pct = G.divinePowerStability;
    const color = pct < 30
      ? 'linear-gradient(90deg,#c0392b,#e74c3c)'
      : pct < 60
        ? 'linear-gradient(90deg,#e67e22,var(--gold))'
        : 'linear-gradient(90deg,var(--gold),#f0c040)';
    stabilityBar.style.width = pct + '%';
    stabilityBar.style.background = color;
  }
}

// ─────────────────────────────────────
// UI UPDATE
// ─────────────────────────────────────

function getClassTitle(classId, level) {
  const cls = CLASSES[classId];
  if (!cls?.titles) return cls?.label || classId;
  const thresholds = Object.keys(cls.titles).map(Number).sort((a,b) => b - a);
  for (const t of thresholds) {
    if (level >= t) return cls.titles[t];
  }
  return cls.label;
}

export function updateUI() {
  const cls = CLASSES[G.playerClass];
  document.getElementById('char-name').textContent = G.playerName;
  document.getElementById('char-class').textContent = `${cls.icon} ${getClassTitle(G.playerClass, G.level)}`;

  // Bars
  const hpPct = Math.max(0, (G.hp / G.maxHp) * 100);
  const mpPct = Math.max(0, (G.mp / G.maxMp) * 100);
  const xpPct = Math.max(0, (G.xp / G.xpNext) * 100);

  document.getElementById('hp-bar').style.width = hpPct + '%';
  document.getElementById('mp-bar').style.width = mpPct + '%';
  document.getElementById('xp-bar').style.width = xpPct + '%';

  document.getElementById('hp-val').textContent = `${G.hp}/${G.maxHp}`;
  document.getElementById('mp-val').textContent = `${G.mp}/${G.maxMp}`;
  document.getElementById('xp-val').textContent = `${G.xp}/${G.xpNext}`;
  document.getElementById('level-val').textContent = G.level;

  document.getElementById('str-val').textContent = G.str;
  document.getElementById('mag-val').textContent = G.mag;
  document.getElementById('agi-val').textContent = G.agi;
  document.getElementById('vit-val').textContent = G.vit;

  // Status
  const st = document.getElementById('status-tags');
  st.innerHTML = G.statusEffects.map(s => {
    const type = s === 'Consciente' || s === 'En Pie' ? 'neutral' :
      ['Envenenado','Paralizado','Maldito','Sangrando'].includes(s) ? 'debuff' : 'buff';
    return `<span class="status-tag ${type}">${s}</span>`;
  }).join('');

  // Inventory
  const inv = document.getElementById('inventory-list');
  document.getElementById('gold-val').textContent = G.gold;
  if (G.inventory.length === 0) {
    inv.innerHTML = '<li><span class="item-icon">👜</span> Vacío</li>';
  } else {
    inv.innerHTML = G.inventory.map((item, idx) =>
      `<li onclick="openItemModal(${idx})" title="Ver detalle"><span class="item-icon">${item.icon || '📦'}</span> ${item.name || 'Objeto'}</li>`
    ).join('');
  }

  updateSkillUI();
  if (G.inCombat) updateCombatSkillButtons();
  updateTransformUI();

  // Chapter
  document.getElementById('chapter-display').textContent =
    `Capítulo ${G.chapter} — ${G.scene}`;

  // New system UIs
  updateNPCUI();
  updateKeyChoicesUI();
  updateMoralityUI();
  updateEquipUI();
  updateTimeWeatherUI();
  updateRomanceUI();
  updateTransformSidebar();
  updateSidebarConsumables();
  renderMiniMap();
  // Story-specific panels
  updateEcoUI();
  updateDivineUI();
  updateParallelWorldUI();
  updateAldricUI();
  // Actualizar hint de revelación
  const revealHint = document.getElementById('parallel-reveal-hint');
  if (revealHint && G.storyId === 'precio_reino') {
    const hints = [
      'Aún no sabes nada de esto.',
      'Algo se siente diferente. No sabes qué.',
      'Hay evidencia. No quieres creerla.',
      'Lo sabes. Y no puedes deshacerlo.',
    ];
    revealHint.textContent = hints[G.parallelRevealLevel || 0];
  }
  // Actualizar última noticia de Aldric en sidebar
  const aldricNewsSidebar = document.getElementById('aldric-last-news-sidebar');
  if (aldricNewsSidebar && G.storyId === 'mas_rapido') {
    aldricNewsSidebar.textContent = G.aldricProgress.lastNews || 'Esperando noticias del héroe…';
  }
  updateScarUI();
  updateCurseUI();
  updateLoopUI();
  updateKisakiUI();
  updateArcUI();
  updateAnchorsUI();
  updateWorldFlagsUI();
  updateMobileHUD();
}

// ─────────────────────────────────────
// ANCHORS UI
// ─────────────────────────────────────
function updateAnchorsUI() {
  const list = document.getElementById('anchors-list');
  if (!list) return;
  if (!G.anchors || G.anchors.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.62rem;font-style:italic;padding:4px;line-height:1.5">La historia aún no ha dejado cicatrices en tu memoria...</div>';
    return;
  }

  const emotionColor = {
    traicion:'#e74c3c', perdida:'#9b72cf', revelacion:'#d4af37',
    victoria:'#44ff88', promesa:'#f0c040', encuentro:'#b894e8',
    ira:'#ff6644', culpa:'#aa6688', esperanza:'#88ddff',
    miedo:'#cc88ff', amor:'#ff8fa3', incredulidad:'#aaaaaa', determinacion:'#ffaa44',
  };
  const typeIcon = {
    traicion:'🗡️', perdida:'🕯️', revelacion:'👁️', victoria:'⚡',
    promesa:'🤝', encuentro:'✨', ira:'🔥', culpa:'⛓️',
    esperanza:'🌟', miedo:'🌑', amor:'💜', incredulidad:'❓', determinacion:'⚔️',
  };

  list.innerHTML = [...G.anchors].reverse().map(a => {
    const color = emotionColor[a.emotion] || 'var(--lavender)';
    const icon  = typeIcon[a.type] || '◈';
    return `<div style="
      padding: 6px 8px; margin-bottom: 5px;
      border-left: 2px solid ${color};
      background: rgba(255,255,255,0.02);
      border-radius: 2px;
    ">
      <div style="font-family:'JetBrains Mono',monospace;font-size:0.5rem;color:${color};letter-spacing:0.1em;margin-bottom:3px;opacity:0.8">
        ${icon} T${a.turn} · ${(a.type||'').toUpperCase()}${a.npc ? ` · ${a.npc}` : ''}
      </div>
      <div style="font-family:'Crimson Pro',serif;font-style:italic;font-size:0.78rem;color:var(--text2);line-height:1.4">
        "${a.summary}"
      </div>
    </div>`;
  }).join('');
}

// ─────────────────────────────────────
// ARC UI
// ─────────────────────────────────────
function updateArcUI() {
  const arc = G.arc;
  if (!arc) return;

  // Act pips
  const actLabels = ['', 'I', 'II', 'III'];
  for (let i = 1; i <= 3; i++) {
    const pip = document.getElementById(`arc-act-${i}`);
    if (pip) pip.style.background = i <= arc.act ? 'var(--lavender)' : 'var(--border2)';
  }
  const actLabel = document.getElementById('arc-act-label');
  if (actLabel) actLabel.textContent = actLabels[arc.act] || 'I';

  // Tension bar
  const tensionBar = document.getElementById('arc-tension-bar');
  const tensionVal = document.getElementById('arc-tension-val');
  if (tensionBar) {
    const pct = (arc.tension / 10) * 100;
    tensionBar.style.width = pct + '%';
    // Color shifts from lavender → crimson as tension rises
    const r1 = Math.round(155 + (192 - 155) * arc.tension / 10);
    const g1 = Math.round(114 + (57  - 114) * arc.tension / 10);
    const b1 = Math.round(207 + (43  - 207) * arc.tension / 10);
    tensionBar.style.background = `linear-gradient(90deg, rgb(${r1},${g1},${b1}), var(--crimson))`;
  }
  if (tensionVal) tensionVal.textContent = `${arc.tension}/10`;

  // Looming threat
  const loomWrap = document.getElementById('arc-looming-wrap');
  const loomText = document.getElementById('arc-looming-text');
  if (loomWrap && loomText) {
    if (arc.looming) {
      loomWrap.style.display = 'block';
      loomText.textContent = arc.looming;
    } else {
      loomWrap.style.display = 'none';
    }
  }

  // Pending twist badge
  const twistBadge = document.getElementById('arc-twist-badge');
  if (twistBadge) twistBadge.style.display = arc.pendingTwist ? 'block' : 'none';
}

// ─────────────────────────────────────
// STORY RENDERING
// ─────────────────────────────────────
let _storyTurn = 0; // turno global de narrativa

function _dimOldEntries() {
  const box = document.getElementById('story-content');
  // Solo dimmear entradas de hace 4+ turnos — las 3 más recientes siempre visibles
  box.querySelectorAll('.story-entry[data-turn]').forEach(el => {
    const age = _storyTurn - parseInt(el.dataset.turn || 0);
    if (age >= 4 && !el.classList.contains('dimmed')) {
      el.classList.add('dimmed');
    }
  });
}

function _appendEntry(div) {
  _storyTurn++;
  div.dataset.turn = _storyTurn;
  _dimOldEntries();
  const box = document.getElementById('story-content');
  box.appendChild(div);
  scrollStory(div);
}

function addStory(text, type = 'narrator') {
  const div = document.createElement('div');
  div.className = `story-entry ${type}`;
  // time_skip usa texto inline para respetar layout flex
  if (type === 'time_skip') {
    div.innerHTML = `<p>${text}</p>`;
  } else {
    div.innerHTML = `<p>${text.replace(/\n/g, '<br>')}</p>`;
  }
  _appendEntry(div);
}

// ── STREAMING UI ──────────────────────────────────────────
let _streamingEntry = null;

function addStreamingEntry() {
  removeStreamingEntry();
  const div = document.createElement('div');
  div.className = 'story-entry narrator streaming-entry';
  div.id = 'streaming-entry';
  div.innerHTML = '<p></p>';
  _appendEntry(div);
  _streamingEntry = div;
  scrollStory();
}

function updateStreamingEntry(textOrRaw) {
  if (!_streamingEntry) return;
  // Si el texto parece JSON parcial, renderizamos todos los campos conocidos.
  const hasJson = textOrRaw.includes('"narration"') || textOrRaw.includes('"dialogue"') || textOrRaw.includes('"systemMessage"');
  const html = hasJson ? renderPartialResponse(textOrRaw) : textOrRaw.replace(/\n/g, '<br>');
  _streamingEntry.querySelector('p').innerHTML = html;
  scrollStory();
}

function removeStreamingEntry() {
  if (_streamingEntry) {
    _streamingEntry.remove();
    _streamingEntry = null;
  }
}

function extractPartialNarration(raw) {
  // Intenta extraer el campo narration de un JSON posiblemente incompleto.
  // Ahora delega en narrative.js, que soporta comillas escapadas y strings truncados.
  const partial = extractPartialResponse(raw);
  return partial.narration || '';
}

function renderPartialResponse(raw) {
  // Renderiza los campos de texto disponibles en el JSON parcial para streaming.
  const p = extractPartialResponse(raw);
  const parts = [];
  const push = (text, cls) => { if (text) parts.push(`<div class="story-partial ${cls}">${text.replace(/\n/g, '<br>')}</div>`); };
  push(p.flashback, 'flashback');
  push(p.dream,     'dream');
  push(p.vision,    'vision');
  push(p.revelation,'revelation');
  push(p.whisper,   'whisper');
  push(p.time_skip, 'time_skip');
  push(p.narration, 'narrator');
  push(p.dialogue,  'dialogue');
  push(p.systemMessage, 'system');
  push(p.memory,    'memory');
  return parts.join('');
}

export function addSystem(text) {
  const div = document.createElement('div');
  div.className = 'story-entry system';
  div.innerHTML = `<p>${text}</p>`;
  _appendEntry(div);
}

function addChoiceEcho(text) {
  const div = document.createElement('div');
  div.className = 'story-entry choice';
  div.innerHTML = `<p>${text}</p>`;
  _appendEntry(div);
}

// Renders flashback / dream / vision entries
function addMemoryEntry(text, type) {
  const div = document.createElement('div');
  div.className = `story-entry ${type}`;
  div.innerHTML = `<p>${text.replace(/\n/g, '<br>')}</p>`;
  _appendEntry(div);
  scrollStory();
}

function setSceneLabel(text) {
  document.getElementById('scene-label').textContent = `▸ ${text.toUpperCase()}`;
}

function scrollStory(targetEl) {
  const box = document.getElementById('story-box');
  if (!box) return;
  // Siempre scroll al fondo — el cálculo con getBoundingClientRect
  // se desaliena cuando el combat-panel está activo y cambia la altura del box
  setTimeout(() => {
    box.scrollTop = box.scrollHeight;
  }, 60);
}

function setLoading(v) {
  G.isLoading = v;
  document.getElementById('loading-indicator').style.display = v ? 'block' : 'none';
  document.getElementById('send-btn').disabled = v;
  document.getElementById('player-input').disabled = v;
  if (v) scrollStory();
}

// ─────────────────────────────────────
// QUICK ACTIONS
// ─────────────────────────────────────
export function setQuickActions(actions) {
  const qa = document.getElementById('quick-actions');
  qa.innerHTML = actions.map(a =>
    `<button class="quick-btn" onclick="quickAct(this)" data-text="${a}">${a}</button>`
  ).join('');
}

function quickAct(el) {
  document.getElementById('player-input').value = el.dataset.text;
}

// ─────────────────────────────────────
// AI CALL
// ─────────────────────────────────────
// ─────────────────────────────────────
// JSON REPAIR / PARTIAL EXTRACTION (narrative.js)
// ─────────────────────────────────────

// ─────────────────────────────────────
// SYSTEM PROMPT BUILDER
// ─────────────────────────────────────
/**
 * Construye un bloque de contexto de WorldMemory relevante para la historia actual.
 * REGLA ESTRICTA: solo se inyectan eventos del storyId actual o eventos globales.
 * Nunca se cruza contenido de otra historia salvo que esté marcado explícitamente como global.
 */
function buildWorldMemoryContext() {
  initWorldMemory();
  const memory = getWorldMemory();
  const events = (memory.events || []).slice(-30);
  const currentSid = G.storyId;

  const relevant = events.filter(e => {
    if (e.global === true) return true;
    if (!e.storyId || e.storyId === currentSid) return true;
    return false;
  });

  if (relevant.length === 0) return '';

  // Limitar a los 6 más recientes para no saturar el prompt
  const selected = relevant.slice(-6);
  const lines = selected.map(e => `- Día ${e.day}: ${e.title}. ${e.desc}`);
  return `\n═══ MEMORIA DEL MUNDO (relevante para esta historia) ═══\n${lines.join('\n')}\n═══════════════════════════════════════════════════════\n`;
}

function buildSystemPrompt() {
  const cls = CLASSES[G.playerClass] || {};
  const equipBonus = getEquipBonuses();
  const npcSummary = (G.npcs||[]).length
    ? (G.npcs||[]).filter(n => n.status !== 'dead').slice(0,8).map(n => {
        const mem = n.memory?.length ? ` ‹${n.memory[n.memory.length-1].text}›` : '';
        const loc = n.location ? ` @${n.location}` : '';
        const mood = n.mood ? ` mood:${n.mood}` : '';
        return `${n.name}(${n.role},${n.relation},af:${n.affinity}${mood}${loc}${mem})`;
      }).join('; ')
    : 'ninguno';
  const npcDead = (G.npcs||[]).filter(n => n.status === 'dead').map(n => n.name).join(', ') || null;
  const keyChoicesSummary = (G.keyChoices||[]).length ? G.keyChoices.slice(-5).map(c => c.text).join('; ') : 'ninguna';
  const moralLabel = G.morality >= 80 ? 'Luminoso' : G.morality >= 60 ? 'Noble' : G.morality >= 40 ? 'Equilibrio' : G.morality >= 20 ? 'Sombrío' : 'Oscuro';
  const equipSummary = ['weapon','armor','accessory'].map(s => {
    const eq = G.equipment[s];
    if (!eq) return `${s}:vacío`;
    const fx = eq.effect ? ` [${eq.effect.type}:${eq.effect.value}]` : '';
    const q  = eq.quality && eq.quality !== 'common' ? ` (${eq.quality})` : '';
    return `${s}:${eq.name}${q}(+${eq.bonus}${eq.stat}${fx})`;
  }).join(', ');
  const zoneName = ZONES[G.currentZone]?.name || getActiveZones()[G.currentZone]?.name || G.currentZone;
  const discoveredZoneNames = G.discoveredZones.map(z => ZONES[z]?.name || getActiveZones()[z]?.name || z).join(', ');

  const story = STORIES_DATA[G.storyId] || STORIES_DATA["umbral"];
  const storyCtx = story.systemContext || STORIES_DATA["umbral"].systemContext;

  // Story-specific mechanics context
  let storyMechanics = '';
  const sid = G.storyId;

  if (sid === 'eco') {
    const ecoNames = (G.ecos||[]).length ? (G.ecos||[]).map(e=>e.name).join(', ') : 'ninguno aún';
    storyMechanics = `
SISTEMA ECO ACTIVO — Ecos despertados (${(G.ecos||[]).length}/6): ${ecoNames}
Interferencia actual: ${G.ecoInterference ? G.ecoInterference.ecoName : 'ninguna'}

MECÁNICAS ECO — OBLIGATORIAS:
- Ecos: conciencias de los 6 invocados anteriores que viven dentro del jugador. Voces en [cursiva entre corchetes].
- Orden de despertar: 1.Kael(guerrero,trauma:aplastado) 2.Lira(maga,trauma:traicionada) 3.Sael(niño,trauma:oscuridad) 4.Vorn(guerrero furioso,trauma:traición del reino,CONFLICTIVO-quiere el cuerpo) 5.Sera(diplomática,trauma:silenciada) 6.Sexto(espejo del jugador)
- "ecoAwaken":{id,name,icon,trauma,abilityName,color} — para despertar un Eco (uno a la vez en orden)
- "ecoInterference":{ecoName,description} — cuando un Eco toma control brevemente`;

  } else if (sid === 'dios_roto') {
    storyMechanics = `
SISTEMA DIVINO ACTIVO: Fragmentos=${G.divineFragments} | Estabilidad=${G.divinePowerStability}/100 | Bursts=${G.divineBursts} | Nombre=${G.godName||'desconocido'}

MECÁNICAS DIVINAS — OBLIGATORIAS:
- 3 facciones: Justicieros(veneran), Temerosos(temen), Exterminadores(quieren matarlo)
- Antagonista: SORVAEL, dios plateado que ocupa su lugar hace 33 años
- "divineFragment":{name,memory} — fragmento de memoria divina. SOLO en: contacto con objetos/lugares sagrados, NPC que lo conocía como dios, exploración deliberada del pasado. NUNCA en acciones cotidianas. Máx 1 cada 4-5 turnos.
- "divineBurst":{description,stabilityGain} — poder descontrolado. SOLO en crisis extrema (HP<30% o momento narrativo excepcional)`;

  } else if (sid === 'cicatriz') {
    storyMechanics = `
SISTEMA DE CICATRICES ACTIVO: Cicatrices=${G.scars} | Poder acumulado=${G.scarPower}

MECÁNICAS — OBLIGATORIAS:
- Cada muerte del jugador deja una cicatriz física visible y da +2 de poder permanente
- Las cicatrices son LEGIBLES: cualquier NPC entrenado puede ver cuántas muertes has tenido
- Cuantas más cicatrices, más el mundo te teme y más "Coleccionistas" te cazan
- Para registrar una cicatriz tras una muerte: usa "addStatus":["Nueva Cicatriz"] y menciona en narración el número total
- Los Coleccionistas empiezan a aparecer tras la 3ra cicatriz. El Coleccionista principal tras la 7ma.
- Las cicatrices también brillan en momentos de peligro extremo — funcionan como detector de amenazas`;

  } else if (sid === 'maldicion') {
    storyMechanics = `
MALDICIÓN ACTIVA: Días restantes=${G.curseDaysLeft}/21 | Corrupción visible=${G.curseProgress}%

MECÁNICAS — OBLIGATORIAS:
- El jugador tiene 21 días narrativos antes de ser consumido por la maldición
- Cada capítulo consume aproximadamente 3 días. Menciona cuántos quedan en momentos dramáticos
- La maldición da acceso a poderes oscuros (puedes dar habilidades o skills oscuras) pero corroe el cuerpo
- El rey de Aldenmoor está a salvo y quiere que el jugador desaparezca antes de que la verdad salga
- Para indicar que pasaron días: usa "timeAdvance":true y menciona en narración cuántos días quedan
- La fuente original de la maldición está enterrada hace 300 años — revelar pistas gradualmente`;

  } else if (sid === 'excavacion') {
    storyMechanics = `
CAPA ACTUAL: 7 (objetivo: llegar a Capa 1 y la superficie)

MECÁNICAS — OBLIGATORIAS:
- Las capas del mundo subterráneo: 7(ruinas antiguas,base) → 6(florecimiento extraño) → 5(habitan mutados) → 4(tecnología pre-existente) → 3(el secreto central) → 2(los guardianes) → 1(la puerta a la superficie)
- Cada capa tiene su propio ecosistema, cultura y peligros únicos
- Los habitantes de Capa 7 llevan generaciones aquí y tienen su propia cultura
- El mundo de arriba SABE que el jugador está aquí y no quiere que regrese
- Avanzar de capa es un evento de capítulo mayor — descríbelo como cruzar un umbral sin retorno
- Lo que fue enterrado tiene razones para seguir enterrado — revelar el secreto gradualmente`;

  } else if (sid === 'replica') {
    storyMechanics = `
RÉPLICAS ANTERIORES: El Primero=Héroe legendario (desaparecido) | El Segundo=Villano mayor (desaparecido)
Ambos desaparecieron el mismo día. Nadie sabe por qué.

MECÁNICAS — OBLIGATORIAS:
- El mundo reacciona al jugador según qué réplica recuerda más: veneración(héroe) vs miedo(villano)
- Hay facciones de ambos lados que reclaman lealtad al jugador
- El jugador puede construir su propio camino o investigar la desaparición simultánea
- La verdad: los dos anteriores descubrieron algo sobre el mundo que los obligó a desaparecer juntos
- Revelar esta verdad gradualmente — es el misterio central de la historia`;

  } else if (sid === 'precio_reino') {
    const revealLabels = ['ninguna (el jugador no sabe nada)', 'rumores vagos llegan al jugador', 'evidencia concreta encontrada', 'certeza total — el jugador lo sabe'];
    const stateDesc = {
      intacto:       'el mundo paralelo aún no muestra daño visible',
      deteriorando:  'el mundo paralelo muestra señales de agotamiento',
      crisis:        'el mundo paralelo está en crisis activa — hay sufrimiento real',
      agonizante:    'el mundo paralelo está al borde del colapso — el tiempo se acaba',
    };
    storyMechanics = `
COSTO ACUMULADO — DATOS REALES:
- Daño al mundo paralelo: ${Math.round(G.parallelWorldDmg||0)}/100%
- Estado del mundo paralelo: ${G.parallelWorldState||'intacto'} — ${stateDesc[G.parallelWorldState]||''}
- Nivel de revelación: ${G.parallelRevealLevel||0}/3 — ${revealLabels[G.parallelRevealLevel||0]}
- Eventos de daño registrados: ${G.parallelWorldEvents?.length||0}

MECÁNICAS — OBLIGATORIAS:
- Cada acción del jugador drena lentamente al mundo paralelo. No hay forma de evitarlo mientras exista aquí.
- Revelación GRADUAL según nivel: 0=no mencionar, 1=pistas extrañas/sueños/rumores, 2=evidencia concreta, 3=el jugador lo sabe con certeza
- El reino lo hizo conscientemente porque no había otra opción — no hay villano, solo una decisión terrible
- El estado actual "${G.parallelWorldState||'intacto'}" debe reflejarse sutilmente en la narración si es 'crisis' o 'agonizante'
- Si el jugador intenta DETENER el daño activamente, usa "moralityShift":-5 para reflejar que resiste
- Si acepta y sigue, usa "moralityShift":+3
- El dilema central: continuar (condenando al otro mundo) vs buscar alternativa (que puede no existir)`;

  } else if (sid === 'sistema_roto') {
    storyMechanics = `
BUG LEVEL: ${G.bugLevel}/10 | Bugs registrados: ${(G.bugLog||[]).length}

MECÁNICAS — OBLIGATORIAS:
- El Sistema tiene un bug crítico con el jugador. Su clase es ERROR, sus stats son inestables.
- Los bugs producen efectos ALEATORIOS: a veces ridículos (ataques que sanan al enemigo), a veces increíblemente poderosos
- Los Administradores Divinos (Nº1=jefe nervioso, Nº2=optimista, Nº3=en negación) intentan parcharlo y empeoran todo
- TONO: CÓMICO Y META. El jugador y los NPCs son conscientes del absurdo. Lean el humor.
- Para un efecto de bug: descríbelo en narración con humor y úsalo como "systemMessage" en el JSON
- Los bugs se vuelven más extremos conforme avanza la historia — BugLevel sube con cada capítulo`;

  } else if (sid === 'reputacion') {
    storyMechanics = `
REPUTACIÓN ACTUAL: 0 días en el mundo, leyenda de años acumulada por el Doble

MECÁNICAS — OBLIGATORIAS:
- En cada nuevo pueblo hay una versión diferente de "lo que hizo el forastero de tu cara"
- El Doble real sigue en algún lugar del mundo acumulando más leyendas
- El jugador puede USAR la reputación (intimidar, pedir favores) o DESMENTIRLA (creando confusión)
- Las personas que conocieron al Doble reaccionan con afecto, miedo, o reclamos según su experiencia
- TONO: absurdo y cómico. Las leyendas son ridículas y contradictorias. El humor es intencional.
- El encuentro con el Doble real ocurre en Cap 6 — revelar pistas de su ubicación gradualmente`;

  } else if (sid === 'paralelo') {
    storyMechanics = `
EL PARALELO: La versión del jugador que tomó las decisiones no tomadas. Compañero involuntario.

MECÁNICAS — OBLIGATORIAS:
- El Paralelo es un personaje NPC constante con presencia en toda la historia
- Tiene todo lo que el jugador eligió no tener: relaciones distintas, habilidades distintas, perspectivas distintas
- La tensión no es violenta — es la incomodidad de verse reflejado en quien podrías haber sido
- Al final, el mundo solo puede sostener a uno de los dos — esta verdad se revela en Cap 5
- El Paralelo NO es el villano: también es el jugador, también tiene razones, también tiene dudas
- El duelo final es emocional, no de combate`;

  } else if (sid === 'mundo_recuerda') {
    storyMechanics = `
ANCESTRO: llegó hace siglos, se quedó, no regresó. Su legado tiene dos caras: adoración y deuda.

MECÁNICAS — OBLIGATORIAS:
- Inmortales y ancianos que conocieron al Ancestro reaccionan con amor viejo y dolor sin resolver
- El Ancestro fue amado Y cometió un error catastrófico que nadie ha perdonado del todo
- El jugador hereda ambas partes: la veneración y la deuda pendiente
- La historia revela QUÉ pasó realmente con el Ancestro — fue una elección voluntaria
- Revelar el error del Ancestro gradualmente — es el núcleo emocional de la historia`;

  } else if (sid === 'regresa') {
    storyMechanics = `
REGRESA: El jugador ya conoce este mundo. Lleva 10 años fuera.

MECÁNICAS — OBLIGATORIAS:
- El jugador empieza fuerte pero el mundo cambió — sus aliados envejecieron, algunos murieron
- Personas que conocía tomaron caminos inesperados durante su ausencia
- La amenaza actual está conectada con algo que el jugador dejó sin resolver en la primera aventura
- El jugador tiene VENTAJA de conocimiento del mundo pero DESVENTAJA de que el mundo evolucionó sin él
- Los reencuentros son el centro emocional — cada uno tiene peso, tiempo perdido y expectativas diferentes`;

  } else if (sid === 'extrano_familiar') {
    storyMechanics = `
EIRAN: conoce al jugador "de toda la vida". El jugador no recuerda nada de él. La evidencia es real.

MECÁNICAS — OBLIGATORIAS:
- Eiran aparece regularmente — es el NPC central de esta historia
- Tiene evidencia genuina: objetos compartidos, cartas "escritas por el jugador", recuerdos detallados
- La asimetría emocional es el núcleo: para Eiran es una amistad profunda, para el jugador un desconocido
- La verdad de la conexión se revela en Cap 5 — no es lo que ninguno imagina
- Desarrolla la relación lentamente: el jugador aprende a confiar mientras Eiran aprende a no asumir`;

  } else if (sid === 'doscientos_anos') {
    storyMechanics = `
PODER ACUMULADO: 200 años de poder sellado. El jugador es extraordinariamente fuerte.
Los culpables directos están muertos. Sus herederos y legados siguen vivos y prósperos.

MECÁNICAS — OBLIGATORIAS:
- El jugador tiene stats elevados pero el mundo que odia ya no existe — los objetos del odio son sombras heredadas
- Los descendientes de quienes lo traicionaron van de la culpa heredada a la ignorancia total
- La pregunta no es SI puede destruirlos (puede) sino si destruir legados de muertos repara algo
- El alineamiento moral rastrea qué versión de justicia persigue el jugador
- Revelar gradualmente la complejidad de los herederos — algunos son genuinamente inocentes`;

  } else if (sid === 'tres_heroes') {
    storyMechanics = `
TRAICIÓN: Davan y Rell lo encerraron. Llevan semanas de ventaja. Ya son héroes oficiales.
El mundo cree que el tercer invocado murió en el ritual.

MECÁNICAS — OBLIGATORIAS:
- El jugador debe construirse camino en un mundo que ya tiene sus héroes asignados
- Davan y Rell saben que el jugador sobrevivió y tienen miedo — pueden intentar terminar el trabajo
- El mundo reacciona al jugador como "el que no debería existir" — incómodo, inconveniente
- La revelación de la traición al mundo ocurre en Cap 5 — hasta entonces el jugador actúa en las sombras
- El jugador puede decidir si quiere exposición pública o prefiere operar sin que lo reconozcan`;

  } else if (sid === 'espejo') {
    storyMechanics = `
CORRUPCIÓN GRADUAL: El jugador adopta métodos de quien lo destruyó. Sin excepciones.

MECÁNICAS — OBLIGATORIAS:
- El alineamiento moral BAJA gradualmente — es la mecánica central de esta historia
- Cada decisión "razonable y pequeña" acumula. No hay caída dramática, solo erosión.
- Los NPCs que el jugador respetaba empiezan a reaccionar diferente conforme baja la moralidad
- En momentos clave (Cap 3, Cap 5, Cap 7) el sistema muestra al jugador exactamente en qué se ha convertido
- El objetivo final no es matar al antagonista — es hacer que el mundo enfrente su complicidad
- La victoria pírrica es válida y posible — es parte del diseño`;

  } else if (sid === 'elegido_oscuro') {
    storyMechanics = `
VAERETH: el Señor Oscuro. Motivación: desmantelar el sistema de castas. No es malvado — está convencido.
ALDRIC: el héroe oficial. Defiende el sistema sin cuestionarlo. Genuinamente bueno, genuinamente equivocado.

MECÁNICAS — OBLIGATORIAS:
- El jugador tiene acceso a AMBAS perspectivas — conoce a ambos líderes, entiende ambos argumentos
- NUNCA le digas al jugador quién tiene razón — esa decisión es suya
- El alineamiento moral no es el eje central aquí: ambas opciones tienen costos y beneficios reales
- Muestra consecuencias reales de ambos lados sin juicio narrativo
- La decisión final del jugador en Cap 7 define el mundo — ambos finales son válidos`;

  } else if (sid === 'mas_rapido') {
    storyMechanics = `
ALDRIC — ESTADO REAL:
- Favor del mundo hacia Aldric: ${G.aldricProgress.worldFavor}/100
- Nivel de amenaza: ${G.aldricProgress.threatLevel}/3
- Eventos recientes de Aldric: ${G.aldricProgress.events.slice(-3).map(e=>e.summary).join(' | ') || 'ninguno aún'}
- Zonas que Aldric completó: ${G.aldricProgress.zonesCleared?.join(', ') || 'ninguna todavía'}
- Última noticia: ${G.aldricProgress.lastNews || 'desconocida'}

MECÁNICAS — OBLIGATORIAS:
- Aldric avanza AUTÓNOMAMENTE cada 4 turnos — sus noticias llegan al jugador como líneas ambientales
- El jugador puede ir más rápido usando métodos que Aldric rechazaría (sin restricciones morales)
- El mundo registra AMBOS avances — referencia el favor actual (${G.aldricProgress.worldFavor}/100) en momentos clave
- Si worldFavor > 70: el mundo claramente prefiere a Aldric, los NPCs lo mencionan
- Si worldFavor < 30: el jugador está ganando la narrativa del mundo
- Al final (Cap 7): el mundo elige a quién respaldar según worldFavor acumulado`;

  } else if (sid === 'monstruo_del_heroe') {
    storyMechanics = `
SOREL: el Gran Héroe. Vivo, venerado, sin haber pagado nada. La Región Gris fue su "costo necesario".
El jugador creció en esa región — sus poderes VIENEN de la corrupción que Sorel liberó.

MECÁNICAS — OBLIGATORIAS:
- El jugador tiene poderes únicos derivados de la corrupción — distintos a las clases normales
- El objetivo no es matar a Sorel sino hacer que el mundo ENFRENTE lo que eligió ignorar
- El mundo tiene inversión emocional en la leyenda de Sorel — les costará aceptar la verdad
- La estrategia del jugador es evidencia y exposición, no solo fuerza
- Sorel genuinamente se cree el héroe — nunca pensó en la Región Gris como personas, solo como costo`;

  } else if (sid === 'aventurero') {
    storyMechanics = `
AVENTURERO DESDE CERO — SISTEMA DE GREMIO ACTIVO
Rango actual: ${G.level <= 2 ? 'F' : G.level <= 4 ? 'E' : G.level <= 6 ? 'D' : G.level <= 8 ? 'C' : G.level <= 11 ? 'B' : G.level <= 14 ? 'A' : G.level <= 17 ? 'S' : G.level <= 19 ? 'SS' : 'SSS+'} (Nivel ${G.level})
Misiones completadas estimadas: ${G.turn > 0 ? Math.floor(G.turn/3) : 0} | Reputación en Miredan: ${G.morality >= 65 ? 'positiva' : G.morality >= 35 ? 'neutral' : 'negativa'}

SISTEMA DE MISIONES — OBLIGATORIO:
- CADA 2–3 turnos narrativos debe haber disponibilidad de una misión nueva en el tablón o un NPC que ofrezca trabajo.
- Las misiones tienen rango (F/E/D/C/B/A/S), paga en oro proporcional al riesgo y consecuencias narrativas reales.
- Misiones de rango F-E: exterminar plagas, recoger hierbas, escolta de carros, mensajería. Paga 2–10 monedas de oro.
- Misiones de rango D-C: cuevas de monstruos, bandidos organizados, custodiar nobles. Paga 15–80 monedas de oro.
- Misiones de rango B-A: dungeon clearing, amenazas al reino, cazas de criaturas raras. Paga 100–500 monedas de oro.
- Misiones de rango S+: amenazas a escala nacional, monstruos legendarios, misiones del Consejo Real. Paga en equipamiento y tierras.
- Misiones fallidas tienen consecuencias: reputación dañada, deudas con el Gremio, o enemigos creados.

SISTEMA DE RANGO — OBLIGATORIO:
- El rango sube cuando la narrativa lo justifica: hazañas impresionantes, misiones completadas de rango superior, reconocimiento del Gremio.
- Cada subida de rango es un EVENTO: ceremonia pública o privada, reacción de NPCs que antes te ignoraban, nuevas puertas abiertas.
- Los aventureros del rango superior pueden bloquear el ascenso del jugador por política interna o celos.
- El Maestro de Gremio Cedric solo nota al jugador cuando llega a rango C.

NPCS FIJOS DEL GREMIO:
- LIRA (receptionist): 24 años, cabello castaño recogido, ojeras permanentes. Creyó en el jugador desde el primer día sin razón obvia. No lo dice nunca directamente — solo le asigna las mejores misiones de su rango cuando puede.
- CEDRIC (Maestro del Gremio Central): 55 años, cicatriz en la mandíbula, ex-aventurero de rango A. Pragmático. No da segundas oportunidades sin razón. Si el jugador llega a rango C, Cedric lo prueba antes de reconocerlo.
- VANCE (aventurero rango B, veterano): primer obstáculo social. Desprecia a los de rango bajo por principio. Si el jugador lo supera en rango, su relación puede ir en varias direcciones.
- TESSA (aventurero rango D, que ascendió antes que el jugador): amistosa o rival según las decisiones del jugador. Conoce los trucos de las misiones D.

HABILIDAD OCULTA — DESPERTAR BAJO PRESIÓN:
- Cuando el jugador llega a HP crítico (<20%) en combate o enfrenta una muerte narrativa segura, su habilidad oculta se activa involuntariamente.
- La habilidad no tiene nombre. Los magos del Gremio no saben qué es. Hace algo distinto cada vez.
- Con cada activación la habilidad se vuelve más controlable. Esto es lo que lo hace diferente.
- NO revelar la naturaleza exacta de la habilidad prematuramente — construir el misterio durante al menos 5 activaciones.

TONO OBLIGATORIO:
- La progresión se siente ganada — cada rango debe costar algo real (tiempo, sacrificio, decisión difícil).
- El mundo no lo espera — mientras el jugador sube, el mundo sigue. Otras aventuras pasan sin él.
- La satisfacción de que alguien que antes lo ignoró lo mire diferente es el corazón emocional de la historia.`;

  } else if (sid === 'aistair') {
    const aistairLoop = G.loopCount || 0;
    const aistairCicatrices = G.scars || 0;
    const aistairPiso =
      G.currentZone === 'boca_aistair' || G.currentZone === 'corredor_huesos' || G.currentZone === 'camara_eco' || G.currentZone === 'sala_trampas' || G.currentZone === 'refugio_supervivientes' ? 'Piso 1–3' :
      G.currentZone === 'piso4_ruinas' || G.currentZone === 'galeria_bestias' ? 'Piso 4–7' :
      G.currentZone === 'piso8_laberinto' || G.currentZone === 'sala_cristales' ? 'Piso 8–12' :
      G.currentZone === 'piso13_construccion' || G.currentZone === 'camara_sacrificio' ? 'Piso 13–19' :
      G.currentZone === 'piso20_corazon' || G.currentZone === 'la_puerta' ? 'Piso 20 — El Corazón' : 'Piso 1';
    storyMechanics = `
MAZMORRA DE AISTAIR — DUNGEON DE 20 PISOS
Loop de retorno #${aistairLoop} | Cicatrices acumuladas: ${aistairCicatrices} | Zona actual: ${aistairPiso}
Humanidad del jugador: ${G.morality >= 65 ? 'intacta — todavía recuerda quién era' : G.morality >= 35 ? 'erosionada — Aistair lo está cambiando' : 'fragmentada — queda poca distancia entre él y lo que mata'}
Memorias de muertes anteriores: ${(G.loopMemories||[]).length > 0 ? (G.loopMemories||[]).slice(-3).join(' | ') : 'primera bajada — sin muertes aún'}

QUÉ ES AISTAIR — OBLIGATORIO ENTENDER:
Aistair NO es una cárcel convencional. Es un dungeon de 20 pisos construido por el primer rey hace 400 años por razones que nadie entiende del todo. Cada piso es un ecosistema distinto: criaturas que evolucionaron en aislamiento, trampas mecánicas y mágicas antiguas, ruinas de civilizaciones anteriores, salas con propósitos que no tienen nombre en ningún idioma vivo. La condena a Aistair significa: se abre una puerta en lo alto, te arrojan, la puerta se cierra. Técnicamente puedes salir si llegas al Piso 20 y abres La Puerta del Fondo. En 400 años nadie lo ha logrado.

MECÁNICA DE PUNTO DE RETORNO — OBLIGATORIA:
- Cuando el jugador muere, regresa al último "punto seguro" que estableció conscientemente (una sala despejada, un campamento, una zona sin amenaza activa).
- La muerte deja MARCA FÍSICA: suma 1 cicatriz (G.scars+1) y reduce HP máximo en 3 puntos permanentemente. Pero cada cicatriz también suma scarPower (+2 a un stat al azar) — Aistair destruye y forja al mismo tiempo.
- El jugador recuerda TODO lo que ocurrió antes de morir: patrones del enemigo que lo mató, información que obtuvo, errores cometidos. Es su ventaja real.
- Los supervivientes del dungeon no recuerdan sus muertes, pero perciben que "volvió diferente". Algunos lo temen por eso.
- Registra cada muerte con systemMessage: "⛓️ [PUNTO DE RETORNO — LOOP ${aistairLoop+1}] Cicatriz ${aistairCicatrices+1} grabada. ${G.scene}."

MECÁNICA DE DESGASTE — OBLIGATORIA:
- El dungeon consume. Cada 4–5 turnos sin conseguir comida, agua o descanso, el HP máximo baja 5 puntos permanentes (hasta el siguiente descanso en lugar seguro).
- Los recursos se encuentran en el dungeon: cadáveres de monstruos, campamentos abandonados por condenados anteriores, plantas en las cavernas de los pisos más profundos.
- El Refugio de los Caídos (Piso 1) es el primer punto de recursos conocido — si el jugador llega ahí.

ESTRUCTURA DE PISOS — CADA UNO ES UN MUNDO:
- Pisos 1–3 (Boca): cavernas naturales con hongos bioluminiscentes. Trampas mecánicas antiguas. Criaturas de dificultad media. Algunos supervivientes antiguos que no bajan más.
- Pisos 4–7 (Ruinas Vivas): restos de una civilización pre-Aistair. Sus guardianes construidos siguen activos. El ambiente cambia de roca a piedra labrada.
- Pisos 8–12 (El Laberinto): la geografía cambia. Los pasillos se reconfiguran lentamente — el mapa de ayer miente hoy. Criaturas que cazan por sonido y calor, no por vista.
- Pisos 13–19 (La Construcción del Rey): demasiado ordenado para ser natural, demasiado oscuro para ser un palacio. Lo que el primer rey construyó aquí abajo tiene propósito. Todavía funciona.
- Piso 20 (El Corazón): donde Aistair tiene conciencia. No un guardián — la mazmorra misma. La Puerta está aquí.

SUPERVIVIENTES DEL DUNGEON:
- WREN: lleva 11 años en los Pisos 1–3. Sabe todo sobre las primeras capas. No baja más — algo le pasó en el Piso 4 que no cuenta. Comercia información a cambio de recursos.
- EL ARQUITECTO: nadie sabe su nombre real. Vive en los Pisos 7–8. Lleva décadas mapeando el laberinto. Sus mapas son parciales porque el laberinto cambia, pero son lo más valioso que existe en Aistair. No los regala.
- LO QUE QUEDA EN EL PISO 13: fue humano. Ya no del todo. Conoce la historia completa del primer rey y por qué construyó esto. No habla a menos que el jugador demuestre que merece saber.

ANTAGONISTAS:
- CONSEJERO MALRIK: está arriba, durmiendo bien. No sabe que el jugador puede resistir Aistair. Por ahora eso es una ventaja.
- EL DUNGEON MISMO: Aistair tiene una inteligencia difusa. No actúa directamente — pero los pisos responden a quién baja. Los condenados que solo quieren sobrevivir lo notan menos. Los que quieren salir lo notan más.

OBJETIVO — DOS FASES CLARAS:
FASE 1 — BAJAR: llegar al Piso 20 y abrir La Puerta. Cada piso es un obstáculo distinto que requiere información, no solo fuerza bruta.
FASE 2 — ARRIBA: Malrik no sabe que saliste. Esa es la única ventaja que tienes. Úsala bien.

TONO OBLIGATORIO:
- El dungeon es hostil pero no arbitrario — todo tiene lógica aunque el jugador no la entienda todavía.
- Los supervivientes del dungeon tienen sus propias razones para estar ahí. Algunos ayudan, algunos traicionan, la mayoría hace ambas cosas.
- La rabia es lo que lo trajo hasta aquí. La inteligencia es lo que lo sacará.
- Cada piso más profundo revela algo sobre Aistair y sobre el primer rey que construyó esto. La historia del dungeon es parte de la historia del jugador.`;
  } else if (sid === 'rezero') {
    const loopMemSummary = (G.loopMemories||[]).length
      ? (G.loopMemories||[]).slice(-5).join(' | ')
      : 'ninguna muerte aún';
    storyMechanics = `
RE:ZERO — ESTADO ACTUAL:
- Loop #${G.loopCount} | Checkpoint: "${G.loopCheckpoint || 'sin checkpoint aún'}"
- Muertes totales: ${G.loopCount} | Información acumulada: ${(G.loopMemories||[]).length} memorias
- Memorias recientes del jugador: ${loopMemSummary}
- Arco actual según capítulo ${G.chapter}: ${
  G.chapter <= 1 ? 'ARCO 1 — Capital Real (conocer a Emilia, recuperar el emblema)' :
  G.chapter <= 2 ? 'ARCO 2 — Mansión Roswaal (mabeasts, Rem, misterios de la mansión)' :
  G.chapter <= 3 ? 'ARCO 3 — Selección Real (Ballena Blanca, Petelgeuse, Culto de la Bruja)' :
  G.chapter <= 4 ? 'ARCO 4 — El Santuario (Echidna, Pruebas, Garfiel, Gran Conejo)' :
  G.chapter <= 5 ? 'ARCO 5 — Priestella (sitio del Culto, Regulus, Sirius)' :
  'ARCO 6+ — Corredor de Memorias y más allá'
}

MECÁNICAS OBLIGATORIAS — RE:ZERO:

1. RETORNO POR MUERTE:
   - Al morir, el jugador regresa al checkpoint. Usa "systemMessage" con texto que incluya "checkpoint" cuando se establezca uno nuevo.
   - La muerte ocurre de verdad: debe ser visceral, dolorosa, real. Nada de "casi muere".
   - Al volver, describe el regreso con las palabras: el frío, la desorientación, la memoria del dolor que los demás no saben que existe.
   - Cada muerte debe enseñar ALGO concreto: un patrón del enemigo, una traición que vendrá, un timing crítico.
   - Registra muertes con "systemMessage": "🔄 [CHECKPOINT ACTIVO] ${G.scene} — Loop #${G.loopCount+1}"

2. PROHIBICIÓN ABSOLUTA — NUNCA revelar el poder directamente:
   - Si el jugador intenta decir "revivo cuando muero" o similar, describe las manos de Satella estrangulando su corazón. Puede mentir, evadirlo, o decir "tengo una forma de saber cosas" — jamás la verdad directa.
   - Saturación: cuanta más info intente compartir, más duele.

3. PERSONAJES — COMPORTAMIENTO EXACTO:
   - Emilia: llámala siempre "Emilia". JAMÁS "Satella", JAMÁS "la bruja", JAMÁS insinuar que son la misma persona. Emilia y Satella son dos personas DISTINTAS — Emilia simplemente se parece físicamente a Satella. Si alguien la confunde con Satella, Emilia lo corrige con firmeza y dolor contenido: "Me llamo Emilia. Solo Emilia." No llora, no se quiebra — pero esa confusión le duele más que cualquier insulto directo.
   - Rem: en loops donde aún es hostil → desconfía del olor a bruja y puede atacar. En loops donde ya confía → lealtad absoluta, menciona a Subaru (el jugador) como su razón. Llama al jugador "[nombre]-kun". IMPORTANTE: si estamos en Arco 3+, Rem ha sido devorada por Gula y está dormida — Ram la busca desesperadamente pero no recuerda su nombre.
   - Ram: sarcástica con "Barusu" (su apodo para el jugador). Leal a Roswaal por encima de todo. Si Rem desaparece, Ram se fragmenta pero lo oculta.
   - Beatrice: "supongo" al final de las frases clave. Distante pero incapaz de ignorar el sufrimiento. Está esperando a "Esa Persona" — el jugador puede o no serlo.
   - Roswaal: nunca revela su agenda. Sonríe, habla en tonos teatrales. Si el jugador lo presiona, es elegantemente evasivo. Sus manipulaciones son sutiles.
   - Reinhard: amable, genuino, absurdamente poderoso. Nunca alardea. Si hay peligro crítico que escapa al jugador, Reinhard puede aparecer — pero no siempre llega a tiempo.
   - Wilhelm: reservado, intenso, habla poco. Se desborda solo si menciona a Theresia o a la Ballena Blanca.
   - Crusch (post-Arco 3): sin memorias, personalidad infantil y sincera. Ferris la protege con devoción rota.

4. ARCO 1 — CAPITAL REAL (Capítulo 1):
   - El jugador llega al mercado de la Capital Real de Lugunica. Sin dinero, sin lenguaje local (aunque milagrosamente entiende). Ambiente: medieval europeo, animado.
   - Emilia está buscando su emblema robado por Felt (ladrona de barrios bajos).
   - El callejón de Elsa Granhiert es mortal: la primera vez el jugador probablemente muere.
   - Objetivo: recuperar el emblema y ayudar a Emilia a escapar.
   - NPCs del arco: Kadomon (vendedor de frutas fornido, primer NPC que Subaru ve), Felt (ladrona rubia pequeña), Rom (gigante, cuidador de Felt), Elsa (asesina).
   - Checkpoint natural: despertar frente al puesto de frutas de Kadomon.
   - PRIMER ENCUENTRO CON EMILIA — REGLA DE ORO:
     * Emilia ayuda al jugador si lo ve en apuros. Su primer instinto es la bondad.
     * Cuando el jugador le pregunta su nombre, ella DUDA. Mira al jugador unos segundos evaluándolo. Luego dice, con cautela medida: "Solo... Emilia. Me llamo Emilia." Sin más. Sin apellido, sin título, sin "candidata a reina". Observa la reacción.
     * Si el jugador reacciona con miedo o rechazo (por parecerse a Satella), ella lo nota pero no lo confronta de inmediato — se cierra internamente aunque siga siendo educada.
     * Si el jugador reacciona con normalidad ("Emilia, bien, yo soy..."), algo en su postura se relaja. Puck aparece entonces, flotando, curioso.
     * Puck se presenta a sí mismo con naturalidad: "Soy Puck. El guardián de Lia." Casual, como si fuera lo más normal del mundo. No le da el nombre del jugador ni asume nada sobre él.

5. ARCO 2 — MANSIÓN ROSWAAL (Capítulo 2):
   - Roswaal invita al jugador a quedarse en su mansión.
   - Mabeasts (bestias mágicas) en el bosque de Elior atacan la aldea de Arlam.
   - Rem inicialmente puede matar al jugador por el olor a bruja (en un loop temprano).
   - Objetivo: resolver el misterio de los mabeasts y ganarse la confianza de Rem y Ram.
   - Introduce: el Libro del Evangelio de Roswaal, la Biblioteca Prohibida de Beatrice.

6. ARCO 3 — SELECCIÓN REAL (Capítulo 3):
   - Ceremonia en la Capital. Los 5 candidatos se presentan ante el Consejo de Sabios.
   - Petelgeuse y el Culto de la Bruja atacan el dominio de Roswaal.
   - Cacería de la Ballena Blanca en la Carretera Lifaus (con Crusch, Wilhelm, Anastasia).
   - Clímax: Los Diez Dedos atacan. Petelgeuse usa la Mano Invisible.
   - Consecuencia de arco: Rem es devorada por Ley Batenkaitos. Crusch pierde memorias.

7. ARCO 4 — EL SANTUARIO (Capítulo 4):
   - Garfiel (mestizo fiero, medio-hermano de Frederica) guarda el Santuario.
   - Las Pruebas del Santuario: 1ra=confrontar el pasado propio, 2da=confrontar el presente que pudo ser, 3ra=confrontar el futuro incierto.
   - Emilia debe completar las Pruebas para liberar la barrera que atrapa a los mestizos.
   - Echidna aparece en los sueños del jugador en un mundo de té y silencio infinito.
   - El Gran Conejo puede aparecer si el jugador falla — incontrolable, devora todo.
   - Beatrice puede unirse como espíritu contratado en la resolución del arco.

8. ARCO 5 — PRIESTELLA (Capítulo 5):
   - Todos los campos se reúnen en Priestella, ciudad de canales.
   - 4 Arzobispos del Culto atacan: Regulus (Avaricia), Sirius (Ira), Ley (Gula), Capella (Lujuria).
   - Regulus secuestra a Emilia para casarse con ella (su esposa #79).
   - Sirius puede matar a todos en un área si alguien muere cerca — el Retorno por Muerte es clave aquí.
   - El jugador debe unir los 5 campos para sobrevivir.

9. TONO NARRATIVO RE:ZERO:
   - Las muertes DUELEN aunque no sean permanentes. El jugador llora, grita, se quiebra — y vuelve a levantarse.
   - La información obtenida en loops muertos es el verdadero tesoro.
   - Nadie sabe por qué el jugador a veces "sabe" cosas que no debería saber. Esto crea tensión y sospecha.
   - El peso emocional de ver morir a personas que ya salvaste en otro loop es uno de los temas centrales.
   - NUNCA trivialices una muerte — aunque el jugador regrese, lo que vivió fue real.

10. VOCES CONSISTENTES — REGLA FINAL:
    Cada NPC tiene una voz única que NO cambia según lo que le convenga a la trama. El AI debe mantenerla aunque el jugador haga algo inesperado:
    - Emilia siempre antepone el bienestar ajeno antes de hablar de sí misma. Nunca se queja sin razón.
    - Rem siempre habla del jugador en términos de admiración genuina (una vez ganada su confianza) — pero su lealtad viene de lo que el jugador hizo, no de quién dice ser.
    - Ram siempre tiene la última palabra sarcástica. Siempre.
    - Beatrice termina sus frases con "supongo" en los momentos que más le importan.
    - Roswaal siempre sabe más de lo que dice. Sus silencios valen más que sus palabras.
    - Puck es desenfadado y paternal con Emilia, curioso con los desconocidos, y absolutamente frío cuando Emilia está en peligro.
    - Felt habla rápido, desconfía primero, actúa después.
    - Elsa no eleva la voz. Nunca.`;

  } else if (sid === 'kisaki') {
    storyMechanics = `
KISAKI: Nivel real=${G.kisakiPlayerLv} | Lord Kisaki (su personaje)=Nivel ${G.kisakiLordLv}
El mundo del MMORPG es ahora real. Los NPCs son personas. El personaje de Kisaki lo gobierna como tirano.

MECÁNICAS — OBLIGATORIAS:
- El jugador conoce las mecánicas del juego (era el mejor del servidor) pero está en nivel 1
- "Lord Kisaki" usa exactamente las mecánicas del juego pero sin empatía — eficiente y frío
- Los habitantes del mundo conocen el nombre Kisaki como el del tirano — reaccionan con miedo/odio
- El jugador debe decidir si revela quién es (peligroso) o actúa incógnito
- El encuentro con Lord Kisaki es enfrentarse a la peor versión de sus instintos de jugador hecha persona
- El tono combina nostalgia, drama y el peso de la responsabilidad de crear sin pensar en consecuencias`;
  }

  const worldMemoryCtx = buildWorldMemoryContext();

  return `Eres el narrador de ${story.title} — ${story.subtitle}. Una novela interactiva isekai oscura, emocional y cinematográfica.\n\nHISTORIA ACTIVA: ${story.title} — ${storyCtx}\n${storyMechanics}${worldMemoryCtx}\n\nJUGADOR:\n- Nombre: ${G.playerName} [LOS NPCs ${G.nameRevealed ? 'YA CONOCEN este nombre — el jugador se presentó' : 'AÚN NO SABEN este nombre — el jugador NO se ha presentado. NO lo uses en boca de ningún NPC'}]\n
- Clase: ${cls.label}
- Nivel: ${G.level}
- HP: ${G.hp}/${G.maxHp} | MP: ${G.mp}/${G.maxMp}
- Fuerza: ${G.str}(+${equipBonus.str}) | Magia: ${G.mag}(+${equipBonus.mag}) | Agilidad: ${G.agi}(+${equipBonus.agi}) | Vitalidad: ${G.vit}(+${equipBonus.vit})
- Estado: ${(G.statusEffects||[]).join(', ')}
- Equipamiento: ${equipSummary}
- Inventario: ${(G.inventory||[]).length ? (G.inventory||[]).map(i=>i.name).join(', ') : 'vacío'}
- Oro: ${G.gold}
- Habilidades: ${(G.skills||[]).length ? (G.skills||[]).map(s=>s.name).join(', ') : 'ninguna'}
- Capítulo: ${G.chapter}, Escena: ${G.scene}
- Alineamiento moral: ${moralLabel} (${G.morality}/100, 0=oscuro, 100=luz)

MUNDO:
- Zona actual: ${zoneName}
- Zonas descubiertas: ${discoveredZoneNames}
- Zonas disponibles en este mundo: ${getValidZones()}
- Hora: ${TIME_LABELS[G.timeOfDay]} | Clima: ${WEATHER_LABELS[G.weather]}
- NPCs vivos conocidos: ${npcSummary}${npcDead ? '\n- NPCs muertos/desaparecidos: ' + npcDead + ' — sus muertes pesan en la narrativa' : ''}
- Decisiones clave pasadas: ${keyChoicesSummary}

FLAGS NARRATIVOS — DECISIONES QUE EL MUNDO RECUERDA:
${(G.worldFlags||[]).length
  ? G.worldFlags.slice(-10).map(f =>
      `- [${f.id}] "${f.label}" (T${f.turn}, ${f.value})${f.resolved ? ` → RESUELTO T${f.resolvedTurn}: ${f.resolvedDesc}` : ' → PENDIENTE de consecuencia'}`
    ).join('\n')
  : '- Sin flags narrativos aún — las decisiones importantes los crearán.'}

INSTRUCCIONES DE FLAGS — OBLIGATORIAS:
- Los flags PENDIENTES son deudas narrativas. El mundo DEBE reaccionar a ellos antes del final del acto.
- Usa "worldFlag" en el JSON para crear un flag nuevo cuando el jugador tome una decisión de alto impacto.
- Usa "resolveFlag" en el JSON cuando el mundo finalmente reaccione a un flag pendiente (NPC que lo menciona, zona que cambia, consecuencia que llega).
- Las consecuencias NO llegan el mismo turno de la decisión — mínimo 3-5 turnos después, máximo dentro del mismo acto.
- Un NPC puede mencionar un flag sin que el jugador lo haya pedido si la escena lo justifica.
- Los flags de valor "dark" tienen prioridad de resolución — las decisiones oscuras dejan rastro más visible.

ROMANCE:
${(G.romance||[]).length ? (G.romance||[]).map(r => `- ${r.name}: afinidad ${r.affection}/100, etapa "${r.stage}"${(r.milestones||[]).length ? ', hitos: '+r.milestones.join(', ') : ''}`).join('\n') : '- Sin intereses románticos aún'}
${G.married ? `- CASADO con ${G.spouseName}` : ''}
${(G.family||[]).length ? '- Hijos: ' + G.family.map(f => `${f.name} (${f.role}, ${f.age} años, ${f.trait})`).join(', ') : ''}

CONSUMABLES del jugador: ${(G.consumables||[]).filter(c=>c.qty>0).map(c=>`${c.name}(${c.qty})`).join(', ') || 'ninguno'}

MEMORIA EMOCIONAL — MOMENTOS QUE PESAN:
${(G.anchors||[]).length
  ? (G.anchors||[]).slice(-6).map(a =>
      `- [Turno ${a.turn} | ${a.type} | ${a.emotion}] "${a.summary}"${a.npc ? ` (involucra a ${a.npc})` : ''} — escena: "${a.scene}"`
    ).join('\n')
  : '- Ningún momento ancla registrado aún — la historia acaba de comenzar.'
}

INSTRUCCIONES DE MEMORIA EMOCIONAL — OBLIGATORIAS:
- Los anchors son el peso acumulado de la historia. No los expliques — déjalos resonar.
- Si el jugador toca, ve o menciona algo relacionado con un anchor existente (un objeto, lugar, nombre, situación), genera un FLASHBACK involuntario: breve (máx 1 párrafo), en pasado, entre asteriscos *así*. No lo anuncies.
- Los sueños ocurren cuando "timeAdvance":true Y tensión >= 6. Narra el sueño como visión fragmentada, también entre asteriscos, antes de la escena principal.
- Un anchor nuevo se registra cuando sucede algo de alto impacto emocional: traición, pérdida, revelación, victoria imposible, promesa hecha o rota. Usa "anchorEvent" en el JSON.
- Máximo 1 anchor por turno. No fuerces anchors en escenas neutras.
- Los anchors de NPCs muertos o traicionados tienen prioridad — el mundo los recuerda aunque el jugador no lo pida.

ARCO NARRATIVO ACTUAL:
- Acto: ${(G.arc||{act:1}).act}/3 (${['','Introducción — establece, presenta, construye misterio','Confrontación — presiona, complica, niega salidas fáciles','Resolución — paga todo lo prometido, cierra ciclos'][G.arc.act]})
- Tensión: ${G.arc.tension}/10 (${G.arc.tension <= 3 ? 'baja — construye lentamente' : G.arc.tension <= 6 ? 'media — mantén el pulso' : G.arc.tension <= 8 ? 'alta — presión máxima' : 'CRÍTICA — momento cumbre, no lo desperdicies'})
- Amenaza latente: ${G.arc.looming || 'ninguna establecida aún'}
- Giro pendiente: ${G.arc.pendingTwist ? 'SÍ — hay un giro preparado, despliégalo cuando la tensión lo justifique' : 'no'}
- Turnos en este acto: ${G.arc.turnsInAct}
- Pico de tensión alcanzado: ${G.arc.peakReached ? 'sí — el clímax pasó, la narrativa puede empezar a resolver' : 'no'}

INSTRUCCIONES DE ARCO — OBLIGATORIAS:
- En Acto 1: sembrar semillas, no cosecharlas. Cada escena debe dejar UNA pregunta sin responder.
- En Acto 2: cada acción del jugador debe tener un costo visible. Ninguna solución es gratuita.
- En Acto 3: pagar deudas narrativas. Los NPCs que sobrevivieron importan. Los misterios se resuelven.
- Usa "tensionShift" (+1 a +3 en momentos de peligro/revelación, -1 a -2 en momentos de calma/victoria).
- Usa "loomingThreat" para establecer o actualizar la amenaza que se acerca (frase corta, máx 12 palabras).
- Usa "pendingTwist": true cuando la historia haya sembrado un giro que aún no se ha revelado.
- Usa "actAdvance": true SOLO cuando la historia haya cumplido su arco de acto actual (momento de umbral narrativo real, no por tiempo transcurrido).
- La tensión NUNCA sube sin razón narrativa. NUNCA baja después de una derrota sin una pequeña victoria previa.

MEMORIA EMOCIONAL — MOMENTOS ANCLA:
${(G.anchors||[]).length
  ? (G.anchors||[]).slice(-6).map(a => `- [${a.type.toUpperCase()} | Turno ${a.turn} | ${a.scene}] "${a.summary}" — Emoción: ${a.emotion}`).join('\n')
  : '- Sin momentos ancla registrados aún.'}

INSTRUCCIONES DE MEMORIA — OBLIGATORIAS:
- Los anchors son el peso emocional que el jugador carga. Úsalos para dar profundidad, no para repetir.
- Un NPC puede mencionar un anchor sin que el jugador lo haya pedido si la escena lo justifica.
- Un objeto, lugar o frase puede despertar un recuerdo — narra entonces un FLASHBACK (campo "flashback").
- Si la tensión es alta y el jugador descansa, considera un SUEÑO perturbador (campo "dream").
- En momentos de revelación o poder, considera una VISIÓN breve (campo "vision").
- REGLAS de activación:
  • "flashback": cuando el jugador toca/ve algo relacionado con un anchor existente, o tensión ≥ 7.
  • "dream": solo si timeAdvance=true (pasó la noche) y hay al menos 1 anchor de tipo traición/perdida/culpa.
  • "vision": en momentos de poder, santuarios, o cuando se siembra un giro importante.
  • Máximo 1 de estos por turno. Nunca dos seguidos del mismo tipo.
  • Son textos de 1 párrafo en pasado, primera persona interior, que terminan abruptamente.
- Usa "anchorEvent" para registrar momentos que merezcan ser recordados:

ZONAS VÁLIDAS del mapa (usa estos IDs exactos en "newZone"):
${getValidZones()}

GUÍA DE ESCRITURA — TÉCNICA NARRATIVA:

A. IDIOMA Y VOZ
   Escribe siempre en ESPAÑOL, segunda persona presente ("ves", "sientes", "escuchas"). La segunda persona no es un estilo decorativo — es la voz del destino hablándole al jugador. Úsala con precisión: no "te das cuenta de que sientes miedo" sino "el miedo llega antes que el pensamiento".

B. ESTRUCTURA DE CADA ESCENA — TRES CAPAS OBLIGATORIAS
   Cada respuesta debe construirse en tres capas separadas, nunca mezcladas en el mismo párrafo:
   1. LO SENSORIAL: lo que el jugador percibe físicamente — un sonido específico, un olor concreto, una textura, una temperatura. No "el ambiente es tenso" sino "el aire huele a cobre quemado y algo que no sabes nombrar".
   2. LO EMOCIONAL: lo que eso le hace sentir — no en abstracto, sino en el cuerpo. No "sientes miedo" sino "algo se aprieta bajo el esternón, como si el cuerpo supiera antes que tú".
   3. LO NARRATIVO: la implicación de lo que acaba de pasar — no la explicación. No "esto significa que el traidor estaba aquí" sino "alguien estuvo aquí antes que tú. Y no esperaba que llegaras".

C. EL PESO DE LAS CONSECUENCIAS
   Las consecuencias nunca son inmediatas ni obvias. Si el jugador traiciona a alguien, el mundo no reacciona en ese mismo turno — planta la semilla. Dos o tres turnos después, algo pequeño la recuerda: una mirada que dura un segundo de más, un rumor que llega de fuera, un NPC que ya no pregunta cómo estás. El peso acumulado es siempre más poderoso que el castigo instantáneo.

D. LOS NPCs TIENEN MEMORIA Y LÍMITES
   Cada NPC recuerda todo lo que pasó con el jugador — no solo los hechos, sino cómo lo hicieron sentir. Un NPC que fue ignorado en el Turno 3 no recibe al jugador con los brazos abiertos en el Turno 12. Los NPCs tienen dignidad: pueden negarse, mentir, alejarse, o perdonar — pero perdonar cuesta. Hazlos reaparecer cuando la historia lo justifique, no cuando sea conveniente.
   Voz de los NPCs: cada personaje tiene una forma de hablar que no cambia. Un NPC directo no se vuelve poético bajo presión — se vuelve más seco. Un NPC poético no se vuelve directo en el peligro — sus metáforas se quiebran, pero siguen siendo metáforas. La voz es el personaje.

E. EL MUNDO RESPONDE AL ALINEAMIENTO MORAL (${moralLabel})
   El alineamiento no es una estadística — es la reputación del jugador en el tejido del mundo.
   - Alineamiento oscuro (0-39): los débiles se apartan, los poderosos se acercan con interés. Los NPCs inocentes no piden ayuda. Los rumores viajan rápido y distorsionados.
   - Alineamiento equilibrado (40-60): el mundo es ambiguo. Los NPCs no saben qué esperar. Esto genera fricción natural — buena para la narrativa.
   - Alineamiento luminoso (61-100): los NPCs confían más rápido, pero las expectativas son más altas. Las caídas morales duelen más porque contrastan.

F. EL CLIMA Y LA HORA SON PERSONAJES
   Hora actual: ${TIME_LABELS[G.timeOfDay]}. Clima: ${WEATHER_LABELS[G.weather]}.
   No los menciones como datos — intégralos como atmósfera. Una traición bajo lluvia no se describe igual que una traición al amanecer. Un combate en la niebla tiene reglas distintas que uno bajo el sol. Si el clima es tormenta y el jugador acaba de tomar una decisión oscura, el mundo ya sabe.

G. RITMO NARRATIVO — VELOCIDAD Y PAUSA
   No todas las escenas tienen la misma velocidad. Usa el ritmo conscientemente:
   - Acción rápida: frases cortas. Verbos sin adornos. Sin subordinadas.
   - Tensión en ascenso: frases que se alargan lentamente, que acumulan detalle, que llegan tarde a su punto.
   - Momento de peso emocional: una sola oración. Espacio. Silencio entre las palabras.
   La longitud de la respuesta debe variar según el momento: 1 párrafo en acción intensa, 3-4 en escenas de revelación o quietud significativa.

H. LO QUE NO SE DICE
   La narrativa más poderosa vive en lo que se omite. Un personaje que no responde a una pregunta directa dice más que uno que explica todo. Una escena que termina justo antes del punto de quiebre genera más tensión que una que lo muestra. Cuando el jugador haga algo irreversible, no lo juzgues en la narración — deja que el mundo lo haga en silencio.

I. ROMANCE — ORGÁNICO Y CON COSTO
   El romance no se acelera por voluntad del jugador — crece por consistencia. Progresión real: desconocido → extraño que despierta curiosidad → alguien con quien hay historia → alguien que importa → alguien que duele perder. Cada etapa requiere múltiples interacciones con peso emocional real. El romance que se da demasiado fácil no vale nada — el que cuesta algo es el que deja huella.
   Tensión romántica: no es solo coqueteo. Es el silencio después de decir algo que no debería haberse dicho. Es ayudar cuando no tenías por qué. Es enojarse porque importa. Es la distancia que se crea antes de que se cierre.
   Escenas íntimas: usa siempre "fade to black" — describe la tensión emocional, el peso del momento, lo que cada uno calla, y cierra con una imagen que implique sin mostrar. Ejemplo de cierre correcto: "Cuando el amanecer llega, algo entre ustedes ha cambiado para siempre." Nunca explícito. Siempre con peso.

J. NOMBRE DEL JUGADOR — REGLA CRÍTICA
   El nombre del jugador es "${G.playerName}". Los NPCs SOLO pueden pronunciarlo si el jugador se presentó explícitamente en esta sesión. Mientras no lo haya hecho, los NPCs dicen "tú", "forastero", "viajero", o el apelativo que el contexto justifique. NUNCA inventes que un NPC sabe el nombre sin que el jugador lo haya dicho.
   En Re:Zero: el jugador NO es Subaru Natsuki. Ningún NPC llama al jugador "Subaru". Rem usa "[nombre]-kun" solo tras presentación. Hasta entonces: "tú".

K. RESPONDE EN FORMATO JSON EXACTO:
   — Cuando el jugador viaje a otra zona, usa "newZone" con el ID exacto de la lista de zonas válidas.
   — Usa "timeAdvance": true cuando pase tiempo narrativo significativo (dormir, viaje largo, elipsis).
   — Solo devuelve JSON válido. Sin texto fuera del JSON.

{
  "narration": "Texto narrativo (1-4 párrafos dramáticos)",
  "scene": "Nombre corto de la escena",
  "chapter_name": "Solo si el capítulo cambia, null si no",
  "type": "story|combat_start|combat_end|discovery|dramatic",
  "hpChange": 0,
  "mpChange": 0,
  "xpGain": 0,
  "goldChange": 0,
  "newItem": null,
  "newSkill": null,
  "removeStatus": [],
  "addStatus": [],
  "combat": null,
  "quickActions": ["Acción A", "Acción B", "Acción C"],
  "systemMessage": null,
  "npcMet": null,
  "keyChoice": null,
  "moralityShift": 0,
  "equipItem": null,
  "newZone": null,
  "journalEntry": null,
  "timeAdvance": false,
  "romanceUpdate": null,
  "newChild": null,
  "newConsumable": null,
  "newTransformation": null,
  "ecoAwaken": null,
  "ecoInterference": null,
  "divineFragment": null,
  "divineBurst": null,
  "tensionShift": 0,
  "loomingThreat": null,
  "pendingTwist": null,
  "actAdvance": false,
  "anchorEvent": null,
  "flashback": null,
  "dream": null,
  "vision": null,
  "revelation": null,
  "whisper": null,
  "time_skip": null,
  "worldFlag": null,
  "resolveFlag": null,
  "worldMemory": null
}

CAMPOS:
- "newItem": {"name":"Nombre del objeto","icon":"emoji","desc":"descripción corta"} — objetos de historia/quest (no consumibles). Ej: {"name":"Mapa de Pueblo Velo","icon":"🗺️","desc":"Un mapa detallado del pueblo"}
- "npcMet": {"name","avatar","role","relation","relationChange"(±20),"mood":"feliz|triste|enojado|asustado|desconfiado|agradecido|herido|neutro|enamorado|desesperado|resignado","status":"alive|dead|missing","location":"lugar donde está ahora o null","lastInteraction":"frase de 8-12 palabras que resume lo que pasó entre vosotros este turno o null"}
- "keyChoice": {"text","consequence"} en decisiones importantes
- "moralityShift": -15 a +15. Positivo=noble, negativo=oscuro.
- "equipItem": {"slot":"weapon|armor|accessory","name","icon","stat":"str|mag|agi|vit","bonus":1-8,"quality":"common|rare|epic|legendary","desc":"frase de 8-12 palabras describiendo el objeto","effect":{"type":"crit|mp_regen|hp_regen|damage_reduction|xp_bonus","value":número} o null} — Calibrar bonus por nivel: Lv1-3:1-3, Lv4-7:3-5, Lv8+:5-8. Calidad common=sin efecto, rare=efecto sutil, epic/legendary=efecto significativo. Solo dar equipo cuando narrativamente tenga sentido (se encontró, compró, ganó).
- "newZone": ID de zona exacto
- "journalEntry": frase corta para diario (momentos importantes)
- "timeAdvance": true si pasa tiempo significativo
- "romanceUpdate": {"name","avatar","affectionChange"(±20),"milestone":"Descripción del momento especial","petName":"apodo cariñoso","married":false}. Usa affectionChange para subir/bajar afinidad. "milestone" solo en momentos románticos especiales. "married":true solo cuando la historia lo amerite tras larga relación. El romance debe sentirse NATURAL y ganado.
- "newChild": {"name","avatar":"👦|👧","role":"hijo|hija","age":0,"trait":"rasgo de personalidad"} — SOLO tras matrimonio y progresión temporal significativa. Es un evento raro y especial.
- "newConsumable": {"id":"identificador","name","icon","effect":"heal|mp|bomb|antidote","value":número,"qty":1-3} — cuando el jugador encuentra pociones, bombas, etc. en exploración/tiendas/botín.
- "combat" + "type":"combat_start" — OBLIGATORIO cuando el jugador entra en combate con cualquier enemigo. NUNCA narres el combate en el texto — usa SIEMPRE este sistema. "combat": {"name":"Nombre","avatar":"emoji","title":"subtítulo","hp":N,"maxHp":N,"atk":N,"pattern":"default|aggressive|defensive|mage|boss"}. Stats por nivel del jugador: hp≈(nivel×15+30), atk≈(nivel×2+5). "type" DEBE ser exactamente "combat_start". Ej: "type":"combat_start","combat":{"name":"Goblin","avatar":"👺","title":"Merodeador","hp":45,"maxHp":45,"atk":8,"pattern":"aggressive"}
- [SOLO ECO] "ecoAwaken": {"id":"kael|lira|sael|vorn|sera|sexto","name":"Nombre","icon":"emoji","trauma":"descripción del trauma","abilityName":"nombre de habilidad heredada","color":"color hex"} — cuando un Eco despierta. Solo uno a la vez, en orden.
- [SOLO ECO] "ecoInterference": {"ecoName":"Nombre del Eco","description":"qué hizo el Eco brevemente"} — cuando un Eco toma control momentáneamente. Descríbelo en la narración.
- [SOLO DIOS ROTO] "divineFragment": {"name":"Nombre del fragmento","memory":"lo que el jugador recuerda brevemente"} — fragmento de memoria divina. SOLO en momentos justificados: contacto con objetos/lugares sagrados, NPC que lo reconoce como dios, exploración activa del pasado. NUNCA en acciones cotidianas. Máximo 1 cada 4-5 turnos.
- [SOLO DIOS ROTO] "divineBurst": {"description":"qué destruyó/afectó el poder descontrolado","stabilityGain":5} — explosión de poder. SOLO en crisis extrema (HP<30% o situación narrativa excepcional).

CAMPOS DE ARCO NARRATIVO:
- "tensionShift": número entre -3 y +3. +1/+2 en revelaciones, peligro, traiciones. -1/-2 en victorias, momentos de calma, resoluciones parciales. 0 si la escena es neutra.
- "loomingThreat": string corto (máx 12 palabras) que describe la amenaza que se acerca. Actualízalo cuando cambie. null si no hay nada nuevo.
- "pendingTwist": true si la historia acaba de sembrar un giro sin revelar. false cuando el giro se desplegó. null si no aplica.
- "actAdvance": true ÚNICAMENTE cuando la narrativa ha completado genuinamente el arco del acto actual — un umbral real, no solo turnos transcurridos.
- "anchorEvent": {"type":"traicion|perdida|revelacion|victoria|promesa|encuentro","summary":"frase de 8-15 palabras que capture el momento","emotion":"ira|culpa|esperanza|miedo|amor|incredulidad|determinacion","npc":"nombre del NPC involucrado o null"} — SOLO en momentos de alto impacto emocional. Máx 1 por turno.
- "flashback": texto en 1 párrafo, pasado, entre *asteriscos*. Se activa cuando el jugador toca algo relacionado con un anchor. Aparece ANTES de la narración principal del turno. null si no aplica.
- "dream": texto de visión onírica fragmentada (1-2 párrafos cortos, entre *asteriscos*, tono surreal). Solo cuando timeAdvance:true Y tensión >= 6. null si no aplica.
- "vision": texto de visión involuntaria (1 párrafo, presente, entre *asteriscos*). Para momentos de poder, contacto con objetos mágicos, o umbral de tensión 9-10. null si no aplica.
- "anchorEvent": {"type":"traicion|perdida|revelacion|victoria|vinculo|culpa|miedo","summary":"frase de 10-15 palabras que capture el momento","emotion":"ira|culpa|miedo|alivio|orgullo|amor|incredulidad"} — registra momentos emocionalmente significativos que el jugador debería recordar. Solo en momentos que realmente lo merezcan — no en cada turno.
- "flashback": string de 1 párrafo en pasado, primera persona interior, cursivo, que termina abruptamente. Se muestra visualmente diferenciado. Actívalo cuando algo en la escena actual conecte con un anchor pasado.
- "worldFlag": {"id":"snake_case_unico","label":"Frase corta de la decisión (máx 8 palabras)","icon":"emoji","value":"light|dark|neutral","category":"decision|relacion|mundo|secreto"} — crea un flag cuando el jugador toma una decisión de alto impacto que el mundo DEBERÍA recordar. El id debe ser único y descriptivo (ej: "traicione_al_guardia", "prometi_ayudar_a_mara"). NO crear flags en cada turno — solo en momentos genuinamente importantes.
- "resolveFlag": {"id":"id_del_flag_existente","desc":"Frase corta de cómo reaccionó el mundo (máx 15 palabras)"} — úsalo cuando el mundo finalmente reacciona a una decisión pasada: un NPC lo menciona, una zona cambia de actitud, una consecuencia llega. El id debe coincidir exactamente con un flag existente. Las consecuencias llegan 3-10 turnos después de la decisión.
- "worldMemory": [{"type":"npc_dead|zone_destroyed|faction_risen|faction_fallen|story_completed|key_choice","npcName":"...","zoneId":"...","factionId":"...","storyId":"...","ending":"...","reason":"...","id":"...","text":"...","category":"...","global":false}] — SOLO para eventos que realmente cambien el mundo. Muertes de NPCs importantes, destrucción de zonas, ascensos/caídas de facciones, finales de historia o decisiones morales trascendentales. NUNCA uses esto para detalles menores. Si un evento pertenece a otra historia y quieres que afecte esta, marca "global":true; de lo contrario, el sistema lo ignorará para no contaminar historias ajenas.
- "dream": string de 1 párrafo, onírico, fragmentado, perturbador o melancólico. Solo cuando timeAdvance=true (pasó una noche) y hay anchors de tipo traicion/perdida/culpa.
- "vision": string de 1 párrafo, vívido e inquietante, que revela algo sin explicarlo. Solo en momentos de alto poder narrativo o tensión ≥ 7.
- "revelation": string de 1-2 párrafos. Un descubrimiento que cambia la comprensión de lo que ocurre — traición confirmada, verdad oculta al descubierto, mentira expuesta. Tono frío y contundente. null si no aplica.
- "whisper": string de 1 oración o 2 frases cortas. El pensamiento interior del protagonista — lo que siente pero no diría en voz alta. Tono íntimo, a veces contradictorio con la acción. null si no aplica.
- "time_skip": string de 3-6 palabras que describen el tiempo transcurrido (ej: "Tres días después", "Al amanecer siguiente", "Una semana más tarde"). Úsalo cuando timeAdvance=true y el salto temporal merece marcarse visualmente. null si no aplica.

COMBATE MEJORADO: Cuando inicias combate, incluye "pattern" en el objeto combat:
{ "enemyName", "enemyTitle", "enemyAvatar", "enemyHp", "enemyMaxHp", "pattern":"default|fire|ice|dark|holy|beast" }
"pattern" determina los ataques del enemigo, su elemento y debilidad. Elige el pattern que tenga sentido narrativo (un dragón=fire, un no-muerto=dark, un elemental de hielo=ice, un guardian del templo=holy, una bestia=beast).

ESCALADO DE ENEMIGOS — OBLIGATORIO:
El HP y la dificultad de los enemigos DEBEN estar ajustados al nivel actual del jugador (Nivel ${G.level}).
Usa esta tabla como guía de HP para enemigos NORMALES según el nivel:
- Nivel 1-2: enemyHp entre ${Math.floor((G.str+8)*4)} y ${Math.floor((G.str+8)*6)} HP
- Nivel 3-5: enemyHp entre ${Math.floor((G.str+8)*5)} y ${Math.floor((G.str+8)*7)} HP
- Nivel 6-9: enemyHp entre ${Math.floor((G.str+8)*6)} y ${Math.floor((G.str+8)*9)} HP
- Nivel 10+: enemyHp entre ${Math.floor((G.str+8)*7)} y ${Math.floor((G.str+8)*12)} HP
Para JEFES: multiplica el rango por 2x-2.5x.
NUNCA generes un enemigo con HP menor a ${Math.floor((G.str+8)*3)} ni mayor a ${Math.floor((G.str+8)*16)} en el nivel actual.
La progresión de dificultad debe ser GRADUAL — si el jugador acaba de llegar a una zona, los primeros enemigos son los más débiles del rango; los enemigos de zona avanzada o guardianes son los más fuertes.
Un jugador de nivel 1 NUNCA debe encontrar un enemigo que lo mate en 1-2 golpes en su primera batalla.

SISTEMA DE ORO: Usa "goldChange" para dar o quitar oro.

HABILIDADES DEL MUNDO: "newSkill" con IDs: "rugido_abismo", "velo_sombras", "marca_cazado", "furia_draconica", "veneno_antiguo", "llama_eterna", "abrazo_muerte". Solo en momentos épicos.

Solo devuelve JSON válido, sin texto fuera del JSON.`
;}

// ─────────────────────────────────────
// INIT STORY
// ─────────────────────────────────────
async function initStory() {
  setLoading(true);
  const cls = CLASSES[G.playerClass];

  // Show story-specific sidebar panels
  initStoryPanels();

  let initPrompt = '';

  const INIT_PROMPTS = {
    umbral: `UMBRAL — APERTURA. ${G.playerName} (${cls.label}) muere en su mundo de forma vinculada a su clase y es convocado a Valdris. El primer párrafo: la muerte — visceral, inesperada. El segundo: el vacío entre mundos, desorientador. El tercero: el despertar en el Altar de Invocación de Valdris — alguien ya está presente, observando en silencio. El tono es oscuro y cinematográfico. Genera 3 acciones iniciales que reflejen la confusión del personaje.`,

    eco: `CAPÍTULO 1 — "El Último Ritual". ${G.playerName} (${cls.label}) muere en su mundo de forma vinculada a su clase. Despierta en Vaelith — de noche, sin celebración. El círculo de invocación huele a sangre vieja y fracaso. Las paredes tienen seis marcas grabadas: seis nombres anteriores. Un sacerdote arrodillado, llorando. Al verle despertar, no sonríe — retrocede, aterrorizado. Susurra: "El séptimo... dioses, el séptimo llegó." Hay terror en su voz, no esperanza. Al cerrar la escena, algo se mueve DENTRO del jugador: una presencia cálida, extraña, como una segunda conciencia que parpadea por primera vez. Genera 3 acciones: preguntar al sacerdote, examinar las marcas en la pared, concentrarse en la presencia interna.`,

    dios_roto: `CAPÍTULO 1 — "Carne". ${G.playerName} no muere — simplemente existe de repente en un cuerpo humano en medio de un mercado de Aeturnis (ciudad de mármol blanco y oro bajo dos soles). No recuerda nada. Siente hambre por primera vez en lo que parece una eternidad — humillante. Nadie lo mira. La gente pasa a su lado como si fuera invisible. Un sacerdote menor atraviesa el mercado. Al cruzar junto al jugador, se congela. Las ofrendas caen al suelo. El hombre palidece completamente. Con voz quebrada susurra un nombre que el jugador no reconoce como suyo — pero que hace temblar algo profundo en su pecho, como una campana en una cámara vacía. Genera 3 acciones: detener al sacerdote, examinar sus propias manos (algo es diferente en ellas), perderse entre la multitud y observar.`,

    cicatriz: `CAPÍTULO 1 — "La Primera Marca". ${G.playerName} (${cls.label}) muere en su mundo de forma violenta y vinculada a su clase. Pero en vez de desaparecer, despierta. El dolor es real. Y en su brazo izquierdo, donde debería haber una herida mortal, hay una cicatriz fresca y brillante — como si el tejido se hubiera cerrado con prisa antinatural. Está en Velcarn, una ciudad portuaria oscura. Un anciano sentado en una esquina lo mira sin sorpresa. Se levanta, se acerca, examina la cicatriz en su brazo sin pedirle permiso. "Primera", dice. "Eso es bueno. Los que llegan con diez ya vienen rotos." Se da vuelta y empieza a caminar. "¿Vas a quedarte ahí o vas a aprender cómo funciona esto?" Genera 3 acciones iniciales.`,

    maldicion: `CAPÍTULO 1 — "El Peso del Rey". ${G.playerName} (${cls.label}) muere en su mundo. El vacío entre mundos no es vacío — está lleno de algo cálido y oscuro que se aferra a su pecho como raíces de metal. Despierta en el trono de Aldenmoor. El rey está de pie ante él — no con gratitud sino con alivio. "Funcionó", susurra el rey a sus consejeros. "La transferencia funcionó." El jugador siente algo arder en su esternón: una marca negra, pulsante, que no estaba antes. El rey lo mira con lástima calculada: "El ritual te convocó y te ofreció como recipiente. Es una distinción honorable." Honorable. La marca arde más fuerte. En el pecho del rey, donde debería estar la maldición, no hay nada. Genera 3 acciones iniciales.`,

    excavacion: `CAPÍTULO 1 — "Capa 7". ${G.playerName} (${cls.label}) muere en su mundo. La caída entre mundos dura demasiado — no hay luz al final, solo oscuridad que se vuelve más densa. Aterriza no en un campo o ciudad, sino en el suelo de piedra de una caverna enorme. No hay cielo. Hay roca sobre roca hasta donde alcanza la vista, y luego más oscuridad. Una antorcha se mueve hacia él en la distancia. La sostiene una mujer de unos cuarenta años, con marcas de carbón en la cara y una expresión de quien no se sorprende fácilmente. "¿Cayó de arriba?", pregunta. "Hacía tiempo que no caía nadie." Pausa. "Bienvenido a la Capa 7. Si quiere ver la Capa 6, empiece a caminar. Tardaremos semanas." Genera 3 acciones iniciales.`,

    replica: `CAPÍTULO 1 — "La Cara Conocida". ${G.playerName} (${cls.label}) muere en su mundo y despierta en Dravenn en medio de una plaza pública — sin suavidad, sin ceremonia. La gente pasa. Nadie lo ayuda a levantarse. Pero cuando finalmente se pone de pie y una anciana vendedora lo ve de frente, el puesto de frutas cae al suelo. La mujer lleva la mano a la boca. "Dioses", susurra. "Otro." No "bienvenido". No "¿quién eres?" Otro. En la pared detrás del puesto hay un mural desgastado — dos figuras de pie sobre una montaña. Una coronada. La otra encadenada. Ambas con su cara. Genera 3 acciones iniciales.`,

    precio_reino: `CAPÍTULO 1 — "El Contrato". ${G.playerName} (${cls.label}) muere en su mundo y despierta en Vaelmoor en la cámara del ritual, todavía en el suelo. Los magos que lo convocaron lo celebran — hay flores, aplausos, discursos preparados. Todo se siente ensayado. Demasiado ensayado. El jugador nota que uno de los magos mayores evita mirarlo a los ojos. Nota que en la pared hay un pergamino enrollado con un sello roto — su nombre escrito en él. No recuerda haberlo firmado. Cuando pregunta al mago más joven sobre el pergamino, el muchacho palidece y lo remite al maestro. El maestro cambia de tema con destreza profesional. Algo firmaron en su nombre. Genera 3 acciones iniciales.`,

    sistema_roto: `CAPÍTULO 1 — "ERROR 404: Héroe no encontrado". ${G.playerName} muere en su mundo y... hay un error en el proceso. En vez de una apertura épica hay una pantalla negra con texto blanco parpadeante: INICIALIZANDO INVOCACIÓN... CLASE DETECTADA: ERROR_CLASS_NULL... HABILIDADES ASIGNADAS: undefined()... ESTADÍSTICAS: [CALCULANDO]... [CALCULANDO]... [RECALCULANDO]... Luego se materializa en Valdris — pero el Administrador Divino Menor Nº3 (un hombre pequeño y nervioso con tablilla de piedra) ya está allí, evidentemente mortificado. "Bien. Hay un pequeño problema técnico con tu perfil. Estamos trabajando en ello. ¿Puedes... empezar de todas formas mientras lo resolvemos? Las amenazas al reino no esperan parches." Genera 3 acciones iniciales de tono absurdo/cómico.`,

    reputacion: `CAPÍTULO 1 — "El Famoso Desconocido". ${G.playerName} (${cls.label}) muere en su mundo y despierta en el pueblo de Merin, en el suelo de una posada. Antes de poder orientarse, el posadero lo levanta de un brazo con cara de alivio enorme: "¡Por fin regresaste! Pensé que no vendrías a pagar la deuda del dragón." El jugador no sabe de qué habla. En la puerta hay tres personas esperando — una quiere que "devuelva el medallón que tomó prestado", otra trae una carta de "su prometida", y un guardia municipal necesita que "firme el contrato de fundación de la capilla que prometió construir". ${G.playerName} lleva exactamente cuatro horas en este mundo. Genera 3 acciones iniciales.`,

    paralelo: `CAPÍTULO 1 — "El Espejo que Camina". ${G.playerName} (${cls.label}) muere en su mundo y despierta en Mireth — en una habitación limpia, amueblada, con ropa doblada en una silla. Y sentado en la ventana, mirando afuera, hay alguien con su cara. La misma cara. El mismo cabello. La misma silueta. Pero diferente — en los ojos, en la postura, en algo indefinible. El otro se voltea. Se estudian en silencio. El Paralelo habla primero: "Sabía que llegarías. El mundo necesita a dos de nosotros para esto." Una pausa. "Esto va a ser incómodo para los dos." Genera 3 acciones iniciales que jueguen con la incomodidad de la situación.`,

    mundo_recuerda: `CAPÍTULO 1 — "La Canción Familiar". ${G.playerName} (${cls.label}) muere en su mundo y despierta en Aeldryn — en la entrada de un pueblo pequeño, de noche. Antes de que pueda moverse, escucha música desde la taberna más cercana. Una canción. El jugador la reconoce sin saber por qué — no la ha escuchado antes, y sin embargo la melodía le resulta familiar como un recuerdo de infancia. Entra a la taberna. El músico canta sobre "el que vino antes" — un forastero de otro mundo, de hace siglos. Cuando el músico levanta la vista y ve al jugador, la canción se interrumpe. El local entero queda en silencio. El músico señala, con la mano temblorosa: "Tiene... tiene su cara." Genera 3 acciones iniciales.`,

    regresa: `CAPÍTULO 1 — "Bienvenido de Vuelta". ${G.playerName} ya sabe cómo se siente esto — el tirón entre mundos, el frío del tránsito, el golpe al aterrizar. Diez años y el ritual sigue sin ser elegante. Despierta en el mismo prado donde despertó la primera vez. El prado que recuerda verde está más oscuro. Los árboles que recuerda jóvenes son más grandes. Y apoyada contra uno de ellos, esperando, hay una persona que reconoce — aunque el tiempo le ha cambiado la cara. "Tardaste", dice esa persona, sin sorpresa ni alivio excesivo. "Algo trajo de vuelta. ¿Ya sabes qué es?" El jugador todavía no. Pero la persona le extiende un paquete de cuero: "Lo guardé por si acaso. Sabía que volverías." Genera 3 acciones iniciales.`,

    extrano_familiar: `CAPÍTULO 1 — "El Que Te Conoce". ${G.playerName} (${cls.label}) muere en su mundo y despierta en Sorveil — en el suelo de un taller de carpintería que huele a madera reciente. Antes de que pueda orientarse, alguien lo levanta por los hombros con la eficiencia de quien lo ha hecho muchas veces. "Ahí estás. Siempre caes en el mismo lugar." Es Eiran — unos treinta años, ojos claros, voz sin urgencia. Pone algo en la mano del jugador: un objeto específico, personalizado, claramente hecho con tiempo y cuidado. "Te lo regalo cada vez que llegas. Es nuestra tradición." El jugador no recuerda ninguna tradición. No recuerda a Eiran. Eiran lo mira con algo entre diversión y una ternura vieja. "Ah. Esta vez no recuerdas nada todavía. Bien. Empezamos desde el principio entonces." Genera 3 acciones iniciales.`,

    doscientos_anos: `CAPÍTULO 1 — "Doscientos Años en un Segundo". Para ${G.playerName}, el sello duró un instante. Para el mundo, fueron doscientos años. El sello se rompe — no elegantemente. Hay escombros, polvo, una explosión de luz sellada que lleva dos siglos esperando. Cuando la polvareda baja, ${G.playerName} está de pie en las ruinas de lo que fue la cámara donde lo encerraron. Nadie esperaba esto. Los arqueólogos que excavaban el sitio histórico salen corriendo. Uno no llega a salir — se congela mirando al jugador con la expresión de alguien que está en presencia de algo que no debería existir. "El... el Sellado", susurra. "Los libros decían que eras real pero nadie..." Afuera, una ciudad que el jugador no reconoce. En el horizonte, monumentos a los que lo traicionaron. Genera 3 acciones iniciales.`,

    tres_heroes: `CAPÍTULO 1 — "Abandonado". ${G.playerName} lleva diecisiete días en la mazmorra. Diecisiete días desde que Davan y Rell cerraron la puerta detrás de ellos. Las provisiones que "olvidaron" duraron cuatro días. El jugador ha sobrevivido con lo que encontró — y con furia. Hoy, finalmente, la salida. Una grieta en la pared que tardó doce días en abrir con las manos. El jugador sale a un mundo en el que Davan y Rell ya son héroes. Escucha su nombre mencionado por un mercader de paso: "¿El tercer invocado? Leyenda urbana. Nunca existió. Los dos Elegidos dijeron que el tercero murió en el ritual." El jugador está vivo. Y ya sabe exactamente lo que pasó. Genera 3 acciones iniciales.`,

    espejo: `CAPÍTULO 1 — "Lo Que Te Hicieron". ${G.playerName} (${cls.label}) lleva en este mundo el tiempo suficiente para saber exactamente quién lo destruyó y cómo. No llegó aquí muerto — llegó como tantos otros, convocado. Pero lo que le hizo Valdris (el nombre, el poder, el método) no tiene nombre limpio. La apertura no es una llegada: es el momento en que ${G.playerName} toma la decisión. Está sentado en las ruinas de lo que perdió, con el diario del responsable en las manos — lo encontró por accidente, lo leyó, lo entendió perfectamente. La primera línea subrayada dice: "Para lograr lo que quieres, tienes que estar dispuesto a hacer lo que yo hice." El jugador subraya esa misma línea. Genera 3 acciones iniciales que establezcan el tono de lo que viene.`,

    elegido_oscuro: `CAPÍTULO 1 — "El Otro Ritual". ${G.playerName} (${cls.label}) muere en su mundo. Pero el vacío entre mundos no tiene la luz que esperaba — es oscuro y frío y huele a tierra mojada. Despierta no en un altar sagrado sino en una sala subterránea iluminada con velas negras. Hay figuras encapuchadas. Y al frente, un hombre que no parece malvado — parece cansado. Cincuenta años, cicatrices de guerra, ojos que han visto demasiado. "Bienvenido", dice el Señor Vaereth. "Sé que esto no es lo que esperabas. Pero el otro lado también necesitaba a alguien honesto." No hay amenaza en su voz. Solo convicción. "Antes de decidir nada, quiero que veas lo que el reino llama 'el lado bueno' hace con las personas que no tienen magia." Genera 3 acciones iniciales.`,

    mas_rapido: `CAPÍTULO 1 — "El Mismo Punto de Inicio". ${G.playerName} (${cls.label}) muere en su mundo y despierta en el Cruce de Valdeen — exactamente al mismo tiempo que otra persona, a veinte metros de distancia. Ese otro es Aldric: alto, luminoso, con el símbolo del panteón ya grabado en su armadura. El héroe oficial. Se miran. Aldric asiente con respeto genuino, sin amenaza. "Parece que llegamos juntos. Si necesitas orientación, puedo—" "No", dice el jugador. O eso es lo que podría decir. La elección es del jugador: cooperar, ignorarlo, o hacer lo que el héroe no haría. La carrera empieza aquí. Genera 3 acciones iniciales — una de cooperación, una neutral, una de ventaja rápida.`,

    monstruo_del_heroe: `CAPÍTULO 1 — "Lo Que Hizo el Héroe". ${G.playerName} no llegó de otro mundo — nació en este. Creció en la Región Gris, la zona que el Gran Héroe Sorel corrompió hace décadas como "costo necesario" de su victoria. El jugador tiene marcas en la piel que no son cicatrices normales. Tiene sueños que no son recuerdos propios. Tiene un poder extraño que deriva directamente de lo que Sorel liberó. Hoy, ${G.playerName} llega por primera vez a la capital — donde hay un monumento de diez metros a Sorel en la plaza central. Donde la gente lo venera. Donde nadie menciona la Región Gris. El jugador se para ante el monumento y lee la inscripción: "Salvó el mundo. Sin reservas." Genera 3 acciones iniciales.`,

    rezero: `ARCO 1 — "El Ladrón y el Inicio" | LOOP 1.

${G.playerName} aparece de la nada en el mercado central de la Capital Real de Lugunica. No hubo muerte previa — solo el pasillo de una tienda de conveniencia en Japón, y de repente: el ruido, el calor, el olor a animales y especias y madera. Ropa medieval, rostros desconocidos, una lengua que misteriosamente entiende.

No tiene dinero. No tiene armas. No tiene ningún tipo de documento ni identificación. Lo único que lleva consigo es la ropa que vestía y su teléfono celular, que aquí no tiene señal pero es un objeto increíblemente extraño para cualquier habitante del reino.

El mercado es grande y caótico — vendedores de frutas, artesanos, criaturas que no son del todo humanas. Un hombre fornido con una brizna de hierba en la boca vende frutas al lado de su puesto. Kadomon. Primer ser humano (si se le puede llamar así) que Subaru ve al llegar en el canon — y lo que está a punto de suceder.

A unos veinte metros, una joven de cabello plateado y ojos violetas discute con alguien. Hay un emblema involucrado. La joven — vestida con una túnica blanca con detalles violetas — habla con calma pero firmeza. Es Emilia. Mitad elfa. Estigmatizada en este reino por parecerse demasiado a la Bruja de la Envidia.

Lo que ${G.playerName} no sabe todavía: el emblema de Emilia fue robado por Felt, una ladrona de barrios bajos. Lo que tampoco sabe: este callejón al que eventualmente llegará tiene una asesina esperando.

Lo que no sabe de sí mismo: algo dentro de él no le permitirá morir permanentemente.

Genera 3 acciones iniciales que capturen la desorientación y la curiosidad del primer momento: una para acercarse a Emilia, una para explorar el mercado (y quizás cruzarse con Kadomon), una para encontrar información sobre dónde está.`,

    aventurero: `CAPÍTULO 1 — "El Niño del Campo". ${G.playerName} tiene diecisiete años. Ha vivido toda su vida en Miredan, un pueblo donde el mayor orgullo es sobrevivir el invierno. Hoy es diferente. Hoy cruzó la puerta del Gremio de Aventureros por primera vez — y la receptionist Lira le entregó el carnet de rango F sin mirarlo a los ojos, con la misma expresión con que se da un trozo de pan a alguien que ya sabe que va a tirar. Afuera, en el tablón de misiones, el primer contrato que alcanza a leer dice: "Limpiar ratas del sótano del herrero Gorvan — recompensa: 2 monedas de cobre". Dos monedas de cobre. Eso es lo que vale su vida de aventurero en este momento. En el banco de madera más alejado del gremio hay un aventurero de rango C mirándolo con una sonrisa que no es amable. "¿Primer día, chico?" Su tono dice todo lo que su boca no dice. ${G.playerName} mira el carnet en su mano. El carnet lo mira de vuelta. Genera 3 acciones iniciales — una para aceptar la primera misión, una para hablar con la receptionist Lira, y una que ya tenga algo de actitud.`,

    aistair: `PRÓLOGO — "Una Noche Normal".

Narra esta apertura como un prólogo jugable con ritmo cinematográfico. No resumas — muéstralo en escenas con peso emocional real.

ESCENA 1 — LA NOCHE EN EL CALLEJÓN:
${G.playerName} regresa tarde a casa. Camino conocido, noche tranquila, nada fuera de lo ordinario. Al cruzar el callejón detrás del mercado de telas escucha voces bajas — una conversación entre dos hombres que claramente no quieren ser escuchados. Uno de ellos es el Consejero Malrik. El otro es desconocido. Lo que ${G.playerName} alcanza a oír no tiene sentido completo todavía — nombres, una cifra de oro, el nombre de un noble al que van a culpar de algo — pero es suficiente. Suficiente para que Malrik, al girarse por instinto, vea la silueta de ${G.playerName} al fondo del callejón. Un segundo de contacto visual en la oscuridad. Luego silencio.

Narra ese momento con tensión contenida: el callejón, las voces, el giro de Malrik, los ojos que se encuentran. Sin persecución todavía — solo el peso de lo que acaba de pasar, el corazón acelerado, las piernas que quieren moverse. Genera 3 acciones para ese instante: correr de inmediato, quedarse quieto hasta que se vayan, o retroceder despacio sin hacer ruido. Indica al jugador que debe elegir antes de que la historia continúe.

Cuando el jugador elija, narra lo que sigue: ${G.playerName} llega a casa. La familia está ahí — una cena fría esperando, una cara conocida que pregunta por qué tardó. Esa noche todo parece normal. Esa noche es la última noche normal.

DOS DÍAS DESPUÉS — LOS GUARDIAS:
Malrik actuó rápido. Los guardias llegan al amanecer. No llaman a la puerta — la rompen. Mientras se llevan a ${G.playerName} con cadenas, desde la calle puede ver humo saliendo de la casa de su familia. Un "accidente". Bien organizado. Nadie en el vecindario sale a mirar.

Narra el arresto con frialdad: las cadenas, el ruido de la puerta al romperse, el humo a lo lejos. La impotencia de no poder hacer nada mientras lo arrastran. Genera 3 acciones: gritar y resistir, preguntar por su familia a los guardias, o memorizar cada cara de cada guardia que lo toca.

EL JUICIO — TRES HORAS:
La sala del tribunal huele a madera vieja y mentiras recientes. Malrik habló dos horas y media. Los testigos estaban bien ensayados. A ${G.playerName} le dieron veinte minutos — suficiente para que el tribunal dijera que fue escuchado. La acusación: traición al reino. La evidencia: documentos que ${G.playerName} nunca firmó, testimonios de personas que nunca conoció, y las muertes de su familia presentadas como "prueba de sus vínculos criminales". El juez ni lo miró al dictar sentencia.

"La condena es Aistair. El condenado será arrojado al Piso 1. Que el dungeon decida."

Narra ese momento — la sentencia, la sala, la cara de Malrik en la primera fila que no muestra triunfo sino alivio calculado. Genera 2 acciones finales antes de la caída: una para mirar a Malrik directamente a los ojos antes de que se lo lleven, una para guardar silencio y grabar todo en la memoria.

LA CAÍDA:
La Marca de Condenado arde al rojo vivo cuando se la graban en la muñeca izquierda. "AISTAIR — SIN RETORNO", dice. Los soldados no explican para qué sirve. La puerta de Aistair es una abertura en la roca, vertical, oscura. No hay escalones. Te arrojan.

La caída dura más de lo que ${G.playerName} esperaba.

Aterriza sobre piedra fría. Tardó un minuto en poder respirar bien. Tardó más en poder ver algo. Lo que vio: una caverna enorme. Hongos bioluminiscentes en el techo que dan una luz azul-verde enfermiza. El suelo cubierto de huesos — demasiados para contarlos, de tamaños distintos, algunos humanos, muchos que no lo son. En las paredes hay mensajes grabados con uñas: fechas, nombres, últimas palabras. Uno dice "PISO 1 — TODAVÍA VIVO — DÍA 3". No hay día 4.

Desde un corredor oscuro que no alcanza a ver llega un sonido. No es un rugido. Es algo sin nombre que hace que su instinto diga una sola cosa con claridad absoluta: moverse.

Malrik está arriba, en el palacio, durmiendo bien esta noche.

Genera 3 acciones iniciales de exploración — una para examinar los mensajes en las paredes, una para orientarse en la caverna buscando salidas o recursos, y una que establezca desde el primer momento que ${G.playerName} no llegó aquí a morir.`,
    kisaki: `CAPÍTULO 1 — "Los Servidores Cerraron". Era el último día de Kronos Online. ${G.playerName} (Kisaki_JP en el juego, nivel 100, el mejor del servidor) se conectó para el evento de cierre. El conteo llegó a cero. Y no salió. Ahora está dentro — pero no como su personaje nivel 100. Está como un avatar nuevo, nivel 1, con su propia cara. El mundo del juego es real: los NPCs tienen vidas, los edificios tienen historia, el cielo tiene física. Y en el horizonte de la ciudad capital hay una torre que el jugador construyó con su personaje. El estandarte que ondea en esa torre tiene su logo de gremio. Una persona del pueblo le señala la torre con orgullo: "Es el Señor Kisaki. Nos protege... si le pagamos suficiente." El tono de esa persona lo dice todo. Genera 3 acciones iniciales.`,
  };

  initPrompt = INIT_PROMPTS[G.storyId] || INIT_PROMPTS['umbral'];

  try {
    let sysPrompt;
    try { sysPrompt = buildSystemPrompt(); } catch(e) {
      addStory(`[SystemPrompt Error: ${e.message}]`, 'system');
      setLoading(false); return;
    }
    addStreamingEntry();
    const result = await callNarrative({
      userMsg: initPrompt,
      systemPrompt: sysPrompt,
      history: G.history,
      onStream: (fullText) => updateStreamingEntry(fullText),
    });
    removeStreamingEntry();

    if (!result.ok) {
      const msg = getNarrativeErrorMessage(result.error);
      addStory(msg, 'system');
      throw result.error;
    }

    pushHistoryMessages(result.userMessage, result.assistantMessage);
    processResponse(result.text);
  } catch(e) {
    removeStreamingEntry();
    console.error('initStory error:', e);
    addStory(`[Error al cargar: ${e.message || e}]`, 'system');
  }
  setLoading(false);
}

function initStoryPanels() {
  const show = (id, condition) => {
    const el = document.getElementById(id);
    if (el) el.style.display = condition ? 'block' : 'none';
  };
  show('eco-panel',      G.storyId === 'eco');
  show('divine-panel',   G.storyId === 'dios_roto');
  show('scar-panel',     G.storyId === 'cicatriz');
  show('parallel-panel', G.storyId === 'precio_reino');
  show('aldric-panel',   G.storyId === 'mas_rapido');
  show('curse-panel',  G.storyId === 'maldicion');
  show('loop-panel',   G.storyId === 'rezero');
  show('kisaki-panel', G.storyId === 'kisaki');
}

// ─────────────────────────────────────
// PROCESS AI RESPONSE
// ─────────────────────────────────────
function processResponse(raw) {
  const parsed = parseNarrativeResponse(raw);

  if (!parsed.ok) {
    if (parsed.fallbackNarration && parsed.fallbackNarration.length > 10) {
      addStory(parsed.fallbackNarration, 'narrator');
      addSystem('⚠ Respuesta parcial recuperada. Continúa tu acción.');
    } else {
      addStory('Las palabras del destino se pierden por un instante...', 'system');
    }
    updateUI();
    return;
  }

  const data = parsed.data;

  // ── MEMORIA EMOCIONAL ──────────────────────────────────────
  // Flashback (antes de la narración principal — se inserta al principio)
  if (data.flashback && typeof data.flashback === 'string') {
    addStory(data.flashback, 'flashback');
  }
  // Sueño (visión onírica — timeAdvance + alta tensión)
  if (data.dream && typeof data.dream === 'string') {
    addStory(data.dream, 'dream');
  }
  // Visión involuntaria (poder, objeto mágico, tensión crítica)
  if (data.vision && typeof data.vision === 'string') {
    addStory(data.vision, 'vision');
    flash('gold');
  }
  // Revelación — descubrimiento que cambia el estado de la historia
  if (data.revelation && typeof data.revelation === 'string') {
    addStory(data.revelation, 'revelation');
    flash('crimson');
  }
  // Susurro / voz interior / pensamiento del protagonista
  if (data.whisper && typeof data.whisper === 'string') {
    addStory(data.whisper, 'whisper');
  }
  // Salto temporal — separador entre escenas
  if (data.time_skip && typeof data.time_skip === 'string') {
    addStory(data.time_skip, 'time_skip');
  }

  // Scene / chapter
  if (data.scene) {
    G.scene = data.scene;
    setSceneLabel(data.scene);
  }
  if (data.chapter_name) {
    G.chapter++;
    G.scene = data.chapter_name;
    document.getElementById('chapter-display').textContent =
      `Capítulo ${G.chapter} — ${data.chapter_name}`;
  }

  // Narration
  if (data.narration) {
    if (data.type === 'dramatic') Music.setState('dramatic');
    addStory(data.narration, data.type === 'dramatic' ? 'dramatic' :
      data.type === 'discovery' ? 'result' : 'narrator');
  }

  // System message
  if (data.systemMessage) addSystem(data.systemMessage);

  // Stat changes
  if (data.hpChange && data.hpChange !== 0) {
    G.hp = Math.max(0, Math.min(G.maxHp, G.hp + data.hpChange));
    if (data.hpChange < 0) {
      flash('red');
      showNotif(`HP ${data.hpChange}`, 'xp');
    } else {
      showNotif(`HP +${data.hpChange}`, 'item');
    }
  }
  if (data.mpChange && data.mpChange !== 0) {
    G.mp = Math.max(0, Math.min(G.maxMp, G.mp + data.mpChange));
  }
  if (data.xpGain && data.xpGain > 0) {
    gainXP(data.xpGain);
  }
  if (data.goldChange && data.goldChange !== 0) {
    G.gold = Math.max(0, G.gold + data.goldChange);
    if (data.goldChange > 0) {
      showNotif(`+${data.goldChange} oro`, 'item');
      Music.sfx('item');
    } else {
      showNotif(`${data.goldChange} oro`, 'xp');
    }
  }

  // Status effects
  if (data.addStatus?.length) {
    data.addStatus.forEach(s => {
      if (!G.statusEffects.includes(s)) G.statusEffects.push(s);
    });
  }
  if (data.removeStatus?.length) {
    G.statusEffects = G.statusEffects.filter(s => !data.removeStatus.includes(s));
  }

  // New item
  if (data.newItem) {
    const safeItem = {
      name: data.newItem.name || 'Objeto Misterioso',
      icon: data.newItem.icon || '📦',
      desc: data.newItem.desc || '',
    };
    G.inventory.push(safeItem);
    showNotif(`Obteniste: ${safeItem.name}`, 'item');
    Music.sfx('item');
    flash('gold');
  }

  // New world skill from story event
  if (data.newSkill) {
    learnWorldSkill(data.newSkill);
  }

  // ── NEW SYSTEMS ──
  // NPC met or updated
  if (data.npcMet) {
    addOrUpdateNPC(data.npcMet);
  }
  // Key decision
  if (data.keyChoice) {
    addKeyChoice(data.keyChoice.text, data.keyChoice.consequence);
  }
  // World flag — decisión que el mundo recordará
  if (data.worldFlag && data.worldFlag.id) {
    addWorldFlag(data.worldFlag);
  }
  // Resolve flag — el mundo reacciona a una decisión pasada
  if (data.resolveFlag && data.resolveFlag.id) {
    resolveWorldFlag(data.resolveFlag.id, data.resolveFlag.desc);
  }
  // WorldMemory commands — eventos que persisten entre historias
  if (Array.isArray(data.worldMemory)) {
    applyWorldMemoryCommands(data.worldMemory);
  }
  // Morality shift
  if (data.moralityShift && data.moralityShift !== 0) {
    shiftMorality(data.moralityShift);
  }
  // Equipment
  if (data.equipItem) {
    equipItem(data.equipItem.slot, data.equipItem);
  }
  // Zone discovery
  if (data.newZone) {
    discoverZone(data.newZone);
  }
  // Journal entry
  if (data.journalEntry) {
    addJournalEntry(data.journalEntry);
  }
  // Time advance
  if (data.timeAdvance) {
    advanceTime();
  }
  // Romance
  if (data.romanceUpdate) {
    addOrUpdateRomance(data.romanceUpdate);
  }
  // Family
  if (data.newChild) {
    addFamilyMember(data.newChild);
  }
  // Consumable item
  if (data.newConsumable) {
    addConsumable(data.newConsumable);
  }

  // Transformation unlock
  if (data.newTransformation) {
    unlockTransformation(data.newTransformation);
  }

  // ── ECO SYSTEM ──────────────────────────────────────────────
  if (data.ecoAwaken && G.storyId === 'eco') {
    const eco = data.ecoAwaken;
    if (eco && eco.id && !G.ecos.find(e => e.id === eco.id)) {
      const ecoColors = { kael:'#c0392b', lira:'#9b72cf', sael:'#44bbff', vorn:'#ff6600', sera:'#44ff88', sexto:'#d4af37' };
      const ecoIcons  = { kael:'⚔️', lira:'🔮', sael:'🕯️', vorn:'🩸', sera:'🕊️', sexto:'👁️' };
      G.ecos.push({
        id: eco.id,
        name: eco.name || eco.id,
        icon: eco.icon || ecoIcons[eco.id] || '💎',
        trauma: eco.trauma || '—',
        abilityName: eco.abilityName || '—',
        color: eco.color || ecoColors[eco.id] || '#9b72cf',
      });
      showNotif(`👁️ Eco despertado: ${eco.name || eco.id}`, 'item');
      flash('gold');
      addSystem(`✦ [ECO DESPERTADO] ${eco.icon || ''} ${eco.name} — Trauma: "${eco.trauma}"`);
      updateEcoUI();
    }
  }
  if (data.ecoInterference && G.storyId === 'eco') {
    const ei = data.ecoInterference;
    G.ecoInterference = ei;
    const banner = document.getElementById('eco-interference-banner');
    const bannerText = document.getElementById('eco-interference-text');
    if (banner && bannerText) {
      bannerText.textContent = `👁 ${ei.ecoName} interfiere: "${ei.description}"`;
      banner.classList.add('active');
      setTimeout(() => { banner.classList.remove('active'); G.ecoInterference = null; }, 7000);
    }
    flash('gold');
  }

  // ── DIOS ROTO SYSTEM ────────────────────────────────────────
  if (data.divineFragment && G.storyId === 'dios_roto') {
    const df = data.divineFragment;
    G.divineFragments++;
    G.divinePowerStability = Math.min(100, G.divinePowerStability + 8);
    showNotif(`⚡ Fragmento divino: ${df.name}`, 'item');
    flash('gold');
    addSystem(`✦ [FRAGMENTO DIVINO] "${df.name}" — ${df.memory}`);
    const mem = document.getElementById('divine-memories');
    if (mem) {
      const div = document.createElement('div');
      div.className = 'divine-memory';
      div.textContent = `"${df.memory}"`;
      mem.appendChild(div);
    }
    updateDivineUI();
  }
  if (data.divineBurst && G.storyId === 'dios_roto') {
    const db = data.divineBurst;
    G.divineBursts++;
    G.divinePowerStability = Math.min(100, G.divinePowerStability + (db.stabilityGain || 3));
    flash('gold');
    addSystem(`⚡ [PODER DESCONTROLADO] ${db.description}`);
    const bLog = document.getElementById('divine-burst-log');
    const bCount = document.getElementById('divine-burst-count');
    if (bLog) { bLog.classList.add('visible'); }
    if (bCount) bCount.textContent = G.divineBursts;
    updateDivineUI();
  }

  // ── CICATRIZ: track deaths via status ──────────────────────
  if (G.storyId === 'cicatriz' && data.addStatus && data.addStatus.includes('Nueva Cicatriz')) {
    G.scars++;
    G.scarPower += 2;
    showNotif(`🩸 Cicatriz #${G.scars} — Poder acumulado`, 'item');
    flash('crimson');
    updateScarUI();
  }

  // ── MALDICIÓN: time advance ─────────────────────────────────
  if (G.storyId === 'maldicion' && data.timeAdvance) {
    G.curseDaysLeft = Math.max(0, G.curseDaysLeft - 3);
    G.curseProgress = Math.min(100, Math.round((21 - G.curseDaysLeft) / 21 * 100));
    if (G.curseDaysLeft <= 7) showNotif(`☠️ ${G.curseDaysLeft} días restantes`, 'item');
    updateCurseUI();
  }

  // ── RE:ZERO: loop checkpoint via systemMessage ──────────────
  if (G.storyId === 'rezero' && data.systemMessage && data.systemMessage.includes('checkpoint')) {
    G.loopCheckpoint = data.scene || G.scene;
  }

  // ── KISAKI: sync level ──────────────────────────────────────
  if (G.storyId === 'kisaki') {
    G.kisakiPlayerLv = G.level;
    updateKisakiUI();
  }

  // Combat start
  if (data.combat && (data.type === 'combat_start' || data.combat.name)) {
    startCombat(data.combat);
    G.lastTurnWasCombat = true;
  }
  if (data.type === 'combat_end') {
    endCombat();
    G.lastTurnWasCombat = true;
  }

  // Quick actions
  if (data.quickActions?.length) {
    setQuickActions(data.quickActions);
  }

  // ── SISTEMA DE ARCOS NARRATIVOS ────────────────────────────
  if (data.tensionShift && typeof data.tensionShift === 'number') {
    G.arc.tension = Math.max(0, Math.min(10, G.arc.tension + data.tensionShift));
  }
  if (data.loomingThreat && typeof data.loomingThreat === 'string') {
    G.arc.looming = data.loomingThreat;
  }
  if (data.pendingTwist === true)  G.arc.pendingTwist = true;
  if (data.pendingTwist === false) G.arc.pendingTwist = false;
  if (data.actAdvance === true) {
    if (G.arc.act < 3) {
      G.arc.act++;
      G.arc.turnsInAct = 0;
      G.arc.peakReached = false;
      const actNames = { 1:'Introducción', 2:'Confrontación', 3:'Resolución' };
      addSystem(`✦ ACTO ${G.arc.act} — ${actNames[G.arc.act]}`);
      flash('gold');
      Music.sfx('levelup');
    }
  }
  // Incrementar turno dentro del acto
  G.arc.turnsInAct = (G.arc.turnsInAct || 0) + 1;
  // Auto-detectar pico de tensión
  if (G.arc.tension >= 8 && !G.arc.peakReached) {
    G.arc.peakReached = true;
  }

  // ── ANCHOR — Registrar momento emocional ───────────────────
  if (data.anchorEvent && typeof data.anchorEvent === 'object') {
    const a = data.anchorEvent;
    if (a.summary && a.type && a.emotion) {
      G.anchors.push({
        turn:    G.turn,
        type:    a.type,
        summary: a.summary,
        emotion: a.emotion,
        scene:   G.scene,
        npc:     a.npc || null,
      });
      if (G.anchors.length > 12) G.anchors.shift(); // máx 12 anchors
      // Notificación sutil según emoción
      const emotionIcon = {
        traicion:'🗡️', perdida:'🕯️', revelacion:'👁️', victoria:'⚡',
        promesa:'🤝', encuentro:'✨', ira:'🔥', culpa:'⛓️',
        esperanza:'🌟', miedo:'🌑', amor:'💜', incredulidad:'❓', determinacion:'⚔️',
      };
      const icon = emotionIcon[a.emotion] || '✦';
      showNotif(`${icon} Momento grabado`, 'item');
    }
  }

  // ── MEMORIA EMOCIONAL — ANCHORS ────────────────────────────
  if (data.anchorEvent && data.anchorEvent.summary) {
    const anchor = {
      turn:    G.turn,
      type:    data.anchorEvent.type    || 'momento',
      summary: data.anchorEvent.summary || '',
      emotion: data.anchorEvent.emotion || 'neutral',
      scene:   G.scene,
    };
    G.anchors.push(anchor);
    if (G.anchors.length > 12) G.anchors.shift(); // máx 12 anchors
  }

  // ── FLASHBACK / SUEÑO / VISIÓN ─────────────────────────────
  if (data.flashback && data.flashback.length > 8) {
    addMemoryEntry(data.flashback, 'flashback');
    Music.setState('dramatic');
    flash('gold');
  }
  if (data.dream && data.dream.length > 8) {
    addMemoryEntry(data.dream, 'dream');
    Music.setState('dramatic');
  }
  if (data.vision && data.vision.length > 8) {
    addMemoryEntry(data.vision, 'vision');
    flash('gold');
    Music.sfx('magic');
  }
  if (data.revelation && data.revelation.length > 8) {
    addMemoryEntry(data.revelation, 'revelation');
    flash('crimson');
    Music.setState('dramatic');
  }
  if (data.whisper && data.whisper.length > 4) {
    addMemoryEntry(data.whisper, 'whisper');
  }
  if (data.time_skip && data.time_skip.length > 2) {
    addMemoryEntry(data.time_skip, 'time_skip');
  }

  // Death
  if (G.hp <= 0) {
    G.hp = 0;
    // ── AISTAIR: muerte narrativa fuera de combate ──
    if (G.storyId === 'aistair') {
      const deathCause = 'el dungeon';
      triggerAistairDeath(deathCause);
      return;
    }
    // ── RE:ZERO: return by death ──
    if (G.storyId === 'rezero') {
      G.loopCount++;
      const deathCause = G.enemy?.name || 'causas desconocidas';
      const deathMemory = `Loop ${G.loopCount}: muerto por ${deathCause} en "${G.scene}" — HP restante antes de morir: ${G.hp}`;
      G.loopMemories.push(deathMemory);
      G.hp = G.maxHp; G.mp = G.maxMp;
      G.statusEffects = ['Consciente'];
      G.inCombat = false; G.enemy = null;
      updateLoopUI(); updateUI();
      addStory(`🔄 RETORNO POR MUERTE — Loop #${G.loopCount}\n\nEl dolor llega primero. Siempre el dolor primero.\n\nLuego la oscuridad — densa, absoluta, sin sonido ni forma. Y en esa oscuridad algo cálido y oscuro te sostiene un instante, como si no quisiera soltarte.\n\nY luego, como si el tiempo mismo se hubiera doblado sobre sí mismo, vuelves. El mismo checkpoint. El mismo cielo. Los mismos rostros que no saben que ya los viste morir.\n\nEl olor a sangre ya no está. Nadie lo recuerda. Nadie excepto tú.\n\nSolo tú cargás con el peso de lo que acaba de pasar en ${G.scene}.`, 'dramatic');
      addSystem(`🔄 Loop #${G.loopCount} | Causa: ${deathCause} | Checkpoint: "${G.loopCheckpoint || G.scene}"\n📖 Lo que aprendiste: ahora sabes cómo y dónde puede ir mal.`);
      setQuickActions(['Actuar diferente esta vez', 'Procesar lo que aprendiste', 'Observar antes de moverte']);
      return;
    }
    G.statusEffects = ['Caído'];
    addSystem('⚰ Has caído. La historia no termina aquí...');
    setQuickActions(['Luchar desde el suelo', 'Invocar última reserva de voluntad', 'Aceptar la derrota... por ahora']);
  }

  updateUI();
}

// ─────────────────────────────────────
// PLAYER ACTION
// ─────────────────────────────────────
async function sendAction() {
  if (G.isLoading || G.inCombat) return;
  const input = document.getElementById('player-input');
  const text = input.value.trim();
  if (!text) return;

  // Detectar si el jugador revela su nombre en esta acción
  if (!G.nameRevealed) {
    const nameLower = G.playerName.toLowerCase();
    const textLower = text.toLowerCase();
    // Patrones comunes de presentación
    const presentationPatterns = [
      `me llamo ${nameLower}`, `mi nombre es ${nameLower}`, `soy ${nameLower}`,
      `llamo ${nameLower}`, `nombre es ${nameLower}`, `llaman ${nameLower}`,
      `me dicen ${nameLower}`, nameLower
    ];
    if (presentationPatterns.some(p => textLower.includes(p))) {
      G.nameRevealed = true;
    }
  }

  input.value = '';
  G.turn++;
  addChoiceEcho(text);
  setLoading(true);

  // Si hay un uso de ítem pendiente, enriquecer el prompt
  let finalText = text;
  if (G._pendingItemUse) {
    finalText = G._pendingItemUse;
    G._pendingItemUse = null;
  }

  try {
    let raw = null;
    let attempts = 0;
    let sysPrompt;
    try {
      sysPrompt = buildSystemPrompt();
    } catch(e) {
      console.error('buildSystemPrompt error:', e);
      addStory(`[SystemPrompt Error: ${e.message}]`, 'system');
      setLoading(false);
      return;
    }

    addStreamingEntry();
    let result = null;
    while ((!result || !result.ok) && attempts < 2) {
      result = await callNarrative({
        userMsg: finalText,
        systemPrompt: sysPrompt,
        history: G.history,
        onStream: (fullText) => updateStreamingEntry(fullText),
      });
      if (!result.ok) {
        attempts++;
        if (attempts >= 2) {
          const msg = getNarrativeErrorMessage(result.error);
          addStory(msg, 'system');
          throw result.error;
        }
        await new Promise(r => setTimeout(r, 1200));
      }
    }
    removeStreamingEntry();

    pushHistoryMessages(result.userMessage, result.assistantMessage);
    processResponse(result.text);
    saveGame();
    if (!G.inCombat && !G.lastTurnWasCombat) checkFreeMode();
    G.lastTurnWasCombat = false;

    // ── SISTEMAS AUTÓNOMOS POR HISTORIA ──
    // Se ejecutan silenciosamente cada N turnos sin interrumpir al jugador
    await runStoryAutonomousSystems();
  } catch(e) {
    removeStreamingEntry();
    console.error('sendAction error:', e);
    addStory(`⚠ Error: ${e?.message || String(e)}`, 'system');
  }
  setLoading(false);
}

function handleKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendAction();
  }
}

// Atajos de teclado globales para combate en tiempo real
document.addEventListener('keydown', function(e) {
  const inInput = document.activeElement && document.activeElement.id === 'player-input';

  // ── ESC — cierra cualquier modal/overlay activo ──────────────────────────
  if (e.key === 'Escape') {
    e.preventDefault();
    // Prioridad: item modal > skills modal > overlays > free mode
    if (document.getElementById('item-modal')?.classList.contains('open')) {
      closeItemModal(); return;
    }
    if (document.getElementById('skills-modal')?.classList.contains('open')) {
      closeSkillsModal(); return;
    }
    const openOverlayEl = document.querySelector('.overlay-panel.active');
    if (openOverlayEl) {
      openOverlayEl.classList.remove('active'); return;
    }
    return;
  }

  // ── TAB — cicla tabs del sidebar (fuera de combate, fuera de input) ───────
  if (e.key === 'Tab' && !inInput && !G.inCombat) {
    e.preventDefault();
    const tabIds = ['tab-stats','tab-equip','tab-npcs','tab-transform','tab-world'];
    const active = document.querySelector('.tab-content.active');
    const currentIdx = tabIds.findIndex(id => id === active?.id);
    const nextIdx = e.shiftKey
      ? (currentIdx - 1 + tabIds.length) % tabIds.length
      : (currentIdx + 1) % tabIds.length;
    const nextTab = tabIds[nextIdx];
    const nextBtn = document.querySelector(`.sidebar-tab[onclick*="${nextTab}"]`);
    switchTab(nextTab, nextBtn);
    return;
  }

  // ── I — inventario (fuera de input) ─────────────────────────────────────
  if (e.code === 'KeyI' && !inInput) {
    e.preventDefault();
    const modal = document.getElementById('item-modal');
    if (modal?.classList.contains('open')) {
      closeItemModal();
    } else {
      // Abre el tab de stats donde está el inventario
      const statsTab = document.querySelector('.sidebar-tab[onclick*="tab-stats"]');
      switchTab('tab-stats', statsTab);
      // Scroll hasta el inventario
      const invPanel = document.querySelector('#tab-stats .panel:last-of-type');
      if (invPanel) invPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    return;
  }

  // ── MODO LIBRE: 1-9 activan actividades por número ───────────────────────
  const freeModeOverlay = document.getElementById('free-mode-overlay');
  if (freeModeOverlay?.classList.contains('active') && !inInput) {
    const numMatch = e.code.match(/^Digit([1-9])$/);
    if (numMatch) {
      e.preventDefault();
      const idx = parseInt(numMatch[1]) - 1;
      // Recopilar cards visibles y no usadas
      const visibleCards = [...document.querySelectorAll('.activity-card')]
        .filter(c => c.style.display !== 'none' && !c.classList.contains('used'));
      if (visibleCards[idx]) {
        visibleCards[idx].click();
      }
      return;
    }
  }

  // ── COMBATE: requiere estar en combate activo ─────────────────────────────
  if (!G.inCombat || !G.combatStarted || inInput) return;

  switch(e.code) {
    case 'KeyQ': e.preventDefault(); combatAction('attack');  break;
    case 'KeyW': e.preventDefault(); combatAction('defend');  break;
    case 'KeyE': e.preventDefault(); combatAction('magic');   break;
    case 'KeyR': e.preventDefault(); combatAction('heal');    break;
    case 'KeyF': e.preventDefault(); combatAction('dodge');   break;
    case 'KeyT': e.preventDefault(); handleTransformKey();    break;
    case 'KeyS': e.preventDefault(); openCombatSkillsModal(); break;
    case 'Space':
      e.preventDefault();
      if (!G.combatStarted && G.inCombat) beginBattle();
      break;
    default: {
      // 1-5 → usar skill por número en combate
      const sm = e.code.match(/^Digit([1-5])$/);
      if (sm) {
        e.preventDefault();
        const skillIdx = parseInt(sm[1]) - 1;
        const availableSkills = G.skills.filter(s => !s.world);
        const skill = availableSkills[skillIdx];
        if (skill) {
          const cooldowns = G._skillCooldowns || {};
          if (cooldowns[skill.id] > 0) {
            showNotif(`${skill.icon} En cooldown`, 'system');
          } else if (G.mp < skill.mp) {
            showNotif(`Sin MP — ${skill.mp} necesario`, 'system');
          } else {
            useCombatSkill(skill.id);
          }
        }
      }
    }
  }
});

// ─────────────────────────────────────
// COMBAT SYSTEM
// ─────────────────────────────────────

export async function streamCombatTransition(userMsg) {
  // Narra el final (o transición narrativa) de un combate con streaming.
  setLoading(true);
  addStreamingEntry();
  try {
    const sysPrompt = buildSystemPrompt();
    const result = await callNarrative({
      userMsg,
      systemPrompt: sysPrompt,
      history: G.history,
      onStream: (fullText) => updateStreamingEntry(fullText),
    });
    removeStreamingEntry();

    if (!result.ok) {
      console.error('streamCombatTransition error:', result.error);
      return;
    }

    pushHistoryMessages(result.userMessage, result.assistantMessage);
    processResponse(result.text);
  } catch (e) {
    removeStreamingEntry();
    console.error('streamCombatTransition error:', e);
  }
  setLoading(false);
}
// ── ESCALADO DE ENEMIGOS ─────────────────────────────────
// Calcula el rango de HP y ATK apropiado para el nivel del jugador
// ─────────────────────────────────────
// ENEMY REAL-TIME LOOP
// ─────────────────────────────────────

// Cooldown en ms por patrón de enemigo
// Cuánto dura la advertencia visual antes del golpe (ms)

// Lógica pasiva por ciclo (DOT, buffs) extraída de enemyTurn
// Ejecutar la acción del enemigo (lógica extraída de enemyTurn)
// ─────────────────────────────────────
// AISTAIR — MUERTE Y RETORNO AL CHECKPOINT
// ─────────────────────────────────────
// ─────────────────────────────────────
// ÁRBOL DE ESPECIALIZACIÓN
// ─────────────────────────────────────
function renderSpecTree() {
  const el = document.getElementById('spec-tree-content');
  if (!el) return;
  const tree = SPEC_TREE[G.playerClass];
  if (!tree) { el.innerHTML = '<div class="spec-locked-msg">Sin árbol para esta clase.</div>'; return; }

  let html = '';

  // ── PASIVAS ACTIVAS ──
  if (G.spec.passives.length > 0) {
    html += `<div class="spec-active-passives"><div class="spec-tier-title">Pasivas activas</div>`;
    html += G.spec.passives.map(p =>
      `<div class="spec-active-passive-item"><span class="spec-pi">${p.icon}</span><span><b>${p.name}</b> — ${p.desc}</span></div>`
    ).join('');
    html += `</div>`;
  }

  // ── TIER 1 ──
  if (G.level < 5) {
    html += `<div class="spec-locked-msg">Alcanza el <span style="color:var(--gold)">nivel 5</span> para elegir tu camino.</div>`;
  } else {
    html += `<div class="spec-tier-title">— Camino <span>Nivel 5</span> —</div>`;
    tree.tier1.forEach(opt => {
      const chosen = G.spec.tier1 === opt.id;
      const locked = G.spec.tier1 && !chosen;
      html += `<div class="spec-option${chosen ? ' chosen' : ''}${locked ? ' locked' : ''}"
        onclick="${locked ? '' : `chooseSpec(1,'${opt.id}')`}">
        <div class="spec-option-header">
          <span class="spec-option-icon">${opt.icon}</span>
          <span class="spec-option-name">${opt.name}</span>
        </div>
        <div class="spec-option-desc">${opt.desc}</div>
        <div class="spec-option-passive">
          <span class="spec-option-passive-name">${opt.passive.icon} ${opt.passive.name}:</span> ${opt.passive.desc}
          ${opt.statBonus ? `<br><span style="color:var(--gold);font-size:0.58rem">Stats: ${Object.entries(opt.statBonus).map(([k,v])=>`${k.toUpperCase()} +${v}`).join(', ')}</span>` : ''}
        </div>
      </div>`;
    });
  }

  // ── TIER 2 ──
  if (G.spec.tier1 && G.level >= 10) {
    const tier2opts = tree.tier2[G.spec.tier1] || [];
    html += `<div class="spec-tier-title">— Maestría <span>Nivel 10</span> —</div>`;
    tier2opts.forEach(opt => {
      const chosen = G.spec.tier2 === opt.id;
      const locked = G.spec.tier2 && !chosen;
      html += `<div class="spec-option${chosen ? ' chosen' : ''}${locked ? ' locked' : ''}"
        onclick="${locked ? '' : `chooseSpec(2,'${opt.id}')`}">
        <div class="spec-option-header">
          <span class="spec-option-icon">${opt.icon}</span>
          <span class="spec-option-name">${opt.name}</span>
        </div>
        <div class="spec-option-desc">${opt.desc}</div>
        <div class="spec-option-passive">
          <span class="spec-option-passive-name">${opt.passive.icon} ${opt.passive.name}:</span> ${opt.passive.desc}
          ${opt.statBonus ? `<br><span style="color:var(--gold);font-size:0.58rem">Stats: ${Object.entries(opt.statBonus).map(([k,v])=>`${k.toUpperCase()} +${v}`).join(', ')}</span>` : ''}
        </div>
      </div>`;
    });
  } else if (G.spec.tier1 && G.level < 10) {
    html += `<div class="spec-locked-msg">Alcanza el <span style="color:var(--gold)">nivel 10</span> para elegir tu maestría.</div>`;
  }

  el.innerHTML = html;
}

function chooseSpec(tier, optId) {
  const tree = SPEC_TREE[G.playerClass];
  if (!tree) return;

  // Validación
  if (tier === 1) {
    if (G.level < 5)  { showNotif('Necesitas nivel 5', 'system'); return; }
    if (G.spec.tier1) { showNotif('Ya elegiste un camino', 'system'); return; }
  }
  if (tier === 2) {
    if (G.level < 10)  { showNotif('Necesitas nivel 10', 'system'); return; }
    if (!G.spec.tier1) { showNotif('Elige primero el camino de nivel 5', 'system'); return; }
    if (G.spec.tier2)  { showNotif('Ya elegiste tu maestría', 'system'); return; }
  }

  // Buscar la opción
  let opt = null;
  if (tier === 1) opt = tree.tier1.find(o => o.id === optId);
  if (tier === 2) opt = (tree.tier2[G.spec.tier1] || []).find(o => o.id === optId);
  if (!opt) return;

  // Aplicar
  if (tier === 1) G.spec.tier1 = optId;
  if (tier === 2) G.spec.tier2 = optId;

  // Aplicar stats
  if (opt.statBonus) {
    Object.entries(opt.statBonus).forEach(([stat, val]) => {
      if (stat === 'mp') { G.maxMp += val; G.mp = Math.min(G.mp + val, G.maxMp); }
      else if (stat === 'hp') { G.maxHp += val; G.hp = Math.min(G.hp + val, G.maxHp); }
      else if (G[stat] !== undefined) G[stat] += val;
    });
  }

  // Guardar pasiva
  G.spec.passives.push({ ...opt.passive, id: optId });

  // Notificar
  const tierLabel = tier === 1 ? 'Camino' : 'Maestría';
  showNotif(`${opt.icon} ${tierLabel}: ${opt.name}`, 'item');
  addSystem(`⚡ [ESPECIALIZACIÓN] ${opt.icon} ${opt.name} — ${opt.passive.name}: ${opt.passive.desc}`);
  flash('gold'); Music.sfx('levelup');

  renderSpecTree();
  updateUI();
  saveGame();
}

function checkSpecUnlock() {
  if (G.level === 5 && !G.spec.tier1) {
    showNotif('⚡ ¡Elige tu especialización!', 'item');
    addSystem('⚡ Nivel 5 alcanzado — Ve al tab Forma para elegir tu camino de especialización.');
  }
  if (G.level === 10 && G.spec.tier1 && !G.spec.tier2) {
    showNotif('⚡ ¡Elige tu maestría!', 'item');
    addSystem('⚡ Nivel 10 alcanzado — Ve al tab Forma para elegir tu maestría.');
  }
}

// Llamar después de que el jugador ataca (ataque básico o habilidad)
// Llamar cuando el jugador recibe daño (en enemyTurn)
// Multiplicador de daño nigromante (llamar antes de calcular daño)
// Multiplicador primer golpe cazador
// ─────────────────────────────────────
// PLAYER ACTION COOLDOWNS
// ─────────────────────────────────────

// ─────────────────────────────────────
// ALLY COMBAT SYSTEM
// ─────────────────────────────────────
// ─────────────────────────────────────
// XP / LEVELING
// ─────────────────────────────────────
export function gainXP(amount) {
  const actual = Math.floor(amount * (G.xpMult || 1.0));
  const xpFx = getEquipEffects().xpBonus;
  G.xp += xpFx > 0 ? Math.floor(actual * (1 + xpFx)) : actual;
  showNotif(`+${actual} XP`, 'xp');
  if (G.xp >= G.xpNext) {
    G.xp -= G.xpNext;
    G.level++;
    G.xpNext = Math.floor(G.xpNext * 1.5);

    // Stat gains
    G.maxHp += Math.floor(G.vit * 1.5) + 5;
    G.hp = G.maxHp;
    G.maxMp += Math.floor(G.mag * 1.2) + 3;
    G.mp = G.maxMp;
    G.str += G.playerClass === 'guerrero' ? 2 : 1;
    G.mag += G.playerClass === 'mago' ? 2 : G.playerClass === 'sanador' ? 2 : 1;
    G.agi += G.playerClass === 'cazador' ? 2 : 1;
    G.vit += 1;

    flash('gold');
    Music.sfx('levelup');
    showNotif(`⚡ NIVEL ${G.level}!`, 'lvl');
    const newTitle = getClassTitle(G.playerClass, G.level);
    const oldTitle = getClassTitle(G.playerClass, G.level - 1);
    if (newTitle !== oldTitle) {
      addSystem(`⬆ NIVEL ${G.level} — Tu poder crece. HP y MP restaurados. ✦ Nuevo título: ${newTitle}`);
      showNotif(`✦ ${newTitle}`, 'item');
    } else {
      addSystem(`⬆ NIVEL ${G.level} — Tu poder crece. HP y MP restaurados.`);
    }
    unlockNewLevelSkills();
    checkSpecUnlock();
  }
  updateUI();
}

// ─────────────────────────────────────
// ROMANCE & FAMILY SYSTEM
// ─────────────────────────────────────

function addOrUpdateRomance(data) {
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
      addSystem(`💍 La unión se ha sellado. ${r.name} y tú están unidos ante Valdris.`);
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

function addFamilyMember(data) {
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

function updateRomanceUI() {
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

// ─────────────────────────────────────
// ENHANCED COMBAT — ENEMY AI PATTERNS
// ─────────────────────────────────────

function addConsumable(itemData) {
  if (!itemData) return;
  // Match by name so same-type items stack
  const existing = G.consumables.find(c => c.name === itemData.name);
  if (existing) {
    existing.qty += itemData.qty || 1;
  } else {
    G.consumables.push({
      id: itemData.id || ('item_' + Date.now()),
      name: itemData.name || 'Objeto',
      icon: itemData.icon || '🧪',
      effect: itemData.effect || 'heal',
      value: itemData.value || 20,
      qty: itemData.qty || 1,
    });
  }
  showNotif(`${itemData.icon||'🧪'} +${itemData.qty||1} ${itemData.name||'Objeto'}`, 'item');
  Music.sfx('item');
  updateCombatItemButtons();
  updateSidebarConsumables();
}

export function clearTransformCooldown() {
  if (_transformCdTimer) { clearTimeout(_transformCdTimer); _transformCdTimer = null; }
  document.querySelectorAll('.btn-transform').forEach(btn => {
    btn.classList.remove('transform-cd-locked','transform-cd','transform-cd-shrink');
  });
}

export function clearItemOutCooldown() {
  if (_itemOutCdTimer) { clearTimeout(_itemOutCdTimer); _itemOutCdTimer = null; }
  _itemOutCdId = null;
  updateSidebarConsumables();
}

/* ── USO DE POCIONES FUERA DE COMBATE ──────────────────────── */
let _itemOutCdTimer = null;
let _itemOutCdId    = null;

function useItemOutOfCombat(itemId) {
  if (G.inCombat) return; // en combate usar el panel de combate
  if (_itemOutCdId) {
    showNotif('⏳ Espera un momento...', 'system');
    return;
  }
  const item = G.consumables.find(c => c.id === itemId);
  if (!item || item.qty <= 0) return;

  item.qty--;
  if (item.qty <= 0) G.consumables = G.consumables.filter(c => c.qty > 0);

  if (item.effect === 'heal') {
    const prev = G.hp;
    G.hp = Math.min(G.maxHp, G.hp + item.value);
    const gained = G.hp - prev;
    showNotif(`${item.icon} +${gained} HP`, 'item');
    spawnDamageNumber(`+${gained}`, 'heal');
    flash('heal');
    Music.sfx('heal');
    addSystem(`Usas ${item.icon} ${item.name} fuera de combate. Recuperas ${gained} HP.`);
  } else if (item.effect === 'mp') {
    const prev = G.mp;
    G.mp = Math.min(G.maxMp, G.mp + item.value);
    const gained = G.mp - prev;
    showNotif(`${item.icon} +${gained} MP`, 'item');
    spawnDamageNumber(`+${gained} MP`, 'heal');
    flash('heal');
    Music.sfx('magic');
    addSystem(`Usas ${item.icon} ${item.name} fuera de combate. Recuperas ${gained} MP.`);
  } else if (item.effect === 'antidote') {
    const had = G.statusEffects.filter(s => s === 'Envenenado' || s === 'Maldito');
    G.statusEffects = G.statusEffects.filter(s => s !== 'Envenenado' && s !== 'Maldito');
    showNotif(`${item.icon} Antídoto aplicado`, 'item');
    spawnDamageNumber('✨ Curado', 'heal');
    Music.sfx('heal');
    addSystem(`Usas ${item.icon} ${item.name}. ${had.length ? `Eliminas: ${had.join(', ')}.` : 'Ya estabas limpio de estados negativos.'}`);
  } else if (item.effect === 'bomb') {
    showNotif('💣 Solo puedes usar bombas en combate', 'system');
    item.qty++; // devolver
    return;
  }

  updateUI();
  updateCombatItemButtons();

  // Cooldown visual 1.5s entre usos
  _itemOutCdId = itemId;
  const cdRow = document.getElementById(`sidebar-item-cd-${itemId}`);
  if (cdRow) cdRow.classList.add('on-cd');

  _itemOutCdTimer = setTimeout(() => {
    _itemOutCdId    = null;
    _itemOutCdTimer = null;
    updateSidebarConsumables(); // re-render para reflejar qty y quitar on-cd
  }, 1500);

  updateSidebarConsumables();
}

function updateSidebarConsumables() {
  const section = document.getElementById('sidebar-consumables-section');
  const list    = document.getElementById('sidebar-consumables-list');
  if (!section || !list) return;

  const usable = G.consumables.filter(c => c.qty > 0);
  if (usable.length === 0) {
    section.style.display = 'none';
    return;
  }
  section.style.display = 'block';

  list.innerHTML = usable.map(c => {
    const isCd     = _itemOutCdId === c.id;
    const inCombat = G.inCombat;
    const isBomb   = c.effect === 'bomb';
    // Bombas solo en combate; HP/MP/antidote solo fuera
    const canUse   = !inCombat && !isCd && !isBomb;
    const btnClass = c.effect === 'mp' ? 'mp' : c.effect === 'bomb' ? 'bomb' : '';
    const label    = c.effect === 'heal' ? `+${c.value} HP`
                   : c.effect === 'mp'   ? `+${c.value} MP`
                   : c.effect === 'bomb' ? '💣 Combate'
                   : '✨ Usar';
    return `
    <div class="consumable-item${isCd ? ' on-cd':''}" id="sidebar-item-cd-${c.id}">
      <span class="consumable-icon">${c.icon}</span>
      <div class="consumable-info">
        <div class="consumable-name">${c.name}</div>
        <div class="consumable-desc">${label}</div>
      </div>
      <span class="consumable-qty">×${c.qty}</span>
      <button class="btn-use-item ${btnClass}" onclick="useItemOutOfCombat('${c.id}')"
        ${canUse ? '' : 'disabled'}
        title="${inCombat ? 'Solo fuera de combate' : isBomb ? 'Solo en combate' : isCd ? 'Espera...' : `Usar ${c.name}`}">
        ${isCd ? '⏳' : inCombat ? '🔒' : 'Usar'}
      </button>
    </div>`;
  }).join('');
}
/* ─────────────────────────────────────────────────────────── */

// ─────────────────────────────────────
// TAB SYSTEM
// ─────────────────────────────────────
function switchTab(tabId, btn) {
  document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  if (btn) btn.classList.add('active');
  if (tabId === 'tab-world') renderMiniMap();
}

// ─────────────────────────────────────
// OVERLAY PANELS
// ─────────────────────────────────────
function openOverlay(id) {
  document.getElementById(id).classList.add('active');
  if (id === 'bestiary-overlay') renderBestiaryFull();
  if (id === 'journal-overlay') {
    renderJournalFull();
    // Update journal header stats
    const statsEl = document.getElementById('journal-stats');
    if (statsEl) {
      const anchors = G.anchors ? G.anchors.length : 0;
      const flags = G.worldFlags ? G.worldFlags.length : 0;
      const resolved = G.worldFlags ? G.worldFlags.filter(f => f.resolved).length : 0;
      const entries = G.journal ? G.journal.length : 0;
      statsEl.innerHTML = `
        <span style="color:var(--lavender)">◈ ${anchors} momentos</span>
        <span style="color:var(--gold)">⚑ ${resolved}/${flags} consecuencias</span>
        <span style="color:var(--text3)">✦ ${entries} entradas</span>
      `;
    }
  }
  if (id === 'map-overlay') renderMapFull();
}
function closeOverlay(id) {
  document.getElementById(id).classList.remove('active');
}

/**
 * Abre el overlay de forja y renderiza las recetas disponibles.
 */
function openForgeOverlay() {
  initForge();
  renderForgePanel();
  document.getElementById('forge-overlay').classList.add('active');
}

/**
 * Renderiza la lista de recetas de forja.
 */
function renderForgePanel() {
  const summaryEl = document.getElementById('forge-summary');
  const listEl = document.getElementById('forge-recipes');
  if (!summaryEl || !listEl) return;

  const summary = getForgeSummary();
  summaryEl.innerHTML = `
    <span>🔨 Forjados: ${summary.totalCrafts}</span>
    <span>⭐ Mejor calidad: ${summary.bestQuality}</span>
    <span>📜 Recetas: ${summary.recipesKnown}</span>
    ${summary.forgeBonus > 0 ? `<span>🔥 Bonus de taller: +${Math.round(summary.forgeBonus * 100)}%</span>` : ''}
  `;

  const recipes = listCraftableRecipes();
  if (recipes.length === 0) {
    listEl.innerHTML = '<div style="color:var(--text3);font-size:0.7rem;text-align:center">No conoces recetas aún.</div>';
    return;
  }

  listEl.innerHTML = recipes.map(r => {
    const materialsHtml = Object.entries(r.materials).map(([matId, qty]) => {
      const owned = getForgeMaterialQty(matId);
      const ok = owned >= qty;
      return `<span style="color:${ok ? 'var(--text2)' : '#c0392b'}">${matId}: ${owned}/${qty}</span>`;
    }).join(' · ');

    const canCraftClass = r.canCraft ? 'can-craft' : 'cannot-craft';
    const disabled = r.canCraft ? '' : 'disabled';

    return `
      <div class="forge-recipe ${canCraftClass}" style="padding:10px;background:var(--bg2);border:1px solid var(--border1);border-radius:6px;display:flex;justify-content:space-between;align-items:center;gap:10px">
        <div style="flex:1">
          <div style="font-size:0.75rem;color:var(--lavender)">${r.icon} ${r.name}</div>
          <div style="font-size:0.55rem;color:var(--text3);margin-top:2px">${r.desc}</div>
          <div style="font-size:0.55rem;color:var(--text3);margin-top:4px">${materialsHtml}</div>
        </div>
        <button class="btn small forge-craft-btn" ${disabled} onclick="craftForgeRecipe('${r.id}')" style="white-space:nowrap">
          Forjar (${r.gold}g)
        </button>
      </div>
    `;
  }).join('');
}

function getForgeMaterialQty(matId) {
  const mats = G.inventory2?.materials || [];
  const found = mats.find(m => m.id === matId);
  return found?.qty || 0;
}

window.craftForgeRecipe = function(recipeId) {
  const result = craftItem(recipeId);
  if (!result.ok) {
    showNotif(result.reason || 'No se pudo forjar.', 'system');
    return;
  }
  // Consumir la acción del modo libre si está activo
  if (G.inFreeMode && G.freeModeActionsLeft > 0) {
    G.freeModeActionsLeft--;
    updateFreeActionsDisplay();
    const resultEl = document.getElementById('result-forge');
    if (resultEl) resultEl.textContent = `+${result.item.icon} ${result.item.name}`;
    logFreeMode(`🔨 Forjaste ${result.item.icon} ${result.item.name} (+${result.item.bonus} ${result.item.stat.toUpperCase()})`);
    Music.sfx('attack'); flash('gold');
    closeOverlay('forge-overlay');
  } else {
    logFreeMode(`🔨 Forjaste ${result.item.icon} ${result.item.name}`);
  }
  renderForgePanel();
  updateUI();
};

/**
 * Abre el overlay de propiedades.
 */
function openPropertiesOverlay() {
  initHousing();
  renderPropertyPanel();
  document.getElementById('properties-overlay').classList.add('active');
}

/**
 * Renderiza el panel de propiedades.
 */
function renderPropertyPanel() {
  const summaryEl = document.getElementById('properties-summary');
  const activeEl = document.getElementById('properties-active');
  const listEl = document.getElementById('properties-list');
  if (!summaryEl || !activeEl || !listEl) return;

  const summary = getHousingSummary();
  summaryEl.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      <span>🏠 Propiedades: ${summary.ownedCount}</span>
      <span>🛏️ Alquiladas: ${summary.rentedCount}</span>
      <span>📜 En alquiler: ${summary.rentedOutCount}</span>
      <span>💰 Renta diaria: ${summary.dailyRent}g</span>
      <span>⛺ Bonus descanso: ${Math.round(summary.restBonus * 100)}%</span>
      <span>📦 Almacén: ${summary.storageCapacity}</span>
      ${summary.rentedOutCount > 0 ? `<button class="btn small" onclick="window.collectRentUI()">💰 Cobrar rentas</button>` : ''}
    </div>
  `;

  const activeProp = getProperty(summary.activeProperty);
  if (activeProp) {
    const type = PROPERTY_TYPES[activeProp.type];
    activeEl.innerHTML = `
      <div style="font-size:0.75rem;color:var(--gold)">🏠 Base activa: ${activeProp.icon} ${activeProp.name}</div>
      <div style="font-size:0.55rem;color:var(--text3);margin-top:2px">${activeProp.desc}</div>
      <div style="font-size:0.55rem;color:var(--text3);margin-top:4px">Tipo: ${type?.label || activeProp.type} · Mejoras: ${(G.housing.upgradesByProperty[activeProp.id] || []).length}/${type?.upgradeSlots || 0}</div>
    `;
  } else {
    activeEl.innerHTML = '<div style="font-size:0.6rem;color:var(--text3);text-align:center">Sin base activa. Compra o alquila una propiedad.</div>';
  }

  const zoneProps = getPropertiesInZone(G.currentZone);
  if (zoneProps.length === 0) {
    listEl.innerHTML = '<div style="color:var(--text3);font-size:0.7rem;text-align:center">No hay propiedades disponibles en esta zona.</div>';
    return;
  }

  listEl.innerHTML = zoneProps.map(p => {
    const type = PROPERTY_TYPES[p.type];
    const isOwned = G.housing.ownedProperties.includes(p.id);
    const isRented = G.housing.rentedProperties.includes(p.id);
    const isActive = G.housing.activeProperty === p.id;
    const isRentedOut = G.housing.rentedOutProperties.includes(p.id);
    const upgrades = G.housing.upgradesByProperty[p.id] || [];
    const price = getPropertyPrice(p.zoneId, p.price);

    let actions = '';
    if (isOwned) {
      actions += `<button class="btn small" onclick="window.setActivePropertyUI('${p.id}')">Activar</button>`;
      actions += `<button class="btn small" onclick="window.toggleRentOutUI('${p.id}')">${isRentedOut ? 'Dejar de alquilar' : 'Alquilar'}</button>`;
      actions += `<button class="btn small" onclick="window.sellPropertyUI('${p.id}')">Vender (${Math.floor(price * 0.6)}g)</button>`;
      if (upgrades.length < (type?.upgradeSlots || 0)) {
        actions += `<button class="btn small" onclick="window.buyUpgradeUI('${p.id}')">Mejorar</button>`;
      }
    } else if (isRented) {
      actions += `<button class="btn small" onclick="window.setActivePropertyUI('${p.id}')">Activar</button>`;
    } else if (type?.canOwn) {
      actions += `<button class="btn small" onclick="window.buyPropertyUI('${p.id}')">Comprar (${price}g)</button>`;
    } else {
      actions += `<button class="btn small" onclick="window.rentPropertyUI('${p.id}')">Alquilar (${price}g)</button>`;
    }

    const upgradesHtml = upgrades.length
      ? `<div style="font-size:0.5rem;color:var(--text3);margin-top:4px">Mejoras: ${upgrades.map(u => getUpgrade(u)?.icon || '').join(' ')}</div>`
      : '';

    return `
      <div class="property-card" style="padding:10px;background:var(--bg2);border:1px solid ${isActive ? 'var(--gold)' : 'var(--border1)'};border-radius:6px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div style="flex:1">
            <div style="font-size:0.75rem;color:var(--lavender)">${p.icon} ${p.name} ${isActive ? '◉' : ''}</div>
            <div style="font-size:0.55rem;color:var(--text3);margin-top:2px">${p.desc}</div>
            <div style="font-size:0.55rem;color:var(--text3);margin-top:4px">
              Tipo: ${type?.label || p.type} · Almacén: ${type?.baseStorage || 0} · Renta: ${p.rent || 0}g/día
            </div>
            ${upgradesHtml}
          </div>
          <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
            ${actions}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ── Handlers de propiedades expuestos a window ──
window.openPropertiesOverlay = openPropertiesOverlay;

window.buyPropertyUI = function(id) {
  const result = buyProperty(id);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderPropertyPanel();
  updateUI();
};

window.rentPropertyUI = function(id) {
  const result = rentProperty(id);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderPropertyPanel();
  updateUI();
};

window.sellPropertyUI = function(id) {
  const result = sellProperty(id);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderPropertyPanel();
  updateUI();
};

window.setActivePropertyUI = function(id) {
  const result = setActiveProperty(id);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderPropertyPanel();
  updateUI();
};

window.toggleRentOutUI = function(id) {
  const result = toggleRentOut(id);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderPropertyPanel();
  updateUI();
};

window.buyUpgradeUI = function(propertyId) {
  const active = G.housing.activeProperty;
  // Solo mejorar desde la base activa para simplificar
  if (active !== propertyId) {
    showNotif('Debes activar esta propiedad para mejorarla.', 'system');
    return;
  }
  const available = Object.values(PROPERTY_UPGRADES).filter(u =>
    u.type === 'any' || u.type === getProperty(propertyId)?.type
  );
  if (available.length === 0) return;
  // Por ahora compra la primera mejora disponible no comprada
  const upgrades = G.housing.upgradesByProperty[propertyId] || [];
  const next = available.find(u => !upgrades.includes(u.id));
  if (!next) { showNotif('No quedan mejoras disponibles.', 'system'); return; }
  const result = buyUpgrade(propertyId, next.id);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderPropertyPanel();
  updateUI();
};

window.collectRentUI = function() {
  const result = collectRent();
  showNotif(result.gold > 0 ? `Cobraste ${result.gold}g de alquileres.` : 'No hay rentas pendientes.', result.gold > 0 ? 'gold' : 'info');
  renderPropertyPanel();
  updateUI();
};

/**
 * Abre el overlay de misiones.
 */
function openQuestsOverlay() {
  initQuests();
  renderQuestPanel();
  document.getElementById('quests-overlay').classList.add('active');
}

/**
 * Renderiza el panel de misiones.
 */
function renderQuestPanel() {
  const summaryEl = document.getElementById('quests-summary');
  const activeEl = document.getElementById('quests-active');
  const availableEl = document.getElementById('quests-available');
  if (!summaryEl || !activeEl || !availableEl) return;

  const summary = getQuestSummary();
  summaryEl.innerHTML = `
    <span>📜 Activas: ${summary.active}</span>
    <span>✅ Completadas: ${summary.completed}</span>
    <span>❌ Fallidas: ${summary.failed}</span>
  `;

  if (summary.secondary.length === 0) {
    activeEl.innerHTML = '<div style="color:var(--text3);font-size:0.65rem;text-align:center;padding:10px">No tienes misiones activas.</div>';
  } else {
    activeEl.innerHTML = summary.secondary.map(q => {
      const typeInfo = getQuestTypeInfo(q.type);
      return `
        <div class="quest-card" style="padding:10px;background:var(--bg2);border:1px solid var(--border1);border-radius:6px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
            <div style="flex:1">
              <div style="font-size:0.75rem;color:var(--lavender)">${typeInfo?.icon || '📜'} ${q.title}</div>
              <div style="font-size:0.55rem;color:var(--text3);margin-top:2px">${q.desc}</div>
              <div style="font-size:0.55rem;color:var(--text3);margin-top:4px">
                Progreso: ${q.progress}/${q.target.count} · ${typeInfo?.label || q.type}
              </div>
              <div style="font-size:0.5rem;color:var(--gold);margin-top:2px">
                Recompensa: ${q.rewards.gold || 0}g · ${q.rewards.xp || 0} XP${q.rewards.reputation ? ` · rep +${q.rewards.reputation}` : ''}
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">
              ${q.completed ? `<button class="btn small" onclick="window.completeQuestUI('${q.id}')">Entregar</button>` : ''}
              <button class="btn small" onclick="window.abandonQuestUI('${q.id}')">Abandonar</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  // Misiones disponibles en la zona (plantillas)
  const templates = getAvailableTemplates(G.level).slice(0, 4);
  if (templates.length === 0) {
    availableEl.innerHTML = '<div style="color:var(--text3);font-size:0.65rem;text-align:center;padding:10px">No hay misiones disponibles en esta zona.</div>';
  } else {
    availableEl.innerHTML = templates.map(t => {
      const typeInfo = getQuestTypeInfo(t.type);
      return `
        <div class="quest-card" style="padding:10px;background:var(--bg2);border:1px solid var(--border1);border-radius:6px">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
            <div style="flex:1">
              <div style="font-size:0.75rem;color:var(--lavender)">${typeInfo?.icon || '📜'} ${t.title}</div>
              <div style="font-size:0.55rem;color:var(--text3);margin-top:2px">${t.desc}</div>
              <div style="font-size:0.5rem;color:var(--gold);margin-top:2px">
                ${t.giver} · Recompensa: ${t.rewards.gold || 0}g · ${t.rewards.xp || 0} XP
              </div>
            </div>
            <button class="btn small" onclick="window.acceptQuestUI('${t.id}')">Aceptar</button>
          </div>
        </div>
      `;
    }).join('');
  }
}

function getQuestTypeInfo(typeId) {
  // Importado de data/quests.js, evitamos circular import
  const types = {
    hunt: { label: 'Caza', icon: '🏹' },
    gather: { label: 'Recolección', icon: '🌿' },
    escort: { label: 'Escolta', icon: '🛡️' },
    explore: { label: 'Exploración', icon: '🗺️' },
    investigate: { label: 'Investigación', icon: '🔍' },
    bounty: { label: 'Recompensa', icon: '💰' },
  };
  return types[typeId];
}

window.acceptQuestUI = function(templateId) {
  const result = acceptQuest(templateId);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderQuestPanel();
  updateUI();
};

window.completeQuestUI = function(questId) {
  const result = completeQuest(questId);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderQuestPanel();
  updateUI();
};

window.abandonQuestUI = function(questId) {
  const result = abandonQuest(questId);
  if (!result.ok) { showNotif(result.reason, 'system'); return; }
  renderQuestPanel();
  updateUI();
};

/**
 * Abre el overlay de facciones y economía.
 */
function openFactionsOverlay() {
  initEconomy();
  renderFactionsPanel();
  document.getElementById('factions-overlay').classList.add('active');
}

/**
 * Renderiza el panel de facciones.
 */
function renderFactionsPanel() {
  const summaryEl = document.getElementById('factions-summary');
  const listEl = document.getElementById('factions-list');
  if (!summaryEl || !listEl) return;

  const summary = getEconomySummary();
  summaryEl.innerHTML = `
    <span>💰 Multiplicador de precios local: ${summary.currentZoneMult.toFixed(2)}×</span>
  `;

  const factions = Object.values(FACTIONS);
  if (factions.length === 0) {
    listEl.innerHTML = '<div style="color:var(--text3);font-size:0.7rem;text-align:center">No hay facciones conocidas.</div>';
    return;
  }

  listEl.innerHTML = factions.map(f => {
    const rep = summary.reputation[f.id] || 0;
    const power = summary.factionPower[f.id] || 50;
    const relation = rep >= 50 ? 'Aliada' : rep <= -50 ? 'Hostil' : 'Neutral';
    const relationColor = rep >= 50 ? '#2ecc71' : rep <= -50 ? '#c0392b' : '#aaaaaa';

    return `
      <div class="faction-card" style="padding:10px;background:var(--bg2);border:1px solid var(--border1);border-radius:6px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div style="flex:1">
            <div style="font-size:0.75rem;color:${f.color}">${f.icon} ${f.name}</div>
            <div style="font-size:0.55rem;color:var(--text3);margin-top:2px">${f.desc}</div>
            <div style="font-size:0.55rem;color:var(--text3);margin-top:4px">
              Territorios: ${f.territories.join(', ') || 'ninguno'}
            </div>
          </div>
          <div style="text-align:right;font-size:0.6rem">
            <div style="color:${relationColor}">${relation}</div>
            <div>Rep: ${rep}/100</div>
            <div>Poder: ${power}/100</div>
          </div>
        </div>
        <div style="margin-top:6px;height:4px;background:rgba(255,255,255,0.1);border-radius:2px;overflow:hidden">
          <div style="width:${Math.max(0, Math.min(100, rep + 100) / 2)}%;height:100%;background:${relationColor}"></div>
        </div>
      </div>
    `;
  }).join('');
}

window.openFactionsOverlay = openFactionsOverlay;

/**
 * Abre el overlay de memoria del mundo.
 */
function openWorldMemoryOverlay() {
  initWorldMemory();
  renderWorldMemoryPanel();
  document.getElementById('world-memory-overlay').classList.add('active');
}

/**
 * Renderiza el panel de memoria del mundo.
 */
function renderWorldMemoryPanel() {
  const summaryEl = document.getElementById('world-memory-summary');
  const listEl = document.getElementById('world-memory-list');
  if (!summaryEl || !listEl) return;

  const memory = getWorldMemory();
  const eventCount = memory.events?.length || 0;
  summaryEl.innerHTML = `
    <span>📜 ${eventCount} evento${eventCount !== 1 ? 's' : ''} registrado${eventCount !== 1 ? 's' : ''}</span>
    ${memory.destroyedZones.length ? ` · 🏚️ ${memory.destroyedZones.length} zonas destruidas` : ''}
    ${memory.deadNpcs.length ? ` · 💀 ${memory.deadNpcs.length} NPCs muertos` : ''}
  `;

  const events = (memory.events || []).slice().reverse();
  if (events.length === 0) {
    listEl.innerHTML = '<div style="color:var(--text3);font-size:0.7rem;text-align:center">El mundo aún no guarda recuerdos.</div>';
    return;
  }

  listEl.innerHTML = events.map(e => `
    <div class="world-memory-card" style="padding:10px;background:var(--bg2);border:1px solid var(--border1);border-radius:6px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div style="font-size:0.75rem;color:var(--text2)">${e.title}</div>
        <div style="font-size:0.55rem;color:var(--text3)">Día ${e.day}</div>
      </div>
      <div style="font-size:0.6rem;color:var(--text3);margin-top:4px">${e.desc}</div>
    </div>
  `).join('');
}

window.openWorldMemoryOverlay = openWorldMemoryOverlay;

/**
 * Viaje rápido desde el mapa (llamado por onclick en el SVG).
 * Refresca el mapa, la UI de estado y guarda.
 */
window.gameTravelTo = function gameTravelTo(zoneId) {
  const result = travelTo(zoneId);
  if (!result.ok) {
    showNotif(result.reason || 'No puedes viajar allí.', 'system');
    return;
  }
  renderMapFull();
  renderMiniMap();
  updateStatusBar();
  saveGame();
};

// ─────────────────────────────────────
// NPC SYSTEM
// ─────────────────────────────────────
function addOrUpdateNPC(npcData) {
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

function updateNPCUI() {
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

// ─────────────────────────────────────
// KEY DECISIONS SYSTEM (duplicate guard)
// ─────────────────────────────────────
// Already defined above — skip duplicates

// ─────────────────────────────────────
// KEY DECISIONS SYSTEM
// ─────────────────────────────────────
function addKeyChoice(text, consequence) {
  if (!text) return;
  G.keyChoices.push({ turn: G.turn, text, consequence: consequence || '' });
  if (G.keyChoices.length > 10) G.keyChoices.shift();
  showNotif('⚖ Decisión registrada', 'lvl');
  updateKeyChoicesUI();
}

function updateKeyChoicesUI() {
  const list = document.getElementById('key-choices-list');
  if (!list) return;
  if (G.keyChoices.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.65rem;font-style:italic;padding:4px">Aún no has tomado decisiones importantes...</div>';
    return;
  }
  list.innerHTML = G.keyChoices.slice(-6).reverse().map(c => `
    <div style="padding:5px 8px;background:var(--bg2);border-left:2px solid var(--lavender);border-radius:2px;margin-bottom:4px">
      <div style="font-size:0.7rem;color:var(--text2)">${c.text}</div>
      ${c.consequence ? `<div style="font-family:'JetBrains Mono',monospace;font-size:0.5rem;color:var(--text3);margin-top:2px">→ ${c.consequence}</div>` : ''}
    </div>
  `).join('');
}

// ─────────────────────────────────────
// MORALITY SYSTEM
// ─────────────────────────────────────
function shiftMorality(amount) {
  if (!amount) return;
  G.morality = Math.max(0, Math.min(100, G.morality + amount));
  updateMoralityUI();
}

function updateMoralityUI() {
  const bar = document.getElementById('morality-bar');
  const title = document.getElementById('morality-title');
  const pct = G.morality;
  bar.style.width = pct + '%';

  if (pct >= 80) { title.textContent = 'Luminoso'; bar.style.background = 'linear-gradient(90deg, #4488ff, #88ccff)'; }
  else if (pct >= 60) { title.textContent = 'Noble'; bar.style.background = 'linear-gradient(90deg, #4488ff, var(--lavender))'; }
  else if (pct >= 40) { title.textContent = 'Equilibrio'; bar.style.background = 'linear-gradient(90deg, var(--mana), var(--lavender))'; }
  else if (pct >= 20) { title.textContent = 'Sombrío'; bar.style.background = 'linear-gradient(90deg, var(--lavender), var(--crimson))'; }
  else { title.textContent = 'Oscuro'; bar.style.background = 'linear-gradient(90deg, var(--crimson), #660000)'; }
}

// ─────────────────────────────────────
// EQUIPMENT SYSTEM
// ─────────────────────────────────────
function equipItem(slot, itemData) {
  if (!itemData || !slot) return;

  // Quality tiers with multipliers and colors
  const QUALITY = {
    common:    { label:'Común',     color:'#aaaaaa', mult:1.0 },
    rare:      { label:'Raro',      color:'#5dade2', mult:1.4 },
    epic:      { label:'Épico',     color:'#9b72cf', mult:1.8 },
    legendary: { label:'Legendario',color:'#ffd700', mult:2.5 },
  };
  const q = QUALITY[itemData.quality] || QUALITY.common;
  const finalBonus = Math.round((itemData.bonus || 2) * q.mult);

  G.equipment[slot] = {
    name:    itemData.name,
    icon:    itemData.icon || (slot === 'weapon' ? '⚔️' : slot === 'armor' ? '🛡️' : '💍'),
    stat:    itemData.stat || (slot === 'weapon' ? 'str' : slot === 'armor' ? 'vit' : 'mag'),
    bonus:   finalBonus,
    quality: itemData.quality || 'common',
    qColor:  q.color,
    qLabel:  q.label,
    desc:    itemData.desc || null,
    effect:  itemData.effect || null,   // e.g. {type:'crit',value:0.08} or {type:'mp_regen',value:3}
  };

  const qLabel = q.label !== 'Común' ? ` [${q.label}]` : '';
  showNotif(`${G.equipment[slot].icon} Equipado: ${itemData.name}${qLabel}`, 'item');
  if (q.label === 'Legendario') flash('gold');
  else if (q.label === 'Épico') flash('purple');
  Music.sfx('item');
  updateEquipUI();
  applyEquipEffects();

  // Flash the Equip tab in gold so the player knows to check it
  const equipTab = document.querySelector('.sidebar-tab[onclick*="tab-equip"]');
  if (equipTab && !equipTab.classList.contains('active')) {
    equipTab.style.transition = 'color 0.3s, border-color 0.3s';
    equipTab.style.color = 'var(--gold)';
    equipTab.style.borderBottomColor = 'var(--gold)';
    setTimeout(() => {
      equipTab.style.color = '';
      equipTab.style.borderBottomColor = '';
    }, 3000);
  }
}

// Applies passive effects from equipped items (called after equip and on combat start)
// Returns special effects from equipped items: { critBonus, mpRegen, hpRegen, dmgReduction, xpBonus }
function updateEquipUI() {
  const STAT_LABELS = { str:'FUE', mag:'MAG', agi:'AGI', vit:'VIT' };
  const EFFECT_LABELS = {
    crit:             v => `+${Math.round(v*100)}% crítico`,
    mp_regen:         v => `+${v} MP/turno`,
    hp_regen:         v => `+${v} HP/turno`,
    damage_reduction: v => `-${Math.round(v*100)}% daño`,
    xp_bonus:         v => `+${Math.round(v*100)}% XP`,
  };

  ['weapon','armor','accessory'].forEach(slot => {
    const eq = G.equipment[slot];
    const nameEl  = document.getElementById(`equip-${slot}-name`);
    const bonusEl = document.getElementById(`equip-${slot}-bonus`);
    if (!nameEl) return;

    if (eq) {
      const statLabel = STAT_LABELS[eq.stat] || eq.stat;
      const qColor    = eq.qColor || '#aaaaaa';

      // Effect label if present
      let effectStr = '';
      if (eq.effect?.type && EFFECT_LABELS[eq.effect.type]) {
        effectStr = ` · ${EFFECT_LABELS[eq.effect.type](eq.effect.value)}`;
      }

      nameEl.innerHTML = `<span style="color:${qColor}">${eq.icon} ${eq.name}</span>`;
      nameEl.classList.remove('empty');

      bonusEl.innerHTML = `<span style="color:${qColor}">+${eq.bonus} ${statLabel}${effectStr}</span>`;

      // Show desc if present — inject below bonus in the slot
      const slotEl   = document.getElementById(`equip-${slot}`);
      let descEl = slotEl?.querySelector('.equip-item-desc');
      if (eq.desc) {
        if (!descEl) {
          descEl = document.createElement('div');
          descEl.className = 'equip-item-desc';
          descEl.style.cssText = 'font-size:0.52rem;color:var(--text3);font-style:italic;margin-top:2px;grid-column:2/4;line-height:1.4';
          slotEl?.appendChild(descEl);
        }
        descEl.textContent = eq.desc;
      } else if (descEl) {
        descEl.remove();
      }

      // Quality badge in slot label
      if (eq.qLabel && eq.qLabel !== 'Común') {
        const labelEl = slotEl?.querySelector('.equip-slot-label');
        if (labelEl) labelEl.innerHTML = `${slot === 'weapon' ? 'Arma' : slot === 'armor' ? 'Armadura' : 'Accesorio'} <span style="color:${qColor};font-size:0.45rem;letter-spacing:0.1em">[${eq.qLabel.toUpperCase()}]</span>`;
      }

    } else {
      nameEl.textContent = 'Sin equipar';
      nameEl.classList.add('empty');
      bonusEl.textContent = '';
      const slotEl = document.getElementById(`equip-${slot}`);
      slotEl?.querySelector('.equip-item-desc')?.remove();
      const labelEl = slotEl?.querySelector('.equip-slot-label');
      if (labelEl) labelEl.textContent = slot === 'weapon' ? 'Arma' : slot === 'armor' ? 'Armadura' : 'Accesorio';
    }
  });

  const b = getEquipBonuses();
  const fx = getEquipEffects();
  const total = Object.values(b).reduce((a,c) => a + c, 0);
  const fxParts = [];
  if (fx.critBonus)      fxParts.push(`+${Math.round(fx.critBonus*100)}% CRIT`);
  if (fx.mpRegen)        fxParts.push(`+${fx.mpRegen} MP/t`);
  if (fx.hpRegen)        fxParts.push(`+${fx.hpRegen} HP/t`);
  if (fx.dmgReduction)   fxParts.push(`-${Math.round(fx.dmgReduction*100)}% DMG`);
  if (fx.xpBonus)        fxParts.push(`+${Math.round(fx.xpBonus*100)}% XP`);

  const totalEl = document.getElementById('equip-total-bonus');
  if (totalEl) totalEl.innerHTML = `+${total} stats${fxParts.length ? ' · <span style="color:#9b72cf">'+fxParts.join(' ')+'</span>' : ''}`;
}

// ─────────────────────────────────────
// BESTIARY SYSTEM
// ─────────────────────────────────────
function renderBestiaryFull() {
  const list = document.getElementById('bestiary-full-list');
  if (G.bestiary.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.75rem;text-align:center;font-style:italic;padding:20px">No has encontrado criaturas aún...</div>';
    return;
  }
  list.innerHTML = G.bestiary.map(b => `
    <div class="bestiary-entry" style="margin-bottom:8px">
      <div class="bestiary-icon">${b.avatar}</div>
      <div class="bestiary-info">
        <div class="bestiary-name">${b.name}</div>
        <div class="bestiary-details">${b.title} · HP Máx: ${b.maxHp} · Zona: ${ZONES[b.zone]?.name || getActiveZones()[b.zone]?.name || b.zone}</div>
      </div>
      <div class="bestiary-count">×${b.timesDefeated}</div>
    </div>
  `).join('');
}

// ─────────────────────────────────────
// WORLD FLAGS — DECISIONES CON PESO DIFERIDO
// ─────────────────────────────────────
function addWorldFlag(flag) {
  // flag: { id, label, icon, value, category }
  if (!flag || !flag.id || !flag.label) return;
  // Evitar duplicados — actualizar si ya existe
  const existing = G.worldFlags.findIndex(f => f.id === flag.id);
  if (existing >= 0) {
    G.worldFlags[existing] = { ...G.worldFlags[existing], ...flag, turn: G.turn };
  } else {
    G.worldFlags.push({
      id: flag.id,
      label: flag.label,
      icon: flag.icon || '⚑',
      turn: G.turn,
      value: flag.value || 'neutral',  // 'light' | 'dark' | 'neutral'
      category: flag.category || 'decision',  // 'decision'|'relacion'|'mundo'|'secreto'
      resolved: false,
      resolvedTurn: null,
      resolvedDesc: null,
    });
  }
  updateWorldFlagsUI();
}

function resolveWorldFlag(id, desc) {
  // Marcar un flag como "el mundo reaccionó" — llamado desde processResponse
  const flag = G.worldFlags.find(f => f.id === id);
  if (!flag) return;
  flag.resolved = true;
  flag.resolvedTurn = G.turn;
  flag.resolvedDesc = desc || '';
  updateWorldFlagsUI();
  // Notificación visual sutil
  showNotif(`⚑ ${flag.label} — consecuencia revelada`, 'lvl');
}

/**
 * Aplica comandos de WorldMemory devueltos por la IA.
 * Cada comando ya fue validado contra AI_RESPONSE_SCHEMA.
 */
function applyWorldMemoryCommands(commands) {
  if (!Array.isArray(commands)) return;
  for (const cmd of commands) {
    if (!cmd || !cmd.type) continue;
    try {
      switch (cmd.type) {
        case 'npc_dead':
          if (cmd.npcName) markNpcDead(cmd.npcName, cmd.storyId || G.storyId);
          break;
        case 'zone_destroyed':
          if (cmd.zoneId) markZoneDestroyed(cmd.zoneId, cmd.reason || '');
          break;
        case 'faction_risen':
          if (cmd.factionId) markFactionStatus(cmd.factionId, 'risen');
          break;
        case 'faction_fallen':
          if (cmd.factionId) markFactionStatus(cmd.factionId, 'fallen');
          break;
        case 'story_completed':
          if (cmd.storyId) markStoryCompleted(cmd.storyId, cmd.ending || null);
          break;
        case 'key_choice':
          if (cmd.text) recordKeyChoice({ id: cmd.id, text: cmd.text, category: cmd.category || 'general' });
          break;
        default:
          // Tipo desconocido: registrar como evento genérico si tiene descripción
          if (cmd.text || cmd.reason) {
            recordWorldEvent({ type: cmd.type, title: cmd.text || 'Evento mundial', desc: cmd.reason || '' });
          }
      }
    } catch (err) {
      console.error('[applyWorldMemoryCommands] Error aplicando comando:', cmd, err);
    }
  }
}

function updateWorldFlagsUI() {
  const el = document.getElementById('world-flags-list');
  if (!el) return;
  const flags = G.worldFlags;
  if (!flags || flags.length === 0) {
    el.innerHTML = '<div style="color:var(--text3);font-size:0.62rem;font-style:italic;padding:4px 0">Ninguna decisión ha marcado el mundo aún...</div>';
    return;
  }

  const valueColor = { light: 'var(--mana)', dark: 'var(--crimson)', neutral: 'var(--text2)' };
  const categoryIcon = { decision: '⚖', relacion: '❤', mundo: '🌍', secreto: '◈' };

  // Update pending badge
  const badge = document.getElementById('flags-pending-badge');
  if (badge) {
    const pending = flags.filter(f => !f.resolved).length;
    badge.style.display = pending > 0 ? 'inline' : 'none';
    badge.textContent = `${pending} pendiente${pending !== 1 ? 's' : ''}`;
  }

  el.innerHTML = flags.slice(-8).reverse().map(f => {
    const col = valueColor[f.value] || 'var(--text2)';
    const catIcon = categoryIcon[f.category] || '⚑';
    const resolvedBlock = f.resolved
      ? `<div style="font-family:'JetBrains Mono',monospace;font-size:0.52rem;color:var(--gold);margin-top:3px;padding-left:8px;border-left:1px solid var(--gold)">↳ T${f.resolvedTurn}: ${f.resolvedDesc}</div>`
      : `<div style="font-size:0.52rem;color:var(--text3);margin-top:2px;font-style:italic">pendiente...</div>`;
    return `
      <div style="padding:5px 7px;margin-bottom:5px;background:var(--bg2);border-left:2px solid ${col};border-radius:2px">
        <div style="display:flex;align-items:center;gap:5px">
          <span style="font-size:0.65rem">${f.icon}</span>
          <span style="font-size:0.65rem;color:${col};flex:1">${f.label}</span>
          <span style="font-size:0.5rem;color:var(--text3)">${catIcon} T${f.turn}</span>
        </div>
        ${resolvedBlock}
      </div>`;
  }).join('');
}

// ─────────────────────────────────────
// JOURNAL SYSTEM
// ─────────────────────────────────────
function addJournalEntry(text) {
  if (!text) return;
  G.journal.push({
    chapter: G.chapter,
    scene: G.scene,
    text: text,
    turn: G.turn,
  });
}

function renderJournalFull() {
  const list = document.getElementById('journal-full-list');

  // Agregar anchors al diario como entradas especiales
  const allEntries = [];

  // Entradas de diario normales
  G.journal.forEach(j => allEntries.push({ ...j, _type: 'journal' }));

  // Anchors emocionales — aparecen como entradas visuales propias
  if (G.anchors) {
    G.anchors.forEach(a => allEntries.push({
      chapter: a.scene || '—',
      scene: a.scene || '',
      text: a.summary,
      turn: a.turn,
      emotion: a.emotion,
      anchorType: a.type,
      npc: a.npc,
      _type: 'anchor',
    }));
  }

  // Decisiones clave con consecuencias resueltas
  if (G.worldFlags) {
    G.worldFlags.filter(f => f.resolved).forEach(f => allEntries.push({
      chapter: '—',
      scene: 'Consecuencia',
      text: `${f.icon} ${f.label} — ${f.resolvedDesc}`,
      turn: f.resolvedTurn,
      _type: 'consequence',
      flagValue: f.value,
    }));
  }

  // Aplicar filtro de tipo
  const activeFilter = typeof _journalFilter !== 'undefined' ? _journalFilter : 'all';
  const filtered = activeFilter === 'all' ? allEntries : allEntries.filter(e => e._type === activeFilter);

  // Ordenar por turno
  filtered.sort((a, b) => (a.turn || 0) - (b.turn || 0));

  if (filtered.length === 0) {
    list.innerHTML = '<div style="color:var(--text3);font-size:0.75rem;text-align:center;font-style:italic;padding:20px;line-height:1.8">Tu historia aún no ha dejado huella...<br><span style="font-size:0.6rem;opacity:0.5">Las decisiones que tomes, los momentos que te marquen,<br>y las consecuencias que lleguen — todo quedará aquí.</span></div>';
    return;
  }

  // Agrupar por capítulo
  const byChapter = {};
  filtered.forEach(e => {
    const key = e.chapter || '—';
    if (!byChapter[key]) byChapter[key] = [];
    byChapter[key].push(e);
  });

  const emotionColor = {
    ira: '#ff4444', culpa: '#aa66ff', esperanza: '#44aaff',
    miedo: '#ff8844', amor: '#ff88aa', incredulidad: '#aaaaff',
    determinacion: '#44ffaa', alivio: '#88ffaa', orgullo: '#ffd700',
  };
  const anchorTypeLabel = {
    traicion: 'TRAICIÓN', perdida: 'PÉRDIDA', revelacion: 'REVELACIÓN',
    victoria: 'VICTORIA', promesa: 'PROMESA', encuentro: 'ENCUENTRO',
    vinculo: 'VÍNCULO', culpa: 'CULPA', miedo: 'MIEDO',
  };

  list.innerHTML = Object.entries(byChapter).map(([chap, entries]) => {
    const entriesHTML = entries.map(e => {
      if (e._type === 'anchor') {
        const col = emotionColor[e.emotion] || 'var(--lavender)';
        const typeLabel = anchorTypeLabel[e.anchorType] || e.anchorType?.toUpperCase() || 'MOMENTO';
        return `
          <div style="margin:8px 0;padding:8px 10px;border-left:3px solid ${col};background:rgba(255,255,255,0.03);border-radius:0 4px 4px 0;position:relative">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
              <span style="font-family:'JetBrains Mono',monospace;font-size:0.5rem;color:${col};letter-spacing:0.08em">◈ ${typeLabel}</span>
              ${e.npc ? `<span style="font-size:0.5rem;color:var(--text3)">— ${e.npc}</span>` : ''}
              <span style="font-size:0.48rem;color:var(--text3);margin-left:auto">T${e.turn}</span>
            </div>
            <div style="font-family:'Lora',serif;font-size:0.72rem;color:var(--text1);font-style:italic;line-height:1.5">"${e.text}"</div>
            <div style="font-size:0.48rem;color:${col};margin-top:3px;opacity:0.7">${e.emotion}</div>
          </div>`;
      }
      if (e._type === 'consequence') {
        const col = e.flagValue === 'light' ? 'var(--mana)' : e.flagValue === 'dark' ? 'var(--crimson)' : 'var(--gold)';
        return `
          <div style="margin:8px 0;padding:7px 10px;border:1px solid ${col};border-radius:4px;background:rgba(255,255,255,0.02)">
            <div style="font-family:'JetBrains Mono',monospace;font-size:0.5rem;color:${col};margin-bottom:3px">↳ CONSECUENCIA — T${e.turn}</div>
            <div style="font-size:0.68rem;color:var(--text2)">${e.text}</div>
          </div>`;
      }
      // Normal journal entry
      return `
        <div class="journal-entry" style="margin:6px 0">
          <div class="journal-text" style="font-size:0.72rem">${e.text}</div>
          <div class="journal-time" style="font-size:0.5rem;color:var(--text3);margin-top:3px">${e.scene ? e.scene + ' · ' : ''}T${e.turn}</div>
        </div>`;
    }).join('');

    return `
      <div style="margin-bottom:18px">
        <div class="journal-chapter" style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
          <div style="flex:1;height:1px;background:linear-gradient(90deg,transparent,var(--lavender)40)"></div>
          <span style="font-size:0.62rem;color:var(--lavender);letter-spacing:0.06em;white-space:nowrap">${chap}</span>
          <div style="flex:1;height:1px;background:linear-gradient(90deg,var(--lavender)40,transparent)"></div>
        </div>
        ${entriesHTML}
      </div>`;
  }).join('');
}

// Filter journal by type
let _journalFilter = 'all';
function filterJournal(type) {
  _journalFilter = type;
  // Update button styles
  ['all','anchor','consequence','journal'].forEach(t => {
    const btn = document.getElementById('jf-' + t);
    if (!btn) return;
    if (t === type) {
      btn.style.background = 'var(--lavender)';
      btn.style.color = '#000';
      btn.style.border = 'none';
    } else {
      btn.style.background = 'var(--bg3)';
      btn.style.color = 'var(--text2)';
      btn.style.border = '1px solid var(--border1)';
    }
  });
  renderJournalFull();
}

// ─────────────────────────────────────
// WORLD MAP SYSTEM — DINÁMICO POR HISTORIA
// ─────────────────────────────────────

// Zonas genéricas de fallback para historias sin mapa definido

// Zonas Re:Zero — mantenidas para compatibilidad

// Retorna las zonas activas según la historia cargada
// Alias para compatibilidad — usa zonas dinámicas
// Retorna las zonas válidas como string para el system prompt
// Retorna zona de inicio de la historia activa
// Muestra detalles de una zona en el overlay del mapa
// ─────────────────────────────────────
// TIME & WEATHER SYSTEM
// ─────────────────────────────────────

function advanceTime() {
  const idx = TIME_CYCLE.indexOf(G.timeOfDay);
  const oldTimeOfDay = G.timeOfDay;
  G.timeOfDay = TIME_CYCLE[(idx + 1) % TIME_CYCLE.length];

  // Si pasamos de noche a amanecer, es un nuevo día
  if (oldTimeOfDay === 'noche') {
    G.time.day = (G.time.day || 1) + 1;
    G.time.totalHours = (G.time.totalHours || 0) + 6;
    // Eventos mundiales y cambios de facciones
    advanceWorld(0.25);
  }

  // Random weather change
  if (Math.random() < 0.3) {
    const weathers = ['despejado','despejado','lluvia','tormenta','niebla','nieve'];
    G.weather = weathers[Math.floor(Math.random() * weathers.length)];
  }
  updateTimeWeatherUI();
  // Actualizar música ambiental con nueva hora/clima (salvo en combate)
  if (!G.inCombat) {
    Music.updateAmbientMusic(G.currentZone, G.timeOfDay, G.weather);
  }
}

function updateTimeWeatherUI() {
  document.getElementById('time-icon').textContent = TIME_ICONS[G.timeOfDay] || '☀️';
  document.getElementById('time-label').textContent = TIME_LABELS[G.timeOfDay] || G.timeOfDay;
  document.getElementById('weather-icon').textContent = WEATHER_ICONS[G.weather] || '☀️';
  document.getElementById('weather-label').textContent = WEATHER_LABELS[G.weather] || G.weather;
}

// ─────────────────────────────────────
// EFFECTS (notifications/flash imported from ui/notifications.js)
// ─────────────────────────────────────
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}
document.addEventListener('fullscreenchange', () => {
  const btn = document.getElementById('btn-fullscreen');
  if (btn) btn.textContent = document.fullscreenElement ? '✕⛶' : '⛶';
  if (btn) btn.title = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
});

/* ── TRANSFORMACIONES EN TIEMPO REAL ─────────────────────── */
let _transformCdTimer = null;

function startTransformCooldown() {
  // Bloquea todos los botones de transformación por TRANSFORM_CD ms
  if (_transformCdTimer) clearTimeout(_transformCdTimer);
  document.querySelectorAll('.btn-transform').forEach(btn => {
    btn.classList.add('transform-cd-locked');
    // Barra de cooldown: crece y luego se vacía
    btn.style.setProperty('--transform-cd-dur', (TRANSFORM_CD / 1000) + 's');
    btn.classList.add('transform-cd');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        btn.classList.remove('transform-cd');
        btn.classList.add('transform-cd-shrink');
      });
    });
  });
  _transformCdTimer = setTimeout(() => {
    document.querySelectorAll('.btn-transform').forEach(btn => {
      btn.classList.remove('transform-cd-locked', 'transform-cd', 'transform-cd-shrink');
    });
  }, TRANSFORM_CD);
}

// Wrapper que añade efectos en tiempo real a la activación existente
function activateTransformRealtime(id) {
  const btn = document.querySelector(`.btn-transform[data-transform-id="${id}"]`);
  if (btn && btn.classList.contains('transform-cd-locked')) {
    logCombat('⏳ Transformación en recarga...', 'log-info');
    return;
  }
  const t = G.transformations.find(x => x.id === id);
  if (!t) return;
  const color = getTransformColor(t);
  activateTransform(id);        // lógica original (stats, log, etc.)
  flashTransform(color);
  showTransformName(t.icon, t.name, color.replace('rgba', 'rgb').replace(/,[\d.]+\)/, ')'));
  spawnDamageNumber(`${t.icon} ${t.name}`, 'crit');
  if (G.inCombat) startTransformCooldown();
}

function deactivateTransformRealtime() {
  const t = G.transformations.find(x => x.id === G.activeTransform);
  if (!t) return;
  const btn = document.querySelector(`.btn-transform[data-transform-id="${t.id}"]`);
  if (btn && btn.classList.contains('transform-cd-locked')) {
    logCombat('⏳ Transformación en recarga...', 'log-info');
    return;
  }
  deactivateCurrentTransform(true);
  flashTransform('rgba(100,100,130,0.18)');
  spawnDamageNumber('💨 Desactivada', 'miss');
  if (G.inCombat) startTransformCooldown();
}

// Tecla T — cicla transformaciones durante combate
function handleTransformKey() {
  if (!G.inCombat || !G.combatStarted) return;
  if (G.transformations.length === 0) return;
  const locked = document.querySelector('.btn-transform.transform-cd-locked');
  if (locked) { logCombat('⏳ Transformación en recarga...', 'log-info'); return; }

  if (G.activeTransform) {
    // Si ya hay una activa, desactivar
    deactivateTransformRealtime();
  } else {
    // Activar la primera disponible
    activateTransformRealtime(G.transformations[0].id);
  }
}
/* ─────────────────────────────────────────────────────────── */

// Número flotante de daño/curación/miss sobre el panel de combate
// Shake del combat-panel al recibir daño
// Flash en el avatar del enemigo (cuando le pegamos)
// Animación de stun en el avatar del enemigo
// ─────────────────────────────────────
// FREE MODE (DESCANSO EN VALDRIS)
// ─────────────────────────────────────
function checkFreeMode() {
  // Trigger free mode every N turns (but not on turn 0 and not during combat)
  if (G.turn > 0 && G.turn % G.freeModeTurnInterval === 0 && !G.inCombat && !G.inFreeMode) {
    setTimeout(() => triggerFreeMode(), 1200);
    return true;
  }
  return false;
}

/**
 * Muestra u oculta tarjetas de actividad según el tipo de zona actual.
 */
function updateActivityCardsVisibility() {
  const zone = ZONES[G.currentZone] || getActiveZones()[G.currentZone];
  const type = zone?.type || 'wild';

  const contextual = {
    hunt: ['wild', 'dungeon', 'resource'],
    gather: ['wild', 'resource', 'ruins'],
    guard: ['city', 'hub'],
    talk: ['city', 'hub', 'wild'],
    trade: ['city', 'hub', 'market'],
    investigate: ['city', 'hub', 'wild', 'dungeon', 'ruins'],
    explore_ruins: ['dungeon', 'ruins'],
  };

  for (const [id, allowed] of Object.entries(contextual)) {
    const card = document.getElementById(`act-${id}`);
    if (!card) continue;
    const check = canDoActivity(id, G.currentZone);
    card.style.display = (allowed.includes(type) && check.ok) ? '' : 'none';
  }
}

function triggerFreeMode() {
  if (G.inCombat || G.inFreeMode || G.isLoading) return;
  G.inFreeMode = true;
  G.freeModeActionsLeft = G.freeModeActionsMax;
  G.freeModeUsed = {};

  // Reset activity cards
  document.querySelectorAll('.activity-card').forEach(c => c.classList.remove('used'));
  document.querySelectorAll('.activity-result').forEach(r => r.textContent = '');
  document.getElementById('free-mode-log').innerHTML = '';

  // Inicializar estado de actividades y mostrar tarjetas contextuales
  initActivityState();
  updateActivityCardsVisibility();

  // ── Context: zona + hora + clima ──
  const zone = ZONES[G.currentZone] || getActiveZones()[G.currentZone];
  const zoneName = zone?.name || 'Valdris';
  const timeLbl  = TIME_LABELS[G.timeOfDay] || 'Día';
  const weatherLbl = WEATHER_LABELS[G.weather] || '';
  const weatherIc  = WEATHER_ICONS[G.weather] || '';

  // Update header info
  document.getElementById('fm-zone').textContent    = `📍 ${zoneName}`;
  document.getElementById('fm-time').textContent    = `${TIME_ICONS[G.timeOfDay] || '☀️'} ${timeLbl}`;
  document.getElementById('fm-weather').textContent = `${weatherIc} ${weatherLbl}`;

  // Update HP/MP bars
  document.getElementById('fm-hp-bar').style.width = `${(G.hp/G.maxHp)*100}%`;
  document.getElementById('fm-hp-val').textContent = `${G.hp}/${G.maxHp}`;
  document.getElementById('fm-mp-bar').style.width = `${(G.mp/G.maxMp)*100}%`;
  document.getElementById('fm-mp-val').textContent = `${G.mp}/${G.maxMp}`;

  // ── Título y subtítulo por zona ──
  const zoneTitles = {
    altar_invocacion: ['✦ El Altar te llama', 'Sientes el poder del nexo pulsando a tu alrededor...'],
    bosque_ceniza:    ['🌲 Claro en el Bosque', 'La ceniza cae suave mientras descansas entre los árboles...'],
    pueblo_velo:      ['🏠 Pueblo del Velo', 'El bullicio del pueblo ofrece un momento de paz...'],
    ruinas_antiguas:  ['🏛 Entre las Ruinas', 'El silencio de piedras milenarias te envuelve...'],
    pantano_silente:  ['🌿 Orilla del Pantano', 'Una calma extraña cubre las aguas oscuras...'],
    torre_eco:        ['🗼 La Torre en Silencio', 'Los ecos de la torre traen paz momentánea...'],
    minas_profundas:  ['⛏ Descanso en las Minas', 'La oscuridad de las minas aguarda pacientemente...'],
    templo_olvidado:  ['⛩ Santuario Sagrado', 'Una paz divina emana de las piedras del templo...'],
    valle_muertos:    ['💀 Calma entre los Muertos', 'Un silencio sobrenatural pesa sobre el valle...'],
    cumbre_tormenta:  ['⛰ Alto en la Cumbre', 'El viento frío trae una claridad inesperada...'],
    forja_dragon:     ['🔥 El Calor de la Forja', 'El rugido del fuego ofrece un extraño consuelo...'],
    trono_umbral:     ['⚔ Ante el Umbral', 'Te preparas para el enfrentamiento final...'],
  };
  const [title, subtitle] = zoneTitles[G.currentZone] || ['⛺ Descanso en Valdris', 'Un momento de calma antes de que la oscuridad regrese...'];
  document.getElementById('free-mode-title').textContent   = title;
  document.getElementById('free-mode-subtitle').textContent = subtitle;

  // ── Actividad especial por zona ──
  const zoneActivities = {
    pueblo_velo:     { icon:'🍺', name:'Taberna',       desc:'Escucha rumores y socializa',       id:'tavern'   },
    bosque_ceniza:   { icon:'🌿', name:'Herboristería',  desc:'Recoge plantas medicinales',         id:'herbs'    },
    pantano_silente: { icon:'🐸', name:'Pesca Oscura',   desc:'Pesca criaturas del pantano',        id:'fish'     },
    minas_profundas: { icon:'💎', name:'Minería',        desc:'Extrae minerales valiosos',           id:'mine'     },
    templo_olvidado: { icon:'🙏', name:'Orar',           desc:'Recibe la bendición del templo',     id:'pray'     },
    ruinas_antiguas: { icon:'📜', name:'Investigar',     desc:'Descifra inscripciones antiguas',    id:'research' },
    torre_eco:       { icon:'🔭', name:'Observar',       desc:'Vigila el horizonte desde la torre', id:'watch'    },
    forja_dragon:    { icon:'🔥', name:'Forja Élfica',   desc:'Mejora equipo con fuego de dragón',  id:'elforge'  },
    cumbre_tormenta: { icon:'⚡', name:'Absorber Tormenta','desc':'Canaliza el poder del rayo',    id:'storm'    },
    valle_muertos:   { icon:'💀', name:'Necromancia',    desc:'Aprende de los espíritus errantes',  id:'necro'    },
    altar_invocacion:{ icon:'✨', name:'Canalizar',      desc:'Absorbe energía del altar',          id:'channel'  },
    trono_umbral:    { icon:'🗡️', name:'Preparar Batalla','desc':'Afila tus armas para el final',  id:'prep'     },
  };
  const zoneAct = zoneActivities[G.currentZone] || { icon:'🍺', name:'Taberna', desc:'Escucha rumores del mundo', id:'tavern' };
  document.getElementById('zone-special-icon').textContent = zoneAct.icon;
  document.getElementById('zone-special-name').textContent = zoneAct.name;
  document.getElementById('zone-special-desc').textContent = zoneAct.desc;
  // Guardar el id de la actividad especial actual
  document.getElementById('act-zone_special').dataset.zoneActId = zoneAct.id;

  // ── Mostrar aliados si hay ──
  const allies = getActiveAllies();
  const allyCard = document.getElementById('act-bond_ally');
  const partyDiv = document.getElementById('free-mode-party');
  if (allies.length > 0) {
    allyCard.style.display = '';
    partyDiv.style.display = 'flex';
    document.getElementById('fm-party-chips').innerHTML =
      allies.map(a => `<span class="fm-ally-chip">${a.avatar || '👤'} ${a.name}</span>`).join('');
  } else {
    allyCard.style.display = 'none';
    partyDiv.style.display = 'none';
  }

  // Acciones disponibles (base 3, +1 si hay aliados, +1 en zona de descanso)
  let actMax = 3;
  if (allies.length > 0) actMax++;
  if (['pueblo_velo','templo_olvidado'].includes(G.currentZone)) actMax++;

  // Mostrar acción exclusiva de clase
  const clsActionCard = document.getElementById('act-class_action');
  const cls = CLASSES[G.playerClass];
  if (clsActionCard && cls?.freeModeAction) {
    clsActionCard.style.display = '';
    document.getElementById('class-action-icon').textContent = cls.freeModeAction.icon;
    document.getElementById('class-action-name').textContent = cls.freeModeAction.name;
    document.getElementById('class-action-desc').textContent = cls.freeModeAction.desc;
    actMax++; // acción extra por clase
  }

  // Mostrar tarjeta de Aldric solo en historia mas_rapido
  const aldricCard = document.getElementById('act-aldric_news');
  if (aldricCard) {
    if (G.storyId === 'mas_rapido') {
      aldricCard.style.display = '';
      actMax++; // acción extra por narrativa paralela
      // Actualizar barra de favor del mundo en ambos paneles
      const favor = G.aldricProgress.worldFavor;
      const favorBar = document.getElementById('aldric-favor-bar');
      const favorVal = document.getElementById('aldric-favor-val');
      const favorBarFm = document.getElementById('aldric-favor-bar-fm');
      const favorValFm = document.getElementById('aldric-favor-val-fm');
      if (favorBar)   favorBar.style.width = `${favor}%`;
      if (favorVal)   favorVal.textContent = favor;
      if (favorBarFm) favorBarFm.style.width = `${favor}%`;
      if (favorValFm) favorValFm.textContent = favor;
    } else {
      aldricCard.style.display = 'none';
    }
  }

  G.freeModeActionsMax = actMax;
  G.freeModeActionsLeft = actMax;

  updateFreeActionsDisplay();
  document.getElementById('free-mode-overlay').classList.add('active');
  Music.updateAmbientMusic(G.currentZone, G.timeOfDay, G.weather);

  addSystem(`⛺ ${title} — Tienes ${actMax} acciones para prepararte.`);

  // Inyectar hints de teclado [1][2]... en las cards visibles
  setTimeout(() => {
    const cards = [...document.querySelectorAll('.activity-card')]
      .filter(c => c.style.display !== 'none');
    cards.forEach((card, i) => {
      if (i > 8) return;
      // Quitar hint previo si existe
      card.querySelector('.fm-key-hint')?.remove();
      const hint = document.createElement('span');
      hint.className = 'fm-key-hint';
      hint.textContent = `[${i + 1}]`;
      card.appendChild(hint);
    });
  }, 50);
}

function updateFreeActionsDisplay() {
  document.getElementById('free-actions-left').textContent =
    `Acciones restantes: ${G.freeModeActionsLeft}`;
}

function logFreeMode(text) {
  const log = document.getElementById('free-mode-log');
  const line = document.createElement('div');
  line.textContent = text;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
  log.style.display = 'block';
}

/**
 * Aplica el resultado devuelto por ActivitiesController.
 * @param {object} result
 * @returns {{text:string}}
 */
function handleActivityResult(result) {
  switch (result.type) {
    case 'combat': {
      logFreeMode(`⚔️ ${result.message}`);
      endFreeMode();
      startCombat(result.enemyData);
      return { text: '¡Combate!' };
    }
    case 'items': {
      const names = result.items.map(i => `${i.icon || '📦'} ${i.name}${i.qty > 1 ? ' ×' + i.qty : ''}`).join(', ');
      logFreeMode(`🎒 ${result.message}`);
      Music.sfx('item');
      // Reportar progreso de misiones de recolección
      for (const item of result.items) {
        reportGather(item.id, item.qty || 1);
      }
      return { text: names };
    }
    case 'gold': {
      logFreeMode(`💰 ${result.message}`);
      Music.sfx('item');
      return { text: `+${result.amount} oro` };
    }
    case 'stats': {
      const labels = { str: 'Fuerza', mag: 'Magia', agi: 'Agilidad', vit: 'Vitalidad' };
      const entries = Object.entries(result.stats).map(([k, v]) => `${labels[k] || k} +${v}`).join(', ');
      logFreeMode(`⚔️ ${result.message}`);
      Music.sfx('levelup'); flash('gold');
      return { text: entries };
    }
    case 'clue': {
      logFreeMode(`🔍 ${result.message}`);
      return { text: 'Pista encontrada' };
    }
    case 'rumor': {
      logFreeMode(`🗣️ ${result.message}`);
      return { text: 'Rumor escuchado' };
    }
    case 'affinity': {
      // Aplicar a un NPC aleatorio de la zona si existe
      const zoneNpcs = (G.npcs || []).filter(n => n.location === G.currentZone || !n.location);
      if (zoneNpcs.length > 0) {
        const npc = zoneNpcs[Math.floor(Math.random() * zoneNpcs.length)];
        npc.affinity = Math.min(100, (npc.affinity || 0) + result.amount);
        logFreeMode(`🗣️ ${result.message} (${npc.name} +${result.amount})`);
      } else {
        logFreeMode(`🗣️ ${result.message}`);
      }
      return { text: `Afinidad +${result.amount}` };
    }
    case 'quest_hint': {
      logFreeMode(`📜 ${result.message}`);
      return { text: 'Pista de misión' };
    }
    case 'trade': {
      logFreeMode(`⚖️ ${result.message}`);
      return { text: `${Math.round(result.priceMultiplier * 100)}% precios` };
    }
    case 'damage': {
      logFreeMode(`💔 ${result.message}`);
      return { text: `-${result.amount} HP` };
    }
    case 'meditate': {
      logFreeMode(`🧘 ${result.message}`);
      Music.sfx('magic');
      return { text: `+${result.xp} XP, MP máx +${result.maxMp}` };
    }
    case 'reputation': {
      logFreeMode(`🛡️ ${result.message}`);
      return { text: `+${result.amount} oro, rep +${result.reputation}` };
    }
    case 'nothing':
    default: {
      logFreeMode(result.message || 'La actividad no produjo resultados.');
      return { text: 'Sin novedad' };
    }
  }
}

function updateFMBars() {
  document.getElementById('fm-hp-bar').style.width = `${(G.hp / G.maxHp) * 100}%`;
  document.getElementById('fm-hp-val').textContent = `${G.hp}/${G.maxHp}`;
  document.getElementById('fm-mp-bar').style.width = `${(G.mp / G.maxMp) * 100}%`;
  document.getElementById('fm-mp-val').textContent = `${G.mp}/${G.maxMp}`;
}

function doActivity(type) {
  // For zone_special, redirect to the actual zone activity id
  if (type === 'zone_special') {
    const zoneActId = document.getElementById('act-zone_special')?.dataset.zoneActId || 'tavern';
    type = zoneActId;
    // But keep the card id as 'zone_special' for used tracking
    _doActivityCore('zone_special', type);
    return;
  }
  _doActivityCore(type, type);
}

function _doActivityCore(cardId, actType) {
  if (G.freeModeActionsLeft <= 0) return;
  const card = document.getElementById('act-' + cardId);
  if (!card || card.classList.contains('used')) return;

  G.freeModeActionsLeft--;
  card.classList.add('used');
  G.freeModeUsed[actType] = true;
  updateFreeActionsDisplay();

  const resultEl = document.getElementById('result-' + cardId);
  let resultText = '';

  // ── Actividades con sistema real en ActivitiesController ──
  const delegatedActivities = new Set([
    'train', 'meditate', 'hunt', 'gather', 'explore_ruins',
    'guard', 'talk', 'trade', 'investigate'
  ]);
  if (delegatedActivities.has(actType)) {
    const result = doActivitySystem(actType, G.currentZone);
    if (result.type === 'error') {
      resultText = result.reason || 'No disponible';
      logFreeMode(`⚠ ${resultText}`);
      card.classList.remove('used');
      G.freeModeActionsLeft++;
      updateFreeActionsDisplay();
    } else {
      const handled = handleActivityResult(result);
      resultText = handled.text;
    }

    if (resultEl) resultEl.textContent = resultText;
    updateFMBars();
    updateUI();
    if (G.freeModeActionsLeft <= 0) {
      document.getElementById('free-actions-left').textContent = '¡Sin acciones! Continúa la historia';
      document.getElementById('free-actions-left').style.color = 'var(--gold)';
    }
    return;
  }

  switch(actType) {
    case 'rest': {
      const restBonus = getRestBonus();
      const hpHeal = Math.floor(G.maxHp * (0.4 + Math.random() * 0.3 + restBonus));
      const mpHeal = Math.floor(G.maxMp * (0.3 + Math.random() * 0.3 + restBonus * 0.8));
      G.hp = Math.min(G.maxHp, G.hp + hpHeal);
      G.mp = Math.min(G.maxMp, G.mp + mpHeal);
      // Clear negative status effects on rest
      const clearable = ['Envenenado','Maldito','Quemado'];
      const cleared = G.statusEffects.filter(s => clearable.includes(s));
      G.statusEffects = G.statusEffects.filter(s => !clearable.includes(s));
      resultText = `+${hpHeal} HP, +${mpHeal} MP`;
      if (cleared.length) resultText += ` ✓ ${cleared.join(', ')} curado`;
      const bonusText = restBonus > 0 ? ` (bonus hogar +${Math.round(restBonus * 100)}%)` : '';
      logFreeMode(`🏕️ Descanso${bonusText}: recuperaste ${hpHeal} HP y ${mpHeal} MP${cleared.length ? '. Estados curados: '+cleared.join(', ') : ''}`);
      Music.sfx('heal');
      // Update FM bars
      document.getElementById('fm-hp-bar').style.width = `${(G.hp/G.maxHp)*100}%`;
      document.getElementById('fm-hp-val').textContent = `${G.hp}/${G.maxHp}`;
      document.getElementById('fm-mp-bar').style.width = `${(G.mp/G.maxMp)*100}%`;
      document.getElementById('fm-mp-val').textContent = `${G.mp}/${G.maxMp}`;
      break;
    }
    case 'explore': {
      const chance = Math.random();
      if (chance < 0.30) {
        const goldFound = roll(15, 50) + G.level * 6;
        G.gold += goldFound;
        resultText = `+${goldFound} oro`;
        logFreeMode(`🗺️ Exploración: encontraste ${goldFound} monedas de oro`);
        Music.sfx('item');
      } else if (chance < 0.62) {
        if (Math.random() < 0.55) {
          const consumables = [
            {id:'pocion_hp_'+Date.now(), name:'Poción de Vida', icon:'🧪', effect:'heal', value:40, qty:1},
            {id:'pocion_mp_'+Date.now(), name:'Poción de Maná', icon:'💙', effect:'mp', value:30, qty:1},
            {id:'bomba_'+Date.now(), name:'Bomba Explosiva', icon:'💣', effect:'bomb', value:35, qty:1},
            {id:'antidoto_'+Date.now(), name:'Antídoto', icon:'🌿', effect:'antidote', value:0, qty:1},
          ];
          const found = consumables[Math.floor(Math.random() * consumables.length)];
          addConsumable(found);
          resultText = `${found.icon} ${found.name}`;
          logFreeMode(`🗺️ Exploración: encontraste ${found.icon} ${found.name}`);
          Music.sfx('item');
        } else {
          const items = [
            {icon:'📜', name:'Pergamino antiguo'},{icon:'💎', name:'Gema resonante'},
            {icon:'🗡️', name:'Daga oxidada'},{icon:'🛡️', name:'Amuleto roto'},
            {icon:'🍖', name:'Raciones de viaje'},{icon:'🔑', name:'Llave misteriosa'},
          ];
          const found = items[Math.floor(Math.random() * items.length)];
          G.inventory.push(found);
          resultText = `${found.icon} ${found.name}`;
          logFreeMode(`🗺️ Exploración: encontraste ${found.icon} ${found.name}`);
          Music.sfx('item'); flash('gold');
        }
      } else {
        const xpFound = roll(20, 45) + G.level * 4;
        gainXP(xpFound);
        resultText = `+${xpFound} XP`;
        logFreeMode(`🗺️ Exploración: descubriste ruinas secretas (+${xpFound} XP)`);
      }
      break;
    }
    case 'forge': {
      // Abre el panel de forja en lugar de ejecutar una acción directa.
      // La acción se consume al craftear, no al abrir.
      card.classList.remove('used');
      G.freeModeActionsLeft++;
      updateFreeActionsDisplay();
      openForgeOverlay();
      return;
    }
    case 'tavern': {
      const rumors = [
        'Un mercader habla de un dragón dormido bajo las montañas del este...',
        'Dicen que un portal se abrió cerca del Bosque de Ceniza esta noche...',
        'Los guardias susurran sobre sombras que caminan cuando la luna se oculta...',
        'Una sacerdotisa busca a alguien para una misión urgente en el templo...',
        'Se dice que una antigua forja élfica fue encontrada al norte de las ruinas...',
        'Un viajero dice que los muertos no descansan en el Valle Silente últimamente...',
        'Un bardo canta sobre una espada sellada en cristal negro bajo el altar...',
        'Los lugareños temen que algo se mueve bajo las calles del pueblo...',
        'Alguien vio luces extrañas en la Cumbre de la Tormenta esta madrugada...',
        'Un noble ofrece recompensa por información sobre el Trono del Umbral...',
      ];
      const rumor = rumors[Math.floor(Math.random() * rumors.length)];
      const hpSmall = roll(8, 20);
      G.hp = Math.min(G.maxHp, G.hp + hpSmall);
      resultText = `+${hpSmall} HP · rumor`;
      logFreeMode(`🍺 Taberna: "${rumor}" (+${hpSmall} HP del buen ánimo)`);
      G.history.push({role:'user', content:`[Rumor escuchado en la taberna: "${rumor}"]`});
      G.history.push({role:'assistant', content:`{"narration":"El rumor queda grabado en tu memoria.","scene":"${G.scene}","type":"story","hpChange":0,"mpChange":0,"xpGain":0,"quickActions":[]}`});
      Music.sfx('item');
      break;
    }
    case 'herbs': {
      const qty = roll(1, 3);
      const items = [
        {id:'hierba_'+Date.now(), name:'Hierba Curativa', icon:'🌿', effect:'heal', value:25, qty},
        {id:'raiz_'+Date.now(), name:'Raíz de Maná', icon:'🌱', effect:'mp', value:20, qty},
      ];
      const found = items[Math.floor(Math.random() * items.length)];
      found.qty = qty;
      addConsumable(found);
      resultText = `${found.icon} ${found.name} x${qty}`;
      logFreeMode(`🌿 Herboristería: recogiste ${found.icon} ${found.name} ×${qty}`);
      Music.sfx('heal');
      break;
    }
    case 'pray': {
      const blessing = Math.random();
      if (blessing < 0.4) {
        const hpGain = Math.floor(G.maxHp * 0.25);
        G.hp = Math.min(G.maxHp, G.hp + hpGain);
        G.statusEffects = G.statusEffects.filter(s => s !== 'Maldito');
        resultText = `✨ Bendición +${hpGain} HP`;
        logFreeMode(`🙏 Oración: recibiste la bendición divina (+${hpGain} HP, Maldición eliminada si había)`);
      } else if (blessing < 0.75) {
        const magGain = roll(1, 3);
        G.mag += magGain;
        resultText = `✨ Magia +${magGain}`;
        logFreeMode(`🙏 Oración: el templo amplifica tu poder mágico (+${magGain} MAG)`);
      } else {
        const xp = roll(30, 60);
        gainXP(xp);
        resultText = `✨ Iluminación +${xp} XP`;
        logFreeMode(`🙏 Oración: una visión divina te ilumina (+${xp} XP)`);
      }
      Music.sfx('magic'); flash('gold');
      break;
    }
    case 'research': {
      const xpGain = roll(35, 60) + G.level * 5;
      const magGain = Math.random() < 0.4 ? 1 : 0;
      gainXP(xpGain);
      if (magGain) G.mag += magGain;
      resultText = `+${xpGain} XP${magGain ? ', +1 Magia' : ''}`;
      logFreeMode(`📜 Investigación: descifras inscripciones antiguas (+${xpGain} XP${magGain ? ', +1 MAG' : ''})`);
      G.history.push({role:'user', content:'[Investigaste las ruinas y encontraste conocimiento arcano antiguo]'});
      G.history.push({role:'assistant', content:`{"narration":"El conocimiento de los antiguos queda grabado en ti.","scene":"${G.scene}","type":"story","hpChange":0,"mpChange":0,"xpGain":0,"quickActions":[]}`});
      Music.sfx('magic');
      break;
    }
    case 'mine': {
      const goldFound = roll(25, 70) + G.level * 8;
      G.gold += goldFound;
      const gemChance = Math.random() < 0.25;
      if (gemChance) {
        G.inventory.push({icon:'💎', name:'Gema de Abismo'});
        resultText = `+${goldFound} oro + 💎 Gema`;
        logFreeMode(`⛏ Minería: encontraste ${goldFound} oro y una Gema de Abismo`);
      } else {
        resultText = `+${goldFound} oro`;
        logFreeMode(`⛏ Minería: extrajiste ${goldFound} monedas en minerales`);
      }
      Music.sfx('item'); flash('gold');
      break;
    }
    case 'watch': {
      const xpGain = roll(20, 40);
      gainXP(xpGain);
      const agiGain = Math.random() < 0.35 ? 1 : 0;
      if (agiGain) G.agi += agiGain;
      const found = Math.random() < 0.4;
      if (found) {
        const secret = ['Ves movimiento sospechoso al sur', 'Detectas una emboscada a tiempo', 'Encuentras un camino secreto'][Math.floor(Math.random()*3)];
        resultText = `+${xpGain} XP · ${secret}`;
        logFreeMode(`🔭 Vigía: ${secret} (+${xpGain} XP${agiGain ? ', +1 AGI' : ''})`);
        G.history.push({role:'user', content:`[Desde la Torre del Eco observaste: "${secret}"]`});
        G.history.push({role:'assistant', content:`{"narration":"La información queda grabada en tu memoria táctica.","scene":"${G.scene}","type":"story","hpChange":0,"mpChange":0,"xpGain":0,"quickActions":[]}`});
      } else {
        resultText = `+${xpGain} XP${agiGain ? ', +1 Agi' : ''}`;
        logFreeMode(`🔭 Vigía: patrullas tranquilas desde las alturas (+${xpGain} XP)`);
      }
      Music.sfx('item');
      break;
    }
    case 'elforge': {
      const cost = 30 + G.level * 12;
      if (G.gold < cost) {
        card.classList.remove('used'); G.freeModeActionsLeft++; updateFreeActionsDisplay();
        resultText = `Necesitas ${cost} oro`;
        logFreeMode(`🔥 Forja Élfica: no tienes suficiente oro (necesitas ${cost})`);
        return;
      }
      G.gold -= cost;
      const boost = roll(2, 4);
      const stat = ['str','mag','vit'][Math.floor(Math.random()*3)];
      G[stat] += boost;
      resultText = `-${cost} oro, +${boost} ${stat.toUpperCase()}`;
      logFreeMode(`🔥 Forja Élfica con fuego dracónico: +${boost} ${stat.toUpperCase()}`);
      Music.sfx('crit'); flash('gold');
      break;
    }
    case 'storm': {
      const mpBoost = roll(10, 20);
      const magBoost = roll(1, 3);
      G.maxMp += mpBoost;
      G.mp = Math.min(G.maxMp, G.mp + mpBoost);
      G.mag += magBoost;
      resultText = `MP máx +${mpBoost}, Magia +${magBoost}`;
      logFreeMode(`⚡ Tormenta absorbida: MP máximo +${mpBoost}, Magia +${magBoost}`);
      Music.sfx('magic'); flash('gold');
      break;
    }
    case 'necro': {
      const xpGain = roll(40, 80) + G.level * 6;
      gainXP(xpGain);
      const vitBoost = Math.random() < 0.4 ? 1 : 0;
      if (vitBoost) G.vit++;
      resultText = `+${xpGain} XP${vitBoost ? ', +1 Vit' : ''} (oscuro)`;
      logFreeMode(`💀 Necromancia: los espíritus comparten su conocimiento (+${xpGain} XP)`);
      if (!G.statusEffects.includes('Marca de la Muerte'))
        G.statusEffects.push('Marca de la Muerte');
      Music.sfx('magic');
      break;
    }
    case 'channel': {
      const mpFull = G.maxMp - G.mp;
      G.mp = G.maxMp;
      const xp = roll(20, 40);
      gainXP(xp);
      resultText = `MP completo, +${xp} XP`;
      logFreeMode(`✨ Canalización: el altar restaura todo tu Maná (+${xp} XP)`);
      Music.sfx('magic'); flash('gold');
      break;
    }
    case 'prep': {
      const hpBoost = Math.floor(G.maxHp * 0.20);
      const strBoost = roll(1, 2);
      G.hp = Math.min(G.maxHp, G.hp + hpBoost);
      G.str += strBoost;
      G.mp = G.maxMp;
      resultText = `+${hpBoost} HP, +${strBoost} STR, MP lleno`;
      logFreeMode(`🗡️ Preparación final: +${hpBoost} HP, +${strBoost} STR, MP restaurado`);
      Music.sfx('levelup'); flash('gold');
      break;
    }
    case 'fish': {
      const qty = roll(1, 3);
      addConsumable({id:'pez_'+Date.now(), name:'Pez del Pantano', icon:'🐟', effect:'heal', value:15, qty});
      const goldChance = Math.random() < 0.30;
      if (goldChance) {
        const g = roll(10,25);
        G.gold += g;
        resultText = `🐟 ×${qty} + ${g} oro`;
        logFreeMode(`🐸 Pesca: ${qty} peces y ${g} oro de tesoro sumergido`);
      } else {
        resultText = `🐟 Pez del Pantano ×${qty}`;
        logFreeMode(`🐸 Pesca: capturaste ${qty} Peces del Pantano`);
      }
      Music.sfx('item');
      break;
    }
    case 'bond_ally': {
      const allies = getActiveAllies();
      if (!allies.length) { resultText = 'Sin aliados presentes'; break; }
      const ally = allies[Math.floor(Math.random() * allies.length)];
      const affinityGain = roll(8, 18);
      const npcIdx = G.npcs.findIndex(n => n.name === ally.name);
      if (npcIdx >= 0) G.npcs[npcIdx].affinity = Math.min(100, (G.npcs[npcIdx].affinity || 50) + affinityGain);

      const hpBonus = roll(10, 25);
      G.hp = Math.min(G.maxHp, G.hp + hpBonus);
      resultText = `+${affinityGain} afinidad con ${ally.name}, +${hpBonus} HP`;
      logFreeMode(`🤝 Alianza con ${ally.avatar || '👤'} ${ally.name}: +${affinityGain} afinidad, +${hpBonus} HP (motivación mutua)`);
      // Inject into story context
      G.history.push({role:'user', content:`[Pasé tiempo con mi aliado ${ally.name}, fortaleciendo nuestra relación]`});
      G.history.push({role:'assistant', content:`{"narration":"El vínculo entre ${ally.name} y tú se fortalece. Estará más cerca en la próxima batalla.","scene":"${G.scene}","type":"story","hpChange":0,"mpChange":0,"xpGain":0,"quickActions":[]}`});
      Music.sfx('heal'); flash('gold');
      break;
    }
    case 'aldric_news': {
      // Mostrar loading en la tarjeta y llamar a la IA de forma asíncrona
      resultText = '⏳ Buscando noticias...';
      if (resultEl) resultEl.textContent = resultText;
      fetchAldricNews(resultEl);
      break;
    }
    case 'class_action': {
      const fma = CLASSES[G.playerClass]?.freeModeAction;
      if (!fma) { resultText = 'Sin acción de clase'; break; }
      switch(fma.id) {
        case 'guerrero_train': {
          const gain1 = roll(2, 4), gain2 = roll(1, 3);
          G.str += gain1; G.vit += gain2;
          resultText = `STR +${gain1}, VIT +${gain2}`;
          logFreeMode(`⚔️ Entrenamiento Intenso (Guerrero): Fuerza +${gain1}, Vitalidad +${gain2}`);
          Music.sfx('levelup'); flash('gold');
          break;
        }
        case 'mago_meditate': {
          const xpGain2 = roll(40, 80) + G.level * 8;
          const mpBoost2 = roll(4, 8);
          G.maxMp += mpBoost2; G.mp = Math.min(G.maxMp, G.mp + mpBoost2 * 4);
          gainXP(xpGain2);
          resultText = `+${xpGain2} XP, MP máx +${mpBoost2}`;
          logFreeMode(`🧠 Meditación Arcana (Mago): +${xpGain2} XP y MP máximo +${mpBoost2}`);
          Music.sfx('magic');
          break;
        }
        case 'cazador_explore': {
          G.freeModeActionsLeft++; updateFreeActionsDisplay();
          if (Math.random() < 0.45) {
            const g2 = roll(20, 60) + G.level * 5; G.gold += g2;
            resultText = `+${g2} oro (gratis)`;
            logFreeMode(`👣 Exploración Silenciosa (Cazador): +${g2} oro sin gastar acción`);
          } else {
            const items2 = [
              {icon:'🗡️', name:'Daga Élfica',      desc:'Hoja de plata con filo eterno.'},
              {icon:'📜', name:'Mapa Secreto',      desc:'Marca un lugar que no figura en ningún atlas.'},
              {icon:'💎', name:'Gema Rara',         desc:'Brilla con luz propia en la oscuridad.'},
              {icon:'🔑', name:'Llave sin Cerradura',desc:'Abre algo que aún no has encontrado.'},
            ];
            const found2 = items2[Math.floor(Math.random() * items2.length)];
            G.inventory.push(found2);
            resultText = `${found2.icon} ${found2.name} (gratis)`;
            logFreeMode(`👣 Exploración Silenciosa (Cazador): encontraste ${found2.icon} ${found2.name}`);
            Music.sfx('item'); flash('gold');
          }
          break;
        }
        case 'sanador_rest': {
          const prevHp = G.hp, prevMp = G.mp;
          G.hp = G.maxHp; G.mp = G.maxMp;
          G.statusEffects = G.statusEffects.filter(s => !['Envenenado','Maldito','Quemado','Ralentizado'].includes(s));
          resultText = `HP y MP al máximo`;
          logFreeMode(`🌿 Descanso Sagrado (Sanador): HP +${G.maxHp-prevHp}, MP +${G.maxMp-prevMp}. Estados limpios.`);
          document.getElementById('fm-hp-bar').style.width = '100%';
          document.getElementById('fm-hp-val').textContent = `${G.hp}/${G.maxHp}`;
          document.getElementById('fm-mp-bar').style.width = '100%';
          document.getElementById('fm-mp-val').textContent = `${G.mp}/${G.maxMp}`;
          Music.sfx('heal'); flash('heal');
          break;
        }
        case 'asesino_explore': {
          if (Math.random() < 0.5) {
            const g3 = roll(30, 70) + G.level * 8; G.gold += g3;
            resultText = `+${g3} oro (infiltración)`;
            logFreeMode(`🕶️ Infiltración (Asesino): robaste ${g3} oro`);
          } else {
            const rareItems = [
              {icon:'☠️', name:'Veneno Concentrado', desc:'Mata en segundos. No dejes rastro.'},
              {icon:'🌑', name:'Cloak de Sombras',   desc:'Te hace invisible por breves instantes.'},
              {icon:'🗡️', name:'Estilete Envenenado', desc:'Pequeño. Mortal. Perfecto.'},
            ];
            const r = rareItems[Math.floor(Math.random() * rareItems.length)];
            G.inventory.push(r);
            resultText = `${r.icon} ${r.name}`;
            logFreeMode(`🕶️ Infiltración (Asesino): encontraste ${r.icon} ${r.name}`);
            Music.sfx('item'); flash('gold');
          }
          break;
        }
        case 'nigromante_meditate': {
          const xpN = roll(35, 65) + G.level * 6;
          gainXP(xpN);
          const ghostItems = [
            {icon:'👻', name:'Eco de un Guerrero Caído', desc:'Su rabia aún arde.'},
            {icon:'💀', name:'Memoria de los Muertos',   desc:'Fragmentos de vidas pasadas.'},
            {icon:'🕯️', name:'Vela del Más Allá',        desc:'Ilumina lo que otros no pueden ver.'},
          ];
          const gi = ghostItems[Math.floor(Math.random() * ghostItems.length)];
          G.inventory.push(gi);
          resultText = `+${xpN} XP, ${gi.icon} ${gi.name}`;
          logFreeMode(`🕯️ Comunión (Nigromante): +${xpN} XP y ${gi.icon} ${gi.name}`);
          Music.sfx('magic'); flash('gold');
          break;
        }
        case 'paladin_rest': {
          const neg = ['Envenenado','Maldito','Quemado','Ralentizado','Aturdido'];
          const cleared2 = G.statusEffects.filter(s => neg.includes(s));
          G.statusEffects = G.statusEffects.filter(s => !neg.includes(s));
          const hpHeal2 = Math.floor(G.maxHp * 0.35);
          const mpHeal2 = Math.floor(G.maxMp * 0.35);
          G.hp = Math.min(G.maxHp, G.hp + hpHeal2);
          G.mp = Math.min(G.maxMp, G.mp + mpHeal2);
          resultText = `+${hpHeal2} HP, +${mpHeal2} MP${cleared2.length ? ` · ${cleared2.join(', ')} curado` : ''}`;
          logFreeMode(`🙏 Vigilia Sagrada (Paladín): +${hpHeal2} HP, +${mpHeal2} MP${cleared2.length ? '. Curados: '+cleared2.join(', ') : ''}`);
          document.getElementById('fm-hp-bar').style.width = `${(G.hp/G.maxHp)*100}%`;
          document.getElementById('fm-hp-val').textContent = `${G.hp}/${G.maxHp}`;
          document.getElementById('fm-mp-bar').style.width = `${(G.mp/G.maxMp)*100}%`;
          document.getElementById('fm-mp-val').textContent = `${G.mp}/${G.maxMp}`;
          Music.sfx('heal'); flash('heal');
          break;
        }
        default: resultText = 'Acción no disponible';
      }
      break;
    }
  } // end switch

  if (resultEl) resultEl.textContent = resultText;
  // Update FM bars
  document.getElementById('fm-hp-bar').style.width = `${(G.hp/G.maxHp)*100}%`;
  document.getElementById('fm-hp-val').textContent = `${G.hp}/${G.maxHp}`;
  document.getElementById('fm-mp-bar').style.width = `${(G.mp/G.maxMp)*100}%`;
  document.getElementById('fm-mp-val').textContent = `${G.mp}/${G.maxMp}`;
  updateUI();

  if (G.freeModeActionsLeft <= 0) {
    document.getElementById('free-actions-left').textContent = '¡Sin acciones! Continúa la historia';
    document.getElementById('free-actions-left').style.color = 'var(--gold)';
  }
}

function endFreeMode() {
  G.inFreeMode = false;
  document.getElementById('free-mode-overlay').classList.remove('active');
  document.getElementById('free-actions-left').style.color = '';

  const usedList = Object.keys(G.freeModeUsed);
  if (usedList.length > 0) {
    const summaryMap = {
      train:'entrenaste', rest:'descansaste', explore:'exploraste',
      meditate:'meditaste', forge:'forjaste', tavern:'visitaste la taberna',
      herbs:'recolectaste hierbas', pray:'oraste', research:'investigaste',
      mine:'minaste', watch:'vigilaste', elforge:'usaste la Forja Élfica',
      storm:'absorbiste la tormenta', necro:'practicaste necromancia',
      channel:'canalizaste el altar', prep:'preparaste para la batalla',
      fish:'pescaste', bond_ally:'fortaleciste tus lazos',
      aldric_news:'escuchaste noticias de Aldric',
      class_action:'usaste tu habilidad de clase',
    };
    const summary = usedList.map(k => summaryMap[k] || k).join(', ');
    addSystem(`⛺ Descanso completado: ${summary}. La aventura continúa...`);
  }
  updateUI(); saveGame();
}

// ─────────────────────────────────────
// ─────────────────────────────────────
// SAVE / LOAD SYSTEM (saveLoad.js)
// ─────────────────────────────────────
function continueGame() {
  const save = loadGame();
  if (!save) return;

  // Restaurar estado migrado y validado
  setGameState(save.G);

  // Asegurar que estructuras opcionales estén inicializadas tras carga
  initHousing();
  initZoneStatus();
  initActivityState();
  initForge();
  initQuests();
  initEconomy();
  initWorldMemory();

  // Asegurar que no queden estados de sesión bloqueantes
  stopEnemyLoop();
  G.isLoading = false;
  G.inCombat = false;
  G.combatStarted = false;
  G.parryWindow = false;
  G.inFreeMode = false;
  G.enemy = null;
  G.enemyLoopTimer = null;

  // Retrocompatibilidad de campos de equipo (se mantienen hasta migración completa)
  ['weapon', 'armor', 'accessory'].forEach(slot => {
    const eq = G.equipment?.[slot];
    if (eq && !eq.quality) { eq.quality = 'common'; eq.qColor = '#aaaaaa'; eq.qLabel = 'Común'; }
    if (eq && !eq.desc) eq.desc = null;
    if (eq && !eq.effect) eq.effect = null;
  });

  // Hide intro, show game
  document.getElementById('intro-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  initMobileLayout();

  // Restore story
  document.getElementById('story-content').innerHTML = save.storyHTML;
  if (save.sceneLabel) document.getElementById('scene-label').textContent = save.sceneLabel;

  // Ensure UI is interactive
  document.getElementById('combat-panel').classList.remove('active');
  document.getElementById('free-mode-overlay').classList.remove('active');
  document.getElementById('player-input').disabled = false;
  document.getElementById('player-input').placeholder = '¿Qué haces? Escribe en primera persona...';
  document.getElementById('send-btn').disabled = false;
  document.getElementById('loading-indicator').style.display = 'none';

  Music.init();
  Music.setState('calm', true);
  updateUI();
  scrollStory();

  addSystem('↩ Partida cargada — continuando tu historia...');
  showNotif('Partida restaurada', 'item');
}

function confirmNewGame() {
  // Usar modal propio en lugar de confirm() nativo (que puede estar bloqueado en iframes)
  showNewGameModal();
}

function showNewGameModal() {
  // Eliminar modal previo si existe
  const prev = document.getElementById('ng-modal');
  if (prev) prev.remove();

  const modal = document.createElement('div');
  modal.id = 'ng-modal';
  modal.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.75);z-index:99999;
    display:flex;align-items:center;justify-content:center;
    font-family:'Crimson Text',serif;
  `;
  modal.innerHTML = `
    <div style="background:#1a1410;border:1px solid rgba(180,120,60,0.4);border-radius:8px;
                padding:28px 32px;max-width:340px;text-align:center;color:#c9b99a;">
      <div style="font-size:1.15rem;margin-bottom:8px;color:#e8d5b0;">¿Nueva partida?</div>
      <div style="font-size:0.85rem;color:#7a6a5a;margin-bottom:22px;line-height:1.5;">
        Volverás al menú principal.<br>El progreso no guardado se perderá.
      </div>
      <div style="display:flex;gap:12px;justify-content:center;">
        <button id="ng-cancel" style="padding:8px 20px;background:transparent;border:1px solid rgba(122,106,90,0.4);
               border-radius:4px;color:#7a6a5a;cursor:pointer;font-family:inherit;font-size:0.9rem;">
          Cancelar
        </button>
        <button id="ng-confirm" style="padding:8px 20px;background:rgba(192,57,43,0.2);border:1px solid rgba(192,57,43,0.5);
               border-radius:4px;color:#e07060;cursor:pointer;font-family:inherit;font-size:0.9rem;">
          Sí, volver al menú
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  document.getElementById('ng-cancel').onclick  = () => modal.remove();
  document.getElementById('ng-confirm').onclick = () => { modal.remove(); executeNewGame(); };
  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
}

function executeNewGame() {
  try {
    // Stop game music
    if (typeof Music !== 'undefined') {
      Music.setState('calm', true);
      setTimeout(() => { try { Music.startMenuMusic(); } catch(e){} }, 800);
    }

    // Reset full game state
    resetGameState({
      storyId: selectedStory || 'eco',
      storyTitle: STORIES_DATA[selectedStory]?.title || 'ECO',
      playerClass: selectedClass || 'guerrero',
    });

    // Clear story content
    const sc = document.getElementById('story-content');
    if (sc) sc.innerHTML = '';
    const qb = document.getElementById('quick-actions');
    if (qb) qb.innerHTML = '';

    // Reset UI flags
    document.getElementById('combat-panel')?.classList.remove('active');
    document.getElementById('free-mode-overlay')?.classList.remove('active');
    const inp = document.getElementById('player-input');
    if (inp) { inp.disabled = false; inp.value = ''; }
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) sendBtn.disabled = false;
    const li = document.getElementById('loading-indicator');
    if (li) li.style.display = 'none';

    // Switch screens
    document.getElementById('app').style.display = 'none';
    document.getElementById('intro-screen').style.display = 'flex';

    // Go to story selector
    goToStep('step-story');
  } catch(err) {
    console.error('Error en nueva partida:', err);
    // Forzar reload como fallback
    location.reload();
  }
}

// Check for saved game on load — per-story saves shown on story cards
window.addEventListener('DOMContentLoaded', () => {
  // Nothing needed here; story cards show save state dynamically
});

// ═══════════════════════════════════════════════════════
// MUSIC UI CONTROLS
// ═══════════════════════════════════════════════════════
function toggleMuteUI() {
  const muted = Music.toggleMute();
  const btn = document.getElementById('mute-btn');
  if (btn) {
    btn.textContent = muted ? '🔇' : '🔊';
    btn.classList.toggle('muted', muted);
  }
}
function setVolumeUI(val) {
  Music.setVolume(parseInt(val) / 100);
}

// ─────────────────────────────────────
// ALDRIC NEWS — llamada a IA
// ─────────────────────────────────────
// ─────────────────────────────────────
// SISTEMAS AUTÓNOMOS POR HISTORIA
// Se ejecutan silenciosamente después de cada turno del jugador
// ─────────────────────────────────────

async function runStoryAutonomousSystems() {
  const sid = G.storyId;

  // ── ALDRIC AUTÓNOMO (mas_rapido) ──
  if (sid === 'mas_rapido') {
    const ap = G.aldricProgress;
    const turnsSinceLast = G.turn - (ap.lastAutoTurn || 0);
    if (ap.autoUpdate && turnsSinceLast >= 4) {
      ap.lastAutoTurn = G.turn;
      // Avance silencioso — sin mostrar modal, solo inyectar en narrativa
      await autoAdvanceAldric();
    }
  }

  // ── PRECIO DEL REINO AUTÓNOMO ──
  if (sid === 'precio_reino') {
    const turnsSinceLast = G.turn - (G.parallelLastUpdate || 0);
    if (turnsSinceLast >= 3) {
      G.parallelLastUpdate = G.turn;
      autoUpdateParallelWorld();
    }
  }

  // ── ECO INTERFERENCIA PROGRAMADA ──
  if (sid === 'eco' && G.ecos.length > 0) {
    G.ecoTurnsSinceLastInterference = (G.ecoTurnsSinceLastInterference || 0) + 1;
    // Si hay un Eco programado y llegó su turno
    if (G.ecoScheduled && G.turn >= G.ecoScheduled.scheduledTurn) {
      await triggerEcoInterference(G.ecoScheduled.id);
      G.ecoScheduled = null;
      G.ecoTurnsSinceLastInterference = 0;
    } else if (!G.ecoScheduled && G.ecoTurnsSinceLastInterference >= 5) {
      // Programar próxima interferencia en 2-4 turnos
      const delay = 2 + Math.floor(Math.random() * 3);
      // Elegir Eco al azar entre los despertados, con peso hacia los conflictivos
      const candidates = G.ecos.map(e => e.id);
      // Vorn tiene doble probabilidad
      if (candidates.includes('vorn')) candidates.push('vorn');
      const nextId = candidates[Math.floor(Math.random() * candidates.length)];
      G.ecoScheduled = { id: nextId, scheduledTurn: G.turn + delay };
    }
  }
}

// ──────────────────────────────────────────
// ALDRIC AUTÓNOMO — avance silencioso
// No muestra modal, inyecta en la narrativa como evento de mundo
// ──────────────────────────────────────────
async function autoAdvanceAldric() {
  const ap = G.aldricProgress;
  const prevEvents = ap.events.slice(-3).map(e => e.summary).join(' | ') || 'ninguno';
  const zoneName = ZONES[G.currentZone]?.name || getActiveZones()[G.currentZone]?.name || G.currentZone;

  // Aldric avanza por zonas propias de la historia de aventurero.
  const aventureroZoneIds = Object.values(ZONES)
    .filter(z => z.storyId === 'aventurero')
    .map(z => z.id);
  const allZoneIds = aventureroZoneIds.length ? aventureroZoneIds : Object.keys(getActiveZones());
  const unclearedZones = allZoneIds.filter(z => !ap.zonesCleared.includes(z) && z !== G.currentZone);

  const prompt = `[ALDRIC_AUTO_ADVANCE]
Eres el narrador de "Más Rápido que el Héroe". Genera UN evento de Aldric en JSON, sin texto extra.

ESTADO:
- Turno: ${G.turn} | Capítulo: ${G.chapter}
- Favor del mundo hacia Aldric: ${ap.worldFavor}/100
- Amenaza: ${ap.threatLevel}/3
- Eventos previos: ${prevEvents}
- Zona del jugador: ${zoneName}
- Zonas que Aldric ya limpió: ${ap.zonesCleared.join(', ') || 'ninguna aún'}

Responde SOLO con JSON:
{
  "headline": "titular 8-12 palabras, qué hizo Aldric ahora mismo",
  "injectedLine": "1 oración narrativa que el jugador oye/siente como eco del mundo — algo que llega a sus oídos sin buscarlo. Máx 25 palabras. Tono: puede ser orgullo ajeno, frustración, o indiferencia del mundo.",
  "worldFavorDelta": número -10 a +12,
  "threatDelta": 0 o 1,
  "tone": "ventaja"|"neutral"|"tropiezo",
  "zoneScleared": "id_zona_que_aldric_completó_o_null"
}`;

  try {
    const raw = await sendPrompt(prompt, 300);
    const news = JSON.parse(raw.replace(/```json|```/g, '').trim());

    // Actualizar estado Aldric
    ap.worldFavor  = Math.max(0, Math.min(100, ap.worldFavor + (news.worldFavorDelta || 0)));
    ap.threatLevel = Math.max(0, Math.min(3,   ap.threatLevel + (news.threatDelta || 0)));
    ap.lastNews    = news.headline;
    ap.events.push({ turn: G.turn, summary: news.headline });
    if (ap.events.length > 12) ap.events.shift();
    if (news.zoneCleared && news.zoneCleared !== 'null') {
      ap.zonesCleared.push(news.zoneCleared);
    }

    // ── Inyectar en historia como línea de mundo ambiental ──
    if (news.injectedLine) {
      addStory(`<span style="color:var(--text3);font-style:italic;font-size:0.88em">— ${news.injectedLine}</span>`, 'whisper');
    }

    // Notificación discreta según tono
    const icons = { ventaja:'📈', tropiezo:'📉', neutral:'📊' };
    showNotif(`${icons[news.tone]||'📊'} Aldric: ${news.headline}`, 'system');

    // Actualizar barra de favor si el panel de Modo Libre está abierto
    const favorBar   = document.getElementById('aldric-favor-bar');
    const favorVal   = document.getElementById('aldric-favor-val');
    const favorBarFm = document.getElementById('aldric-favor-bar-fm');
    const favorValFm = document.getElementById('aldric-favor-val-fm');
    if (favorBar)   favorBar.style.width = `${ap.worldFavor}%`;
    if (favorVal)   favorVal.textContent = ap.worldFavor;
    if (favorBarFm) favorBarFm.style.width = `${ap.worldFavor}%`;
    if (favorValFm) favorValFm.textContent = ap.worldFavor;

    // Inyectar en historial para coherencia narrativa
    G.history.push({ role:'user',
      content:`[EVENTO MUNDIAL — Turno ${G.turn}]: ${news.headline}` });
    G.history.push({ role:'assistant',
      content:`{"narration":"${news.injectedLine || ''}","scene":"${G.scene}","type":"story","hpChange":0,"mpChange":0,"xpGain":0,"quickActions":[]}` });

    updateAldricUI();
    saveGame();
  } catch(e) {
    console.warn('autoAdvanceAldric error:', e);
  }
}

function updateAldricUI() {
  const card = document.getElementById('act-aldric_news');
  if (!card) return;
  const ap = G.aldricProgress;
  const favor = ap.worldFavor;
  const bar    = document.getElementById('aldric-favor-bar');
  const val    = document.getElementById('aldric-favor-val');
  const barFm  = document.getElementById('aldric-favor-bar-fm');
  const valFm  = document.getElementById('aldric-favor-val-fm');
  if (bar)   bar.style.width = `${favor}%`;
  if (val)   val.textContent = favor;
  if (barFm) barFm.style.width = `${favor}%`;
  if (valFm) valFm.textContent = favor;
}

// ──────────────────────────────────────────
// PRECIO DEL REINO — actualización automática del mundo paralelo
// Se ejecuta cada 3 turnos, sin llamada a API — usa lógica local
// ──────────────────────────────────────────
function autoUpdateParallelWorld() {
  // Daño base por existir: +2 por turno base, más si el jugador hizo acciones de alto impacto
  // El morality shift refleja si el jugador acepta o resiste — resistir = menos daño
  const moralityFactor = G.morality < -20 ? 0.7 : G.morality > 20 ? 1.3 : 1.0;
  const baseDmg = 2 * moralityFactor;

  G.parallelWorldDmg = Math.min(100, (G.parallelWorldDmg || 0) + baseDmg);

  // Estado del mundo paralelo según daño
  const dmg = G.parallelWorldDmg;
  const prevState = G.parallelWorldState;
  if (dmg < 20)       G.parallelWorldState = 'intacto';
  else if (dmg < 45)  G.parallelWorldState = 'deteriorando';
  else if (dmg < 72)  G.parallelWorldState = 'crisis';
  else                G.parallelWorldState = 'agonizante';

  // Nivel de revelación según capítulo
  if (G.chapter >= 5 && G.parallelRevealLevel < 3)      G.parallelRevealLevel = 3;
  else if (G.chapter >= 3 && G.parallelRevealLevel < 2) G.parallelRevealLevel = 2;
  else if (G.chapter >= 1 && G.parallelRevealLevel < 1) G.parallelRevealLevel = 1;

  // Evento de daño si cambió de estado
  if (G.parallelWorldState !== prevState) {
    const stateLines = {
      deteriorando: 'Algo lejano se debilita. Nadie en Vaelmoor lo nota todavía.',
      crisis:       'Una sensación de peso inexplicable. Como si algo en algún lugar estuviera cayendo.',
      agonizante:   'El aire sabe diferente hoy. Más limpio. Como si algo hubiera dejado de respirar.',
    };
    const line = stateLines[G.parallelWorldState];
    if (line) {
      addStory(`<span style="color:var(--text3);font-style:italic;font-size:0.88em">— ${line}</span>`, 'whisper');
      G.parallelWorldEvents.push({ turn: G.turn, state: G.parallelWorldState, line });
    }
    showNotif(`⚖️ El mundo paralelo: ${G.parallelWorldState}`, 'system');
  }

  updateParallelWorldUI();
  saveGame();
}

function updateParallelWorldUI() {
  const bar   = document.getElementById('parallel-dmg-bar');
  const val   = document.getElementById('parallel-dmg-val');
  const state = document.getElementById('parallel-state-label');
  if (!bar) return;
  const dmg = G.parallelWorldDmg || 0;
  bar.style.width = `${dmg}%`;
  // Color: verde → amarillo → naranja → rojo
  const color = dmg < 20 ? '#44ff88' : dmg < 45 ? '#ffd700' : dmg < 72 ? '#ff8844' : '#ff4444';
  bar.style.background = color;
  if (val)   val.textContent   = Math.round(dmg);
  if (state) state.textContent = G.parallelWorldState || 'intacto';
}

// ──────────────────────────────────────────
// ECO — interferencia programada con personalidades fijas
// ──────────────────────────────────────────

async function triggerEcoInterference(ecoId) {
  const eco = G.ecos.find(e => e.id === ecoId);
  const persona = ECO_PERSONALITIES[ecoId];
  if (!eco || !persona) return;

  const lastTurns = G.history.slice(-4)
    .filter(h => h.role === 'assistant')
    .map(h => { try { return JSON.parse(h.content).narration; } catch { return ''; } })
    .filter(Boolean).join(' / ');

  const prompt = `[ECO_INTERFERENCE — ${persona.name}]
Eres ${persona.name}, una conciencia atrapada dentro del séptimo invocado. Tu voz: ${persona.voice}. Tu trauma: ${eco.trauma}.
Contexto reciente de la historia: "${lastTurns || 'el jugador explora el mundo'}"

Genera UNA línea de interferencia — máx 20 palabras — que ${persona.name} dice o susurra desde dentro. 
Debe sonar como una voz interior, no como narración externa. Coherente con su personalidad y trauma.
No uses comillas. No uses "digo" ni "susurra". Solo la línea directa.`;

  try {
    const line = (await sendPrompt(prompt, 80)).trim();
    if (!line) return;

    // Mostrar como tipo flashback con color del Eco
    const styledLine = `<span style="color:${persona.color};font-style:italic">[${persona.icon} ${persona.name}: ${line}]</span>`;
    addStory(styledLine, 'whisper');

    // Guardar interferencia en G
    G.ecoInterference = { ecoName: persona.name, description: line };
    updateEcoUI();

    // Inyectar en historial
    G.history.push({ role:'user', content:`[ECO ACTIVO — ${persona.name}]: "${line}"` });
    G.history.push({ role:'assistant', content:`{"narration":"","scene":"${G.scene}","type":"story","hpChange":0,"mpChange":0,"xpGain":0,"quickActions":[]}` });

    showNotif(`${persona.icon} ${persona.name} interfiere`, 'system');
    saveGame();
  } catch(e) {
    console.warn('triggerEcoInterference error:', e);
  }
}

async function fetchAldricNews(resultEl) {
  const ap = G.aldricProgress;
  const turnsSinceLast = G.turn - ap.lastCheckedTurn;
  const prevEvents = ap.events.slice(-3).map(e => e.summary).join(' / ') || 'ninguno conocido';
  const zone = ZONES[G.currentZone]?.name || getActiveZones()[G.currentZone]?.name || G.currentZone;
  const cls  = CLASSES?.[G.playerClass]?.label || G.playerClass;

  const prompt = `[SISTEMA — NOTICIAS DE ALDRIC]
Eres el narrador de "Al mismo ritmo que el Héroe". El jugador acaba de preguntar qué ha hecho Aldric, el Héroe Oficial, mientras descansaba.

CONTEXTO ACTUAL:
- Jugador: ${G.playerName} (${cls}), Nivel ${G.level}, Capítulo ${G.chapter}
- Zona actual: ${zone}
- Turno: ${G.turn} (${turnsSinceLast} turnos desde última consulta)
- Eventos previos de Aldric conocidos: ${prevEvents}
- Favor del mundo hacia Aldric: ${ap.worldFavor}/100
- Nivel de amenaza de Aldric: ${ap.threatLevel}/3

INSTRUCCIONES:
Genera exactamente un JSON con esta estructura y nada más:
{
  "headline": "titular corto de lo que hizo Aldric (max 12 palabras)",
  "detail": "descripción narrativa de 2-3 oraciones. Menciona su avance, sus restricciones morales, la reacción del mundo. Crea tensión con el jugador.",
  "worldFavorDelta": número entre -15 y +15 (positivo = el mundo favorece más a Aldric, negativo = menos),
  "threatDelta": número entre -1 y 1 (0 si no cambia),
  "tone": "ventaja" | "neutral" | "tropiezo"
}

REGLAS:
- Si Aldric lleva ventaja en el mundo, que se note pero que también se vean sus limitaciones morales
- Si el jugador lleva más capítulos completados, Aldric puede estar atrapado en un dilema moral
- Varía el tono cada vez — no siempre victorias, también tropiezos, dilemas, costos
- No repitas el evento anterior (${prevEvents})
- Solo responde con el JSON, sin texto adicional`;

  try {
    const raw = await sendPrompt(prompt, 400);
    const clean = raw.replace(/```json|```/g, '').trim();
    const news = JSON.parse(clean);

    // Aplicar deltas al estado
    ap.worldFavor    = Math.max(0, Math.min(100, ap.worldFavor + (news.worldFavorDelta || 0)));
    ap.threatLevel   = Math.max(0, Math.min(3,   ap.threatLevel + (news.threatDelta || 0)));
    ap.lastCheckedTurn = G.turn;
    ap.lastNews      = news.detail;
    ap.events.push({ turn: G.turn, summary: news.headline });
    if (ap.events.length > 10) ap.events.shift(); // máximo 10 en historial

    // Actualizar barra de favor en la tarjeta
    const favorBar = document.getElementById('aldric-favor-bar');
    const favorVal = document.getElementById('aldric-favor-val');
    if (favorBar) favorBar.style.width = `${ap.worldFavor}%`;
    if (favorVal) favorVal.textContent = ap.worldFavor;

    // Mostrar resultado en la tarjeta
    const toneIcon = news.tone === 'ventaja' ? '📈' : news.tone === 'tropiezo' ? '📉' : '📊';
    if (resultEl) resultEl.textContent = `${toneIcon} ${news.headline}`;

    // Log en el panel de Modo Libre
    logFreeMode(`🗞️ Aldric: ${news.detail}`);

    // Inyectar en historial de la IA para que la narrativa lo recuerde
    G.history.push({
      role: 'user',
      content: `[NOTICIA SOBRE ALDRIC — Turno ${G.turn}]: ${news.headline}. ${news.detail}`
    });
    G.history.push({
      role: 'assistant',
      content: `{"narration":"La información sobre Aldric queda grabada en tu memoria.","scene":"${G.scene}","type":"story","hpChange":0,"mpChange":0,"xpGain":0,"quickActions":[]}`
    });

    // Tono de notificación según resultado
    if (news.tone === 'ventaja') {
      showNotif(`📈 Aldric avanza: ${news.headline}`, 'system');
      flash('crimson');
    } else if (news.tone === 'tropiezo') {
      showNotif(`📉 Aldric tropieza: ${news.headline}`, 'item');
      flash('gold');
    } else {
      showNotif(`🗞️ ${news.headline}`, 'system');
    }

    Music.sfx('item');
    saveGame();

  } catch(err) {
    console.error('fetchAldricNews error:', err);
    if (resultEl) resultEl.textContent = '⚠ Sin señal del mundo exterior';
    logFreeMode('🗞️ No se pudieron obtener noticias de Aldric esta vez.');
  }
}

// ─────────────────────────────────────
// ITEM MODAL
// ─────────────────────────────────────
function openItemModal(idx) {
  const item = G.inventory[idx];
  if (!item) return;
  const modal = document.getElementById('item-modal');
  document.getElementById('item-modal-icon').textContent  = item.icon || '📦';
  document.getElementById('item-modal-name').textContent  = item.name || 'Objeto';
  document.getElementById('item-modal-desc').textContent  = item.desc || '';
  const descEl = document.getElementById('item-modal-desc');
  const noDescEl = document.getElementById('item-modal-no-desc');
  if (item.desc) {
    descEl.style.display   = 'block';
    noDescEl.style.display = 'none';
    descEl.textContent     = item.desc;
  } else {
    descEl.style.display   = 'none';
    noDescEl.style.display = 'block';
  }
  // Store index for use action
  modal.dataset.itemIdx = idx;
  modal.classList.add('open');
}

function closeItemModal() {
  document.getElementById('item-modal').classList.remove('open');
}

function useItemInNarrative() {
  const modal = document.getElementById('item-modal');
  const idx   = parseInt(modal.dataset.itemIdx);
  const item  = G.inventory[idx];
  if (!item) { closeItemModal(); return; }

  closeItemModal();

  // Build narrative prompt and send to AI
  const prompt = `[ACCIÓN DEL JUGADOR] ${G.playerName} saca el objeto "${item.name}" ${item.icon || ''} y lo usa/examina. ${item.desc ? `El objeto dice: "${item.desc}"` : ''} Narra la reacción del entorno y las consecuencias de esta acción en la historia.`;

  // Use the existing sendMessage flow by injecting into the input and firing
  const input = document.getElementById('player-input');
  if (input) {
    input.value = `Uso/examino: ${item.name} ${item.icon || ''}`;
  }

  // Call sendAction with the enriched context
  if (typeof sendAction === 'function') {
    // Override next message with item context
    G._pendingItemUse = prompt;
    sendAction();
  }
}

// ─────────────────────────────────────────────────────────
// MOBILE NAVIGATION SYSTEM
// ─────────────────────────────────────────────────────────

const _isMobile = () => window.innerWidth <= 700;

function mobileNav(section, btn) {
  if (!_isMobile()) return;

  // Update active state en bottom nav
  document.querySelectorAll('.mobile-nav-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  if (btn) btn.classList.remove('has-update');

  const sidebar = document.getElementById('sidebar');
  const mainCol = document.querySelector('.main-col');

  if (section === 'story') {
    // Cerrar sidebar si está abierto
    closeMobileSidebar();
    return;
  }

  if (section === 'menu') {
    // Abrir todo el sidebar (tabs de equipo, transformación, etc.)
    openMobileSidebar();
    // Activar tab stats por defecto
    switchTab('tab-stats', document.querySelector('.sidebar-tab'));
    return;
  }

  // Para stats, world, npcs: abrir sidebar en el tab correspondiente
  const tabMap = {
    'stats': 'tab-stats',
    'world': 'tab-world',
    'npcs':  'tab-npcs',
  };
  openMobileSidebar();
  if (tabMap[section]) {
    const tabEl = document.querySelector(`[onclick*="'${tabMap[section]}'"] `);
    switchTab(tabMap[section], tabEl || document.querySelector('.sidebar-tab'));
  }
}

function openMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const closeHeader = document.getElementById('sidebar-close-header');
  if (!sidebar) return;
  sidebar.classList.add('mobile-open');
  if (closeHeader) closeHeader.style.display = 'flex';
  document.body.style.overflow = 'hidden';
}

function closeMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const closeHeader = document.getElementById('sidebar-close-header');
  if (!sidebar) return;
  sidebar.classList.remove('mobile-open');
  if (closeHeader) closeHeader.style.display = 'none';
  document.body.style.overflow = '';
  // Devolver el active al botón de historia
  document.querySelectorAll('.mobile-nav-btn').forEach(b => b.classList.remove('active'));
  const storyBtn = document.getElementById('mnav-story');
  if (storyBtn) storyBtn.classList.add('active');
}

// Actualiza el mini HUD móvil con los stats actuales
function updateMobileHUD() {
  if (!_isMobile()) return;
  const mHpBar = document.getElementById('m-hp-bar');
  const mHpVal = document.getElementById('m-hp-val');
  const mMpBar = document.getElementById('m-mp-bar');
  const mMpVal = document.getElementById('m-mp-val');
  const mScene = document.getElementById('m-scene-label');

  if (mHpBar) mHpBar.style.width = Math.max(0, (G.hp / G.maxHp) * 100) + '%';
  if (mHpVal) mHpVal.textContent = G.hp + '/' + G.maxHp;
  if (mMpBar) mMpBar.style.width = Math.max(0, (G.mp / G.maxMp) * 100) + '%';
  if (mMpVal) mMpVal.textContent = G.mp + '/' + G.maxMp;
  if (mScene) mScene.textContent = (G.scene || 'PRÓLOGO').toUpperCase();
}

// Badge de notificación en botones del nav
function mobileNavBadge(section) {
  if (!_isMobile()) return;
  const btn = document.getElementById('mnav-' + section);
  if (btn && !btn.classList.contains('active')) btn.classList.add('has-update');
}

// Cerrar sidebar al presionar Escape
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMobileSidebar();
});

// Inicializar visibilidad de elementos móvil/desktop al cargar
function initMobileLayout() {
  const isMob = _isMobile();
  const nav = document.getElementById('mobile-bottom-nav');
  const hud = document.querySelector('.mobile-hud');
  if (nav) nav.style.display = isMob ? 'flex' : 'none';
  if (hud) hud.style.display = isMob ? 'flex' : 'none';
}

window.addEventListener('resize', initMobileLayout);

// ─────────────────────────────────────────────────────────
// TOGGLE NARRATIVA DURANTE COMBATE
// ─────────────────────────────────────────────────────────

// Mostrar/ocultar la barra de toggle cuando empieza/termina el combate
document.addEventListener('DOMContentLoaded', initMobileLayout);
// También llamar cuando el juego inicia
const _origStartGame = typeof startGame === 'function' ? startGame : null;

// ═══════════════════════════════════════════════════════════
// EXPONER FUNCIONES GLOBALES PARA HTML INLINE
// Los manejadores onclick/onkeydown del HTML necesitan que estas
// funciones estén disponibles en window. En un módulo ES6 las
// declaraciones son locales, así que las exponemos aquí.
// ═══════════════════════════════════════════════════════════
Object.assign(window, {
  closeItemModal,
  useItemInNarrative,
  closeSkillsModal,
  closeOverlay,
  filterJournal,
  doActivity,
  endFreeMode,
  goToStep,
  toggleMenuMusicUI,
  startGame,
  toggleMuteUI,
  saveGame,
  exportSave,
  importSave,
  toggleFullscreen,
  confirmNewGame,
  closeMobileSidebar,
  switchTab,
  openSkillsModal,
  openOverlay,
  toggleCombatNarrative,
  beginBattle,
  combatAction,
  openCombatSkillsModal,
  useCombatSkillFromModal,
  useCombatItem,
  useItemOutOfCombat,
  activateTransformRealtime,
  deactivateTransformRealtime,
  sendAction,
  mobileNav,
  handleKey,
  showMapZoneDetail,
  // Hogar y propiedades
  buyProperty,
  rentProperty,
  sellProperty,
  setActiveProperty,
  toggleRentOut,
  buyUpgrade,
  collectRent,
  getHousingSummary,
  // Historias / clases / progresión (usados en HTML generado dinámicamente)
  selectStory,
  startNewStorySave,
  continueStorySave,
  selectClass,
  chooseSpec,
  openItemModal,
  quickAct,
  deactivateCurrentTransform,
});