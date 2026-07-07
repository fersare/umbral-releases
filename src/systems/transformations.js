import { G } from '../state.js';
import { TRANSFORMS_POOL } from '../data/classes.js';
import { TRANSFORM_CD } from '../data/combat.js';
import { showNotif, flash, getTransformColor, flashTransform, showTransformName } from '../ui/notifications.js';
import { updateTransformUI, spawnDamageNumber, logCombat } from '../ui/combatUI.js';

let _transformCdTimer = null;

/**
 * Desbloquea una transformación y la añade a la lista del jugador.
 * @param {string} id - ID de la transformación en TRANSFORMS_POOL
 */
export function unlockTransformation(id) {
  const t = TRANSFORMS_POOL[id];
  if (!t) return;
  if (G.transformations.find(x => x.id === id)) return;
  G.transformations.push({ ...t, active: false });
  showNotif(`¡Transformación desbloqueada: ${t.icon} ${t.name}!`, 'item');
  flash('gold');
  updateTransformUI();
  updateTransformSidebar();
}

/**
 * Activa una transformación: aplica bonificaciones a stats y actualiza la UI.
 * @param {string} id - ID de la transformación a activar
 */
export function activateTransform(id) {
  if (G.activeTransform) {
    deactivateCurrentTransform(false);
  }
  const t = G.transformations.find(x => x.id === id);
  if (!t) return;
  t.active = true;
  G.activeTransform = id;

  G.str  += t.strBonus;
  G.mag  += t.magBonus;
  G.agi  += t.agiBonus;
  G.vit  += t.vitBonus;
  G.maxHp += t.hpBonus;
  G.hp   = Math.min(G.hp + t.hpBonus, G.maxHp);
  G.maxMp += t.mpBonus;
  G.mp   = Math.min(G.mp + t.mpBonus, G.maxMp);

  showNotif(`${t.icon} ${t.name} activada`, 'item');
  updateTransformUI();
  updateTransformSidebar();
}

/**
 * Desactiva la transformación activa actual: revierte bonificaciones y limpia el estado.
 * @param {boolean} [notify=true] - Si debe mostrar notificación al desactivar
 */
export function deactivateCurrentTransform(notify = true) {
  const t = G.transformations.find(x => x.id === G.activeTransform);
  if (!t) return;
  t.active = false;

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
  }
  updateTransformUI();
  updateTransformSidebar();
}

/** Renderiza la lista de transformaciones desbloqueadas en la barra lateral. */
export function updateTransformSidebar() {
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
        onclick="${isActive ? 'window.deactivateCurrentTransform()' : `window.activateTransform('${t.id}')`}">
        ${isActive ? '⏹ Desactivar' : '▶ Activar'}
      </button>
    </div>`;
  }).join('');
  }
}

/** Inicia el cooldown visual de transformación en los botones de combate. */
export function startTransformCooldown() {
  if (_transformCdTimer) clearTimeout(_transformCdTimer);
  document.querySelectorAll('.btn-transform').forEach(btn => {
    btn.classList.add('transform-cd-locked');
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

/** Limpia el cooldown de transformación y restaura los botones a su estado normal. */
export function clearTransformCooldown() {
  if (_transformCdTimer) { clearTimeout(_transformCdTimer); _transformCdTimer = null; }
  document.querySelectorAll('.btn-transform').forEach(btn => {
    btn.classList.remove('transform-cd-locked','transform-cd','transform-cd-shrink');
  });
}

/**
 * Activa una transformación desde el botón de combate en tiempo real, con feedback visual y cooldown.
 * @param {string} id - ID de la transformación
 */
export function activateTransformRealtime(id) {
  const btn = document.querySelector(`.btn-transform[data-transform-id="${id}"]`);
  if (btn && btn.classList.contains('transform-cd-locked')) {
    logCombat('⏳ Transformación en recarga...', 'log-info');
    return;
  }
  const t = G.transformations.find(x => x.id === id);
  if (!t) return;
  const color = getTransformColor(t);
  activateTransform(id);
  flashTransform(color);
  showTransformName(t.icon, t.name, color.replace('rgba', 'rgb').replace(/,[\d.]+\)/, ')'));
  spawnDamageNumber(`${t.icon} ${t.name}`, 'crit');
  if (G.inCombat) startTransformCooldown();
}

/** Desactiva la transformación activa desde un botón en tiempo real. */
export function deactivateTransformRealtime() {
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

/** Maneja la tecla de acceso rápido [T] para activar/desactivar transformación en combate. */
export function handleTransformKey() {
  if (!G.inCombat || !G.combatStarted) return;
  if (G.transformations.length === 0) return;
  const locked = document.querySelector('.btn-transform.transform-cd-locked');
  if (locked) { logCombat('⏳ Transformación en recarga...', 'log-info'); return; }

  if (G.activeTransform) {
    deactivateTransformRealtime();
  } else {
    activateTransformRealtime(G.transformations[0].id);
  }
}
