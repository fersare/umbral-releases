import { G } from '../state.js';
import { WARNING_DURATION } from '../data/combat.js';
import { TRANSFORMS_POOL } from '../data/classes.js';

let _narrativeHidden = false;
let _warningTimeout = null;

export function clearAttackWarning() {
  if (_warningTimeout) { clearTimeout(_warningTimeout); _warningTimeout = null; }
  const warningEl = document.getElementById('attack-warning');
  if (warningEl) warningEl.classList.remove('active');
}

export function logCombat(text, cls = '') {
  const log = document.getElementById('combat-log');
  const line = document.createElement('div');
  line.className = cls;
  line.textContent = text;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

export function updateEnemyBar() {
  if (!G.enemy) return;
  const pct = Math.max(0, (G.enemy.hp / G.enemy.maxHp) * 100);
  document.getElementById('enemy-hp-bar').style.width = pct + '%';
  document.getElementById('enemy-hp-val').textContent = `${G.enemy.hp}/${G.enemy.maxHp}`;
}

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

export function updateCombatSkillButtons() {
  // Update the "skills" button enabled state
  const btn = document.getElementById('btn-open-combat-skills');
  if (btn) btn.disabled = !G.inCombat || G.skills.length === 0;
}

export function showCombatToggleBar() {
  const bar = document.getElementById('combat-toggle-bar');
  if (bar) bar.style.display = 'flex';
}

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

export function showAttackWarning(atk, onHit) {
  const warningEl  = document.getElementById('attack-warning');
  const labelEl    = document.getElementById('warning-label');
  const barEl      = document.getElementById('warning-bar');
  const defendBtn  = document.getElementById('btn-defend');
  if (!warningEl) return;

  // Activar ventana de parry
  G.parryWindow      = true;
  G.parryWindowStart = Date.now();   // timestamp para detectar pulsación temprana
  G.parryResult      = 'none';

  // Texto de advertencia
  const msg = atk.chargeMsg || `⚠ ${G.enemy.name} prepara ${atk.name}...`;
  labelEl.textContent = msg;

  // Resaltar botones de defender y esquivar
  if (defendBtn) defendBtn.classList.add('parry-window');
  const dodgeBtn2 = document.getElementById('btn-dodge');
  if (dodgeBtn2) dodgeBtn2.classList.add('parry-window');

  // Mostrar y animar barra vaciándose
  warningEl.classList.add('active');
  barEl.style.transition = 'none';
  barEl.style.transform  = 'scaleX(1)';
  barEl.getBoundingClientRect();
  barEl.style.transition = `transform ${WARNING_DURATION}ms linear`;
  barEl.style.transform  = 'scaleX(0)';

  // Al terminar la advertencia → cerrar ventana y ejecutar el golpe
  _warningTimeout = setTimeout(() => {
    G.parryWindow = false;
    warningEl.classList.remove('active');
    if (defendBtn) defendBtn.classList.remove('parry-window');
    const dodgeBtnEnd = document.getElementById('btn-dodge');
    if (dodgeBtnEnd) dodgeBtnEnd.classList.remove('parry-window');
    if (G.inCombat && G.enemy && G.enemy.hp > 0) onHit();
  }, WARNING_DURATION);
}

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

export function hitEnemyAvatar() {
  const av = document.getElementById('enemy-avatar');
  if (!av) return;
  av.classList.remove('hit');
  av.getBoundingClientRect();
  av.classList.add('hit');
  setTimeout(() => av.classList.remove('hit'), 300);
}

export function shakePanel() {
  const panel = document.getElementById('combat-panel');
  if (!panel) return;
  panel.classList.remove('shake');
  panel.getBoundingClientRect(); // reflow
  panel.classList.add('shake');
  setTimeout(() => panel.classList.remove('shake'), 400);
}

export function stunEnemyAvatar() {
  const av = document.getElementById('enemy-avatar');
  if (!av) return;
  av.classList.remove('stunned');
  av.getBoundingClientRect();
  av.classList.add('stunned');
  setTimeout(() => av.classList.remove('stunned'), 600);
}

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
