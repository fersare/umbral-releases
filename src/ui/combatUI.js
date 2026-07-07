import { G } from '../state.js';
import { showNotif } from '../ui/notifications.js';
import { WARNING_DURATION, HEROIC_DURATION_MS, STANCES, ALLY_ORDERS } from '../data/combat.js';
import { ENEMY_PATTERNS } from '../data/world.js';
import { TRANSFORMS_POOL } from '../data/classes.js';
import { getActiveAllies } from '../controllers/partyController.js';
import {
  MAX_SETS,
  initEquipmentSets,
  getEquipmentSet,
  loadEquipmentSet,
  getSetStatsPreview,
} from '../systems/equipmentSetManager.js';
import {
  openFocusWindow,
  setFocusAction,
  resolveFocusAction,
  changeStance,
  getCurrentStance,
  getPlayerDamageMult,
  getPlayerDamageTakenMult,
  getComboDamageBonus,
  isHeroicReady,
  isHeroicActive,
  activateHeroicMoment,
  getCurrentPhase,
  getEnemyParts,
  getCombatEnvironment,
  useEnvironmentObject,
  targetEnemyPart,
  setAllyOrder,
  getAllyOrder,
} from '../controllers/combatController.js';

let _narrativeHidden = false;
let _warningTimeout = null;
let _enemyCdInterval = null;

/**
 * Limpia la advertencia de ataque entrante y oculta el elemento DOM.
 */
export function clearAttackWarning() {
  if (_warningTimeout) { clearTimeout(_warningTimeout); _warningTimeout = null; }
  const warningEl = document.getElementById('attack-warning');
  if (warningEl) warningEl.classList.remove('active');
}

/**
 * Actualiza la visualización del cooldown del enemigo (barra y texto ⏳).
 */
export function updateEnemyCdDisplay() {
  const el = document.getElementById('enemy-cooldown');
  if (!el || !G.enemy || !G.enemy._cdStart) { if (el) el.style.display = 'none'; return; }
  const elapsed = Date.now() - G.enemy._cdStart;
  const remaining = Math.max(0, G.enemy._cdDuration - elapsed);
  const secs = (remaining / 1000).toFixed(1);
  const pct = (elapsed / G.enemy._cdDuration) * 100;
  el.style.display = '';
  el.textContent = `⏳ ${secs}s`;
  el.style.setProperty('--cd-pct', Math.min(100, pct) + '%');
}

/** Detiene el intervalo de actualización del cooldown del enemigo y oculta el elemento. */
export function stopEnemyCdDisplay() {
  if (_enemyCdInterval) { clearInterval(_enemyCdInterval); _enemyCdInterval = null; }
  const el = document.getElementById('enemy-cooldown');
  if (el) { el.style.display = 'none'; el.textContent = ''; }
}

/**
 * Inicia la visualización del cooldown del enemigo con una duración dada.
 * @param {number} duration - Duración del cooldown en milisegundos
 */
export function startEnemyCdDisplay(duration) {
  stopEnemyCdDisplay();
  if (!G.enemy) return;
  G.enemy._cdStart = Date.now();
  G.enemy._cdDuration = duration;
  updateEnemyCdDisplay();
  _enemyCdInterval = setInterval(updateEnemyCdDisplay, 100);
}

/**
 * Añade una entrada al registro de combate.
 * @param {string} text - Texto del mensaje
 * @param {string} [cls=''] - Clase CSS opcional ('log-dmg', 'log-heal', 'log-crit', etc.)
 */
export function logCombat(text, cls = '') {
  const log = document.getElementById('combat-log');
  const line = document.createElement('div');
  line.className = cls;
  line.textContent = text;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

/** Actualiza la barra de HP del enemigo y el texto de HP. */
export function updateEnemyBar() {
  if (!G.enemy) return;
  const pct = Math.max(0, (G.enemy.hp / G.enemy.maxHp) * 100);
  document.getElementById('enemy-hp-bar').style.width = pct + '%';
  document.getElementById('enemy-hp-val').textContent = `${G.enemy.hp}/${G.enemy.maxHp}`;
  renderBossPhaseBar();
}

/** Actualiza la fila de estados del enemigo (veneno, slow, atkDown, buff). */
export function updateEnemyStatusUI() {
  const row = document.getElementById('enemy-status-row');
  if (!row || !G.enemy) { if(row) row.innerHTML=''; return; }
  let tags = [];
  if (G.enemy.dot > 0) tags.push(`<span class="enemy-status-tag dot">☠ Veneno -${G.enemy.dot}/t</span>`);
  if (G.enemy.slowTurns > 0) tags.push(`<span class="enemy-status-tag debuff">🐌 Lento ${G.enemy.slowTurns}t</span>`);
  if (G.enemy.atkDown) tags.push(`<span class="enemy-status-tag debuff">⬇ ATK -${Math.round(G.enemy.atkDown*100)}%</span>`);
  if (G.enemy.buffed) tags.push(`<span class="enemy-status-tag" style="color:var(--gold);border-color:rgba(212,175,55,0.3)">⬆ Enfurecido</span>`);
  row.innerHTML = tags.join('');
}

/** Muestra la intención del próximo atque enemigo (cargado, defensa, o pista vaga). */
export function showEnemyIntent() {
  const intentEl = document.getElementById('enemy-intent');
  if (!G.enemy || !G.enemy.nextAttack) { intentEl.style.display = 'none'; return; }
  const atk = G.enemy.nextAttack;
  if (atk.chargeMsg) {
    intentEl.textContent = atk.chargeMsg;
    intentEl.style.display = 'block';
  } else if (atk.type === 'defend') {
    intentEl.textContent = '🛡 El enemigo parece preparar una defensa...';
    intentEl.style.display = 'block';
  } else {
    // Vague hint for normal attacks
    const hints = ['El enemigo te observa con hostilidad...', 'Algo se mueve en sus ojos...', 'Prepara su siguiente movimiento...'];
    intentEl.textContent = `⚔ ${hints[Math.floor(Math.random()*hints.length)]}`;
    intentEl.style.display = 'block';
  }
}

/** Renderiza los botones de objetos consumibles disponibles en combate. */
export function updateCombatItemButtons() {
  const row = document.getElementById('combat-items-row');
  if (!row) return;
  const usable = G.consumables.filter(c => c.qty > 0);
  if (usable.length === 0) { row.innerHTML = ''; return; }
  row.innerHTML = usable.map(c => `
    <button class="btn-item" onclick="useCombatItem('${c.id}')" ${!G.inCombat ? 'disabled' : ''}>
      ${c.icon} ${c.name} (${c.qty})
    </button>
  `).join('');
}

/** Actualiza el estado habilitado/deshabilitado del botón de habilidades en combate. */
export function updateCombatSkillButtons() {
  // Update the "skills" button enabled state
  const btn = document.getElementById('btn-open-combat-skills');
  if (btn) btn.disabled = !G.inCombat || G.skills.length === 0;
}

/** Muestra la barra de toggle entre combate e historia. */
export function showCombatToggleBar() {
  const bar = document.getElementById('combat-toggle-bar');
  if (bar) bar.style.display = 'flex';
}

/** Oculta la barra de toggle y restaura la vista combinada combate + historia. */
export function hideCombatToggleBar() {
  const bar = document.getElementById('combat-toggle-bar');
  if (bar) bar.style.display = 'none';
  // Resetear estado
  _narrativeHidden = false;
  const combatPanel = document.getElementById('combat-panel');
  const storyBox    = document.getElementById('story-box');
  const btn         = document.getElementById('btn-toggle-narrative');
  if (combatPanel) { combatPanel.style.display = ''; }
  if (storyBox)    { storyBox.style.flex = ''; storyBox.style.minHeight = ''; }
  if (btn) {
    btn.textContent = '📖 Ver historia';
    btn.style.background = 'rgba(155,114,207,0.15)';
    btn.style.borderColor = 'rgba(155,114,207,0.4)';
    btn.style.color = 'var(--lavender2)';
  }
}

/**
 * Muestra la advertencia de ataque entrante con barra de tiempo y ventana de enfoque.
 * @param {{ name: string, type: string, chargeMsg?: string }} atk - Ataque entrante
 * @param {Function} onHit - Callback cuando el ataque impacta
 */
export function showAttackWarning(atk, onHit) {
  const warningEl  = document.getElementById('attack-warning');
  const labelEl    = document.getElementById('warning-label');
  const barEl      = document.getElementById('warning-bar');
  const defendBtn  = document.getElementById('btn-defend');
  const dodgeBtn   = document.getElementById('btn-dodge');
  if (!warningEl) return;

  // Iniciar ventana de enfoque con el ataque entrante
  openFocusWindow(atk);

  // Texto de advertencia
  const msg = atk.chargeMsg || `⚠ ${G.enemy.name} prepara ${atk.name}...`;
  labelEl.textContent = msg;

  // Resaltar botones de defender y esquivar
  if (defendBtn) defendBtn.classList.add('parry-window');
  if (dodgeBtn)  dodgeBtn.classList.add('parry-window');

  // Mostrar y animar barra vaciándose
  warningEl.classList.add('active');
  barEl.style.transition = 'none';
  barEl.style.transform  = 'scaleX(1)';
  barEl.getBoundingClientRect();
  barEl.style.transition = `transform ${WARNING_DURATION}ms linear`;
  barEl.style.transform  = 'scaleX(0)';

  // Al terminar la advertencia → cerrar ventana y ejecutar el golpe
  _warningTimeout = setTimeout(() => {
    resolveFocusAction();
    warningEl.classList.remove('active');
    if (defendBtn) defendBtn.classList.remove('parry-window');
    const dodgeBtnEnd = document.getElementById('btn-dodge');
    if (dodgeBtnEnd) dodgeBtnEnd.classList.remove('parry-window');
    if (G.inCombat && G.enemy && G.enemy.hp > 0) onHit();
  }, WARNING_DURATION);
}

/** Renderiza los botones de selección de postura en combate. */
export function renderStanceBar() {
  const container = document.getElementById('combat-stance-bar');
  if (!container) return;
  const currentId = getCurrentStance();
  container.innerHTML = Object.values(STANCES).map(s => `
    <button class="btn stance-btn ${s.id === currentId ? 'active' : ''}" data-stance="${s.id}"
      title="${s.name}: ${s.desc}"
      onclick="window.combatSetStance('${s.id}')">
      ${s.icon} ${s.name}
    </button>
  `).join('');
}

/** Actualiza el estado activo de los botones de postura. */
export function updateStanceUI() {
  const container = document.getElementById('combat-stance-bar');
  if (!container) return;
  const currentId = getCurrentStance();
  Array.from(container.querySelectorAll('.stance-btn')).forEach(btn => {
    btn.classList.toggle('active', btn.dataset.stance === currentId);
  });
}

/** Actualiza los indicadores de combo, drama, heroico y barra de cuenta regresiva. */
export function updateCombatStateUI() {
  const cs = G.combatState;
  if (!cs) return;

  const comboEl = document.getElementById('combo-display');
  if (comboEl) {
    const bonus = Math.round(getComboDamageBonus() * 100);
    comboEl.textContent = `Combo ${cs.comboCount}${bonus > 0 ? ` (+${bonus}%)` : ''}`;
    comboEl.style.color = isHeroicActive() ? '#ff6b6b' : (cs.comboCount >= 10 ? 'var(--gold2)' : 'var(--text2)');
  }

  const dramaBar = document.getElementById('drama-bar');
  if (dramaBar) {
    const pct = Math.max(0, Math.min(100, Math.floor(cs.drama)));
    dramaBar.style.width = pct + '%';
    dramaBar.classList.toggle('full', cs.heroicReady || cs.drama >= 100);
  }

  const heroicBtn = document.getElementById('btn-heroic');
  if (heroicBtn) {
    const ready = isHeroicReady();
    const active = isHeroicActive();
    heroicBtn.disabled = !ready && !active;
    heroicBtn.textContent = active ? '✦ HEROICO' : (ready ? '✦ ¡HEROICO!' : '✦ Heroico');
  }

  const heroicCdEl = document.getElementById('heroic-countdown');
  if (heroicCdEl) {
    if (isHeroicActive()) {
      const remaining = Math.max(0, cs.heroicEnd - Date.now());
      const secs = (remaining / 1000).toFixed(1);
      const pct = (remaining / HEROIC_DURATION_MS) * 100;
      heroicCdEl.style.display = '';
      heroicCdEl.querySelector('.heroic-cd-bar').style.width = pct + '%';
      heroicCdEl.querySelector('.heroic-cd-text').textContent = `✨ ${secs}s`;
    } else {
      heroicCdEl.style.display = 'none';
    }
  }
}

/** Activa el Momento Heroico desde la UI y registra el evento en el log. */
export function activateHeroicMomentUI() {
  if (activateHeroicMoment()) {
    logCombat('✨ ¡MOMENTO HEROICO! Tu poder se desata.', 'log-crit');
    flash('gold');
    Music.sfx('crit');
    updateCombatStateUI();
  }
}

/** Renderiza la barra de fases del jefe con segmentos. */
export function renderBossPhaseBar() {
  if (!G.enemy) return;
  const container = document.getElementById('boss-phase-bar');
  if (!container) return;
  const cs = G.combatState;
  const thresholds = cs?.phaseThresholds || [];
  if (thresholds.length === 0) { container.style.display = 'none'; return; }
  container.style.display = 'flex';
  container.innerHTML = `
    <span class="phase-label">FASE ${getCurrentPhase()}</span>
    <div class="phase-segments">
      ${thresholds.map((thr, i) => `
        <div class="phase-segment ${G.enemy.hp / G.enemy.maxHp <= thr ? 'broken' : ''}">
          <div class="phase-segment-fill" style="width:${Math.max(0, Math.min(100, ((G.enemy.hp / G.enemy.maxHp - (i > 0 ? thresholds[i - 1] : 1)) / (thr - (i > 0 ? thresholds[i - 1] : 1))) * 100))}%"></div>
        </div>
      `).join('')}
    </div>
  `;
}

/** Renderiza las partes seleccionables del enemigo (ataque dirigido). */
export function renderEnemyParts() {
  const container = document.getElementById('enemy-parts-row');
  if (!container || !G.enemy) return;
  const parts = getEnemyParts();
  if (parts.length === 0) { container.style.display = 'none'; return; }
  container.style.display = 'flex';
  container.innerHTML = parts.map(p => `
    <div class="enemy-part ${p.destroyed ? 'destroyed' : ''}" onclick="window.targetEnemyPartUI('${p.id}')" title="Atacar ${p.name}">
      <span class="part-icon">${p.icon}</span>
      <div class="part-info">
        <div class="part-name">${p.name}</div>
        <div class="part-hp-wrap"><div class="part-hp-bar" style="width:${p.destroyed ? 0 : (p.hp / p.maxHp * 100)}%"></div></div>
      </div>
    </div>
  `).join('');
}

/** Renderiza los objetos interactivos del entorno de combate. */
export function renderCombatEnvironment() {
  const container = document.getElementById('combat-environment-row');
  if (!container || !G.enemy) return;
  const env = getCombatEnvironment();
  if (env.length === 0) { container.style.display = 'none'; return; }
  container.style.display = 'flex';
  container.innerHTML = env.map((obj, idx) => `
    <button class="btn env-btn ${obj.used >= obj.uses ? 'used' : ''}" onclick="window.useEnvironmentObjectUI(${idx})" ${obj.used >= obj.uses || !G.inCombat ? 'disabled' : ''}>
      ${obj.icon} ${obj.name} ${obj.used >= obj.uses ? '' : `(${obj.uses - obj.used})`}
    </button>
  `).join('');
}

/**
 * Usa un objeto del entorno desde la UI y refresca el estado visual.
 * @param {number} index - Índice del objeto en getCombatEnvironment()
 */
export function useEnvironmentObjectUI(index) {
  const result = useEnvironmentObject(index);
  if (result.ok) {
    renderCombatEnvironment();
    updateEnemyBar();
    updateEnemyStatusUI();
    updateCombatStateUI();
  }
}

/**
 * Selecciona una parte del enemigo como objetivo desde la UI.
 * @param {string} partId - ID de la parte a atacar
 */
export function targetEnemyPartUI(partId) {
  const result = targetEnemyPart(partId);
  if (result.ok) {
    renderEnemyParts();
    updateEnemyBar();
    updateEnemyStatusUI();
    updateCombatStateUI();
  }
}

/**
 * Crea un número flotante de daño en el panel de combate.
 * @param {string} text - Texto a mostrar (ej. "-42", "⚡+15", "miss")
 * @param {string} type - Tipo CSS ('dmg', 'crit', 'heal', 'miss')
 */
export function spawnDamageNumber(text, type) {
  const panel = document.getElementById('combat-panel');
  if (!panel) return;
  const el = document.createElement('div');
  el.className = `dmg-number ${type}`;
  el.textContent = text;
  // Posición aleatoria en la zona superior del panel
  const x = 20 + Math.random() * 60; // % desde la izquierda
  el.style.left = x + '%';
  el.style.top  = (30 + Math.random() * 20) + 'px';
  panel.appendChild(el);
  setTimeout(() => el.remove(), 950);
}

/** Aplica la animación de "golpe recibido" al avatar del enemigo. */
export function hitEnemyAvatar() {
  const av = document.getElementById('enemy-avatar');
  if (!av) return;
  av.classList.remove('hit');
  av.getBoundingClientRect();
  av.classList.add('hit');
  setTimeout(() => av.classList.remove('hit'), 300);
}

/** Agita el panel de combate con una animación CSS. */
export function shakePanel() {
  const panel = document.getElementById('combat-panel');
  if (!panel) return;
  panel.classList.remove('shake');
  panel.getBoundingClientRect(); // reflow
  panel.classList.add('shake');
  setTimeout(() => panel.classList.remove('shake'), 400);
}

/** Aplica la animación de "aturdido" al avatar del enemigo. */
export function stunEnemyAvatar() {
  const av = document.getElementById('enemy-avatar');
  if (!av) return;
  av.classList.remove('stunned');
  av.getBoundingClientRect();
  av.classList.add('stunned');
  setTimeout(() => av.classList.remove('stunned'), 600);
}

/** Alterna entre vista de combate e historia (oculta/muestra el panel de combate). */
export function toggleCombatNarrative() {
  const combatPanel = document.getElementById('combat-panel');
  const storyBox    = document.getElementById('story-box');
  const btn         = document.getElementById('btn-toggle-narrative');
  if (!combatPanel || !storyBox) return;

  // _narrativeHidden: true = combat oculto, historia visible
  _narrativeHidden = !_narrativeHidden;

  if (_narrativeHidden) {
    // Modo HISTORIA — ocultar combat-panel, story-box ocupa todo
    combatPanel.style.display = 'none';
    storyBox.style.flex = '1';
    storyBox.style.minHeight = '0';
    if (btn) {
      btn.textContent = '⚔ Ver combate';
      btn.style.background = 'rgba(192,57,43,0.15)';
      btn.style.borderColor = 'rgba(192,57,43,0.5)';
      btn.style.color = 'var(--crimson2)';
    }
    // Scroll al final de la historia
    setTimeout(() => { storyBox.scrollTop = storyBox.scrollHeight; }, 50);
  } else {
    // Modo COMBATE — mostrar combat-panel, reducir story-box
    combatPanel.style.display = '';
    combatPanel.classList.add('active');
    storyBox.style.flex = '';
    storyBox.style.minHeight = '';
    if (btn) {
      btn.textContent = '📖 Ver historia';
      btn.style.background = 'rgba(155,114,207,0.15)';
      btn.style.borderColor = 'rgba(155,114,207,0.4)';
      btn.style.color = 'var(--lavender2)';
    }
  }
}

/** Renderiza los botones de transformación disponibles en combate. */
export function updateTransformUI() {
  // Update combat transform button row
  const row = document.getElementById('combat-transform-row');
  if (!row) return;
  if (G.transformations.length === 0) { row.style.display = 'none'; return; }
  row.style.display = 'flex';
  row.innerHTML = G.transformations.map((t, i) => {
    const isActive = G.activeTransform === t.id;
    const keyHint  = i === 0 ? '<span style="font-size:0.55rem;opacity:0.55;margin-left:4px">[T]</span>' : '';
    return `<button class="btn-transform ${isActive ? 'active' : ''}"
      data-transform-id="${t.id}"
      onclick="${isActive ? 'deactivateTransformRealtime()' : `activateTransformRealtime('${t.id}')`}"
      title="${t.desc}&#10;STR+${t.strBonus} MAG+${t.magBonus} AGI+${t.agiBonus} VIT+${t.vitBonus}${t.hpBonus?` HP+${t.hpBonus}`:''}${t.mpBonus?` MP+${t.mpBonus}`:''}">
      ${t.icon} ${t.name}${isActive ? ' ✦' : ''}${keyHint}
    </button>`;
  }).join('');
}

/**
 * Abre el overlay de preparación de combate mostrando datos del enemigo, posturas, sets de equipo y órdenes de aliados.
 */
export function openCombatPrepOverlay() {
  const overlay = document.getElementById('combat-prep-overlay');
  if (!overlay || !G.enemy) return;
  const content = document.getElementById('combat-prep-content');
  const allies = typeof getActiveAllies === 'function' ? getActiveAllies() : [];
  const enemyWeak = (() => {
    const pat = ENEMY_PATTERNS[G.enemy.pattern] || ENEMY_PATTERNS.default;
    return pat.weakness ? `Débil: ${pat.weakness}` : 'Sin debilidad conocida';
  })();

  initEquipmentSets();
  const STAT_LABELS = { str: 'FUE', mag: 'MAG', agi: 'AGI', vit: 'VIT' };
  const currentPreview = getSetStatsPreview(null);

  const setRows = Array.from({ length: MAX_SETS }).map((_, i) => {
    const set = getEquipmentSet(i);
    const preview = getSetStatsPreview(set);
    const isActive = !set ? false : ['weapon', 'armor', 'accessory'].every(slot => {
      const sItem = set[slot];
      if (!sItem) return true;
      const cur = G.equipment[slot];
      return cur && cur.id === sItem.id;
    });

    const diffs = ['str', 'mag', 'agi', 'vit'].map(stat => {
      const diff = preview.bonuses[stat] - currentPreview.current[stat];
      if (diff === 0) return '';
      const color = diff > 0 ? 'var(--heal)' : 'var(--crimson2)';
      return `<span style="color:${color}">${STAT_LABELS[stat]}${diff > 0 ? '+' : ''}${diff}</span>`;
    }).filter(Boolean).join(' ') || '<span style="opacity:0.5">igual</span>';

    const items = set
      ? ['weapon', 'armor', 'accessory'].map(slot => {
          const item = set[slot];
          return item ? `${item.icon} ${item.name}` : `<span style="opacity:0.5">—</span>`;
        }).join(' · ')
      : '<span style="opacity:0.5;font-style:italic">Vacío</span>';

    return `
      <div class="prep-set-row ${isActive ? 'active' : ''} ${!set ? 'empty' : ''}">
        <div class="prep-set-info">
          <div class="prep-set-name">Set ${i + 1}${isActive ? ' (activo)' : ''}</div>
          <div class="prep-set-items">${items}</div>
        </div>
        <div class="prep-set-stats">${diffs}</div>
        <button class="btn small ${!set ? 'disabled' : ''}" onclick="window.loadEquipmentSetCombatPrep(${i})" ${!set ? 'disabled' : ''}>Equipar</button>
      </div>
    `;
  }).join('');

  content.innerHTML = `
    <div class="prep-enemy-card">
      <div class="prep-enemy-avatar">${G.enemy.avatar}</div>
      <div>
        <div class="prep-enemy-name">${G.enemy.name}</div>
        <div class="prep-enemy-title">${G.enemy.title} · ${enemyWeak}</div>
        <div class="prep-enemy-title">HP ${G.enemy.hp}/${G.enemy.maxHp} · ATK ${G.enemy.atk}</div>
      </div>
    </div>
    <div class="prep-section-title">Postura del jugador</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
      ${Object.values(STANCES).map(s => `
        <button class="btn stance-btn ${getCurrentStance().id === s.id ? 'active' : ''}" onclick="window.combatSetStance('${s.id}'); openCombatPrepOverlay()">
          ${s.icon} ${s.name}
        </button>
      `).join('')}
    </div>
    <div class="prep-section-title">Sets de equipo</div>
    <div class="prep-sets-list">
      ${setRows}
    </div>
    <div class="prep-stats-preview">
      <span class="prep-stats-label">Stats actuales:</span>
      <span>FUE ${G.str + currentPreview.current.str}</span>
      <span>MAG ${G.mag + currentPreview.current.mag}</span>
      <span>AGI ${G.agi + currentPreview.current.agi}</span>
      <span>VIT ${G.vit + currentPreview.current.vit}</span>
    </div>
    ${allies.length ? `<div class="prep-section-title">Órdenes de aliados</div>` : ''}
    ${allies.map(a => `
      <div class="prep-ally-row">
        <span class="prep-ally-avatar">${a.avatar || '👤'}</span>
        <span class="prep-ally-name">${a.name}</span>
        <select class="prep-order-select" onchange="window.setAllyOrderUI('${a.id || a.name}', this.value)">
          ${Object.values(ALLY_ORDERS).map(o => `
            <option value="${o.id}" ${getAllyOrder(a.id || a.name) === o.id ? 'selected' : ''}>${o.icon} ${o.name}</option>
          `).join('')}
        </select>
      </div>
    `).join('')}
  `;
  overlay.style.display = 'flex';
}

if (typeof window !== 'undefined') {
  window.loadEquipmentSetCombatPrep = function (index) {
    const res = loadEquipmentSet(index);
    if (!res.ok) {
      if (typeof showNotif === 'function') showNotif(res.reason, 'system');
      return;
    }
    openCombatPrepOverlay();
  };
}

/** Cierra el overlay de preparación de combate. */
export function closeCombatPrepOverlay() {
  const overlay = document.getElementById('combat-prep-overlay');
  if (overlay) overlay.style.display = 'none';
}

/**
 * Establece la orden de un aliado desde la UI y refresca la fila.
 * @param {string} allyId - ID o nombre del aliado
 * @param {string} orderId - ID de la orden ('aggressive', 'support', 'defensive', 'balanced')
 */
export function setAllyOrderUI(allyId, orderId) {
  setAllyOrder(allyId, orderId);
  renderAllyOrderRow();
}

/** Renderiza la fila de aliados activos con sus órdenes actuales. */
export function renderAllyOrderRow() {
  const row = document.getElementById('ally-row');
  if (!row) return;
  const allies = typeof getActiveAllies === 'function' ? getActiveAllies() : [];
  if (allies.length === 0) { row.style.display = 'none'; return; }
  row.style.display = 'flex';
  row.innerHTML = '<span style="font-family:\'JetBrains Mono\',monospace;font-size:0.58rem;color:var(--text3);letter-spacing:0.06em;align-self:center">EQUIPO:</span> ' +
    allies.map(a => {
      const order = ALLY_ORDERS[getAllyOrder(a.id || a.name)] || ALLY_ORDERS.balanced;
      const isHealer = a.role && /cura|priest|sacerd|sana/i.test(a.role);
      const isMage   = a.role && /mago|hech|bruj|arcan/i.test(a.role);
      const cls = isHealer ? 'healer' : isMage ? 'mage' : '';
      return `<div class="ally-badge ${cls}" title="${order.name}: ${order.desc}"><span class="ally-avatar">${a.avatar||'👤'}</span>${a.name} <span style="opacity:0.7">(${order.icon})</span></div>`;
    }).join('');
}

/**
 * Muestra el overlay de rango de combate con puntuación, recompensas y estadísticas.
 * @param {string} rank - Letra del rango ('S', 'A', 'B', 'C', 'D')
 * @param {number} score - Puntuación numérica
 * @param {number} baseXP - XP base antes de multiplicadores
 * @param {number} finalXP - XP final tras multiplicadores
 * @param {number} baseGold - Oro base
 * @param {number} finalGold - Oro final
 * @param {Array} [lootSummary=[]] - Resumen del botín obtenido
 */
export function showCombatRankOverlay(rank, score, baseXP, finalXP, baseGold, finalGold, lootSummary = []) {
  const overlay = document.getElementById('combat-rank-overlay');
  const content = document.getElementById('combat-rank-content');
  if (!overlay || !content) return;
  const rd = G.combatState?.rankData;
  const lootHtml = lootSummary.length
    ? `<div class="rank-loot"><div class="rank-reward-label">Botín</div><div class="rank-loot-list">${lootSummary.map(l => `<div class="rank-loot-item">${l.text}</div>`).join('')}</div></div>`
    : '';
  content.innerHTML = `
    <div class="rank-letter ${rank}">${rank}</div>
    <div class="rank-score">Puntuación: ${score}</div>
    <div class="rank-rewards">
      <div class="rank-reward">
        <div class="rank-reward-label">Experiencia</div>
        <div class="rank-reward-value">${baseXP} → ${finalXP}</div>
      </div>
      <div class="rank-reward">
        <div class="rank-reward-label">Oro</div>
        <div class="rank-reward-value">${baseGold} → ${finalGold}</div>
      </div>
    </div>
    ${lootHtml}
    <div class="rank-stats">
      <div class="rank-stat-row"><span>Daño infligido</span><span>${rd?.damageDealt || 0}</span></div>
      <div class="rank-stat-row"><span>Daño recibido</span><span>${rd?.damageReceived || 0}</span></div>
      <div class="rank-stat-row"><span>Combo máximo</span><span>${rd?.maxCombo || 0}</span></div>
      <div class="rank-stat-row"><span>Parries / Esquivas</span><span>${rd?.parries || 0} / ${rd?.dodges || 0}</span></div>
      <div class="rank-stat-row"><span>Objetos de entorno</span><span>${rd?.environmentUsed || 0}</span></div>
      <div class="rank-stat-row"><span>Turnos</span><span>${rd?.turns || 0}</span></div>
    </div>
  `;
  overlay.style.display = 'flex';
}

/** Cierra el overlay de rango de combate. */
export function closeCombatRankOverlay() {
  const overlay = document.getElementById('combat-rank-overlay');
  if (overlay) overlay.style.display = 'none';
}
