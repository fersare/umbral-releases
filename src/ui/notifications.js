// ═══════════════════════════════════════════════════════════
// UI NOTIFICATIONS & FLASH EFFECTS
// ═══════════════════════════════════════════════════════════

function flash(color) {
  const el = document.getElementById('flash');
  el.className = `flash-overlay ${color} show`;
  setTimeout(() => el.classList.remove('show'), 200);
}

function flashParry() {
  const el = document.createElement('div');
  el.className = 'parry-flash';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 400);
}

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

function flashTransform(color) {
  const el = document.createElement('div');
  el.className = 'transform-flash';
  el.style.background = color || 'rgba(150,80,255,0.22)';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 700);
}

function showTransformName(icon, name, color) {
  const el = document.createElement('div');
  el.className = 'transform-name-float';
  el.style.color = color || 'var(--gold)';
  el.style.textShadow = `0 0 20px ${color || 'gold'}`;
  el.textContent = `${icon} ${name.toUpperCase()} ${icon}`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}

// Color temático por transformación (fallback a purple si no hay definido)
function getTransformColor(t) {
  if (t.color) return t.color;
  // heurístico por icono
  const map = { '🔥':'rgba(255,80,30,0.3)', '❄':'rgba(80,180,255,0.3)', '⚡':'rgba(255,240,60,0.3)',
    '🌿':'rgba(60,200,80,0.3)', '🌑':'rgba(100,60,180,0.3)', '☀':'rgba(255,200,60,0.3)',
    '🌊':'rgba(30,140,255,0.3)', '💀':'rgba(160,0,0,0.25)', '✨':'rgba(200,180,255,0.3)' };
  for (const [k,v] of Object.entries(map)) {
    if (t.icon && t.icon.includes(k)) return v;
  }
  return 'rgba(150,80,255,0.25)';
}


function showNotif(text, type = 'xp') {
  const area = document.getElementById('notif-area');
  const el = document.createElement('div');
  el.className = `notif-item ${type}`;
  el.textContent = text;
  area.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}


export { flash, flashParry, flashTransform, showTransformName, getTransformColor, showNotif };