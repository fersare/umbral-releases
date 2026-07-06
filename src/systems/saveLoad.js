// ═══════════════════════════════════════════════════════════
// SISTEMA DE GUARDADO/CARGA
// ═══════════════════════════════════════════════════════════

import { Music } from './audio.js';
import { showNotif } from '../ui/notifications.js';
import { G } from '../state.js';

const SAVE_KEY = 'umbral_save_v1';

function storySaveKey(sid) { return 'umbral-save-' + sid; }

function saveGame(manual = false) {
  // Save game state + rendered story HTML
  const storyHTML = document.getElementById('story-content').innerHTML;
  const sceneLabel = document.getElementById('scene-label').textContent;

  const saveData = {
    G: { ...G, enemy: null, inCombat: false, inFreeMode: false, isLoading: false },
    storyHTML,
    sceneLabel,
    savedAt: new Date().toISOString(),
  };

  localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));  // legacy single-save
  // Also save per-story slot
  if (G.storyId) {
    localStorage.setItem(storySaveKey(G.storyId), JSON.stringify(saveData));
  }

  if (manual) {
    Music.sfx('save');
    const ind = document.getElementById('save-indicator');
    ind.classList.add('show');
    setTimeout(() => ind.classList.remove('show'), 2000);
    showNotif('Partida guardada', 'item');
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch(e) { return null; }
}

function exportSave() {
  // Primero guardar el estado actual por si acaso
  saveGame(false);
  const raw = localStorage.getItem(SAVE_KEY);
  if (!raw) { alert('No hay partida guardada para exportar.'); return; }
  try {
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().slice(0,10);
    a.href = url;
    a.download = `umbral-save-${date}.json`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
    const ind = document.getElementById('save-indicator');
    if (ind) {
      const prev = ind.textContent;
      ind.textContent = '⬇ exportado';
      ind.classList.add('show');
      setTimeout(() => { ind.textContent = prev; ind.classList.remove('show'); }, 2500);
    }
    showNotif('💾 Partida exportada', 'item');
  } catch(err) {
    alert('Error al exportar: ' + err.message);
  }
}

function importSave(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.G || !data.storyHTML) { alert('Archivo de guardado inválido.'); return; }
      localStorage.setItem(SAVE_KEY, e.target.result);
      const ind = document.getElementById('save-indicator');
      if (ind) { ind.textContent = '⬆ importado'; ind.classList.add('show'); }
      setTimeout(() => location.reload(), 800);
    } catch(err) { alert('Error al leer el archivo: ' + err.message); }
  };
  reader.readAsText(file);
  event.target.value = '';
}

export { SAVE_KEY, storySaveKey, saveGame, loadGame, exportSave, importSave };
