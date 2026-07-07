import { G } from '../state.js';
import { getHunterThreatLevel, getHunterThreatLabel } from '../systems/scarSystem.js';
import { getCurseProgress } from '../systems/curseSystem.js';
import { getGuildRankSummary, GUILD_RANKS } from '../systems/guildRankSystem.js';
import { ECO_SLOTS } from '../systems/ecoEchoSystem.js';

/** Actualiza el panel de cicatrices (historia Cicatriz) con el conteo y nivel de amenaza. */
export function updateScarUI() {
  const panel = document.getElementById('scar-panel');
  if (!panel || G.storyId !== 'cicatriz') { if(panel) panel.style.display='none'; return; }
  panel.style.display = 'block';
  const countEl = document.getElementById('scar-count-display');
  const warnEl  = document.getElementById('scar-warning');
  if (countEl) countEl.textContent = G.scars;
  if (warnEl) {
    const threat = getHunterThreatLevel();
    warnEl.textContent = threat >= 1 ? `⚠ ${getHunterThreatLabel()}` : '';
  }
}

/** Actualiza el panel de la maldición (historia Maldición Heredada): días restantes y barra de progreso. */
export function updateCurseUI() {
  const panel = document.getElementById('curse-panel');
  if (!panel || G.storyId !== 'maldicion') { if(panel) panel.style.display='none'; return; }
  panel.style.display = 'block';
  const daysEl  = document.getElementById('curse-days-display');
  const barEl   = document.getElementById('curse-bar');
  if (daysEl) {
    daysEl.textContent = G.curseDaysLeft;
    daysEl.style.color = G.curseDaysLeft <= 7 ? '#c0392b' : G.curseDaysLeft <= 14 ? '#e67e22' : '#8e44ad';
  }
  if (barEl) barEl.style.width = (G.curseProgress ?? getCurseProgress()) + '%';
}

/** Actualiza el panel de bucles (historia Re:Zero): contador de muertes, checkpoint y memorias. */
export function updateLoopUI() {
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
    const arcLabel = G.chapter <= 1 ? '📍 Arco 1 — Capital Real' :
                     G.chapter <= 2 ? '📍 Arco 2 — Mansión Roswaal' :
                     G.chapter <= 3 ? '📍 Arco 3 — Selección Real' :
                     G.chapter <= 4 ? '📍 Arco 4 — El Santuario' :
                     G.chapter <= 5 ? '📍 Arco 5 — Priestella' : '📍 Arco 6+';
    const arcEl = document.getElementById('rezero-arc-label');
    if (arcEl) arcEl.textContent = arcLabel;
  }
}

/** Actualiza el panel de Kisaki: niveles del jugador y del lord. */
export function updateKisakiUI() {
  const panel = document.getElementById('kisaki-panel');
  if (!panel || G.storyId !== 'kisaki') { if(panel) panel.style.display='none'; return; }
  panel.style.display = 'block';
  const plEl = document.getElementById('kisaki-player-lv');
  const lrEl = document.getElementById('kisaki-lord-lv');
  if (plEl) plEl.textContent = G.kisakiPlayerLv || G.level;
  if (lrEl) lrEl.textContent = G.kisakiLordLv || 100;
}

/** Actualiza el panel del gremio (historia Aventurero): rango, puntos, barra de progreso y récord del coliseo. */
export function updateAventureroUI() {
  const panel = document.getElementById('aventurero-panel');
  if (!panel) return;
  panel.style.display = G.storyId === 'aventurero' ? 'block' : 'none';
  if (G.storyId !== 'aventurero') return;

  const summary = getGuildRankSummary();
  const rankEl = document.getElementById('aventurero-rank');
  const pointsEl = document.getElementById('aventurero-points');
  const barEl = document.getElementById('aventurero-rank-bar');
  const nextLabelEl = document.getElementById('aventurero-next-label');
  const nextPointsEl = document.getElementById('aventurero-next-points');
  const coliseoEl = document.getElementById('aventurero-coliseo');

  if (rankEl) rankEl.textContent = summary.rank;
  if (pointsEl) pointsEl.textContent = summary.points;
  if (coliseoEl) coliseoEl.textContent = `${G.coliseumRecord?.wins || 0}W / ${G.coliseumRecord?.losses || 0}L`;

  if (summary.nextRank && nextLabelEl && nextPointsEl) {
    const currentDef = GUILD_RANKS.find(r => r.id === summary.rank);
    const nextDef = GUILD_RANKS.find(r => r.id === summary.nextRank);
    const range = nextDef.minPoints - (currentDef?.minPoints || 0);
    const progress = Math.max(0, Math.min(100, ((summary.points - (currentDef?.minPoints || 0)) / range) * 100));
    barEl.style.width = progress + '%';
    nextLabelEl.textContent = `siguiente: ${summary.nextRank}`;
    nextPointsEl.textContent = summary.pointsNeeded;
  } else {
    if (barEl) barEl.style.width = '100%';
    if (nextLabelEl) nextLabelEl.textContent = 'rango máximo';
    if (nextPointsEl) nextPointsEl.textContent = '—';
  }
}

/** Actualiza el panel del Recipiente: carga del Umbral, ecos aceptados/rechazados y decisión de forja. */
export function updateRecipienteUI() {
  const panel = document.getElementById('recipiente-panel');
  if (!panel) return;
  panel.style.display = G.storyId === 'recipiente' ? 'block' : 'none';
  if (G.storyId !== 'recipiente') return;

  const charge = G.umbralCharge ?? 0;
  const flags = G.recipienteFlags || {};
  const chargeEl = document.getElementById('recipiente-charge');
  const barEl = document.getElementById('recipiente-charge-bar');
  const echoEl = document.getElementById('recipiente-echo-count');
  const forgeEl = document.getElementById('recipiente-forge');

  if (chargeEl) chargeEl.textContent = charge;
  if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, charge))}%`;
  if (echoEl) echoEl.textContent = (flags.acceptedEchoes?.length || 0) + (flags.deniedEchoes?.length || 0);
  if (forgeEl) forgeEl.textContent = flags.forjaDecision || '—';
}

/** Actualiza el panel de ECO: lista de Ecos despiertos y dormidos con su información. */
export function updateEcoUI() {
  const panel = document.getElementById('eco-panel');
  if (!panel) return;
  panel.style.display = G.storyId === 'eco' ? 'block' : 'none';
  if (G.storyId !== 'eco') return;

  const ecoList = document.getElementById('eco-list');
  const ecoCount = document.getElementById('eco-count');
  if (ecoCount) ecoCount.textContent = G.ecos.length;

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

/** Actualiza el panel divino (historia Dios Roto): nombre del dios, fragmentos, estabilidad y bursts. */
export function updateDivineUI() {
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
