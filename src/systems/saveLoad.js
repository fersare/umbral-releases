// ═══════════════════════════════════════════════════════════
// SISTEMA DE GUARDADO/CARGA — UMBRAL 2.0
// ═══════════════════════════════════════════════════════════

import { Music } from './audio.js';
import { showNotif } from '../ui/notifications.js';
import { G, STATE_SCHEMA_VERSION, touchGameState } from '../state.js';
import { migrateSave, validateSave } from './migrations.js';

// Clave principal de guardado. Se mantiene constante; el versionado interno
// del JSON es el mecanismo de migración.
const SAVE_KEY = 'umbral_save_v2';

function storySaveKey(sid) { return 'umbral-save-' + sid; }

/**
 * Limpia campos que nunca deben persistirse.
 */
function sanitizeStateForSave(state) {
  return {
    ...state,
    enemy: null,
    enemyLoopTimer: null,
    inCombat: false,
    combatStarted: false,
    parryWindow: false,
    dodgeResult: 'none',
    parryResult: 'none',
    defending: false,
    inFreeMode: false,
    isLoading: false,
  };
}

/**
 * Guarda la partida actual en localStorage.
 *
 * @param {boolean} [manual=false] — si es true, muestra feedback al jugador
 */
function saveGame(manual = false) {
  try {
    touchGameState();

    const storyHTML = document.getElementById('story-content')?.innerHTML || '';
    const sceneLabel = document.getElementById('scene-label')?.textContent || '';

    const saveData = {
      version: STATE_SCHEMA_VERSION,
      G: sanitizeStateForSave(G),
      storyHTML,
      sceneLabel,
      savedAt: new Date().toISOString(),
    };

    const serialized = JSON.stringify(saveData);
    localStorage.setItem(SAVE_KEY, serialized);

    // También guardar en slot por historia
    if (G.storyId) {
      localStorage.setItem(storySaveKey(G.storyId), serialized);
    }

    if (manual) {
      Music.sfx('save');
      const ind = document.getElementById('save-indicator');
      if (ind) {
        ind.classList.add('show');
        setTimeout(() => ind.classList.remove('show'), 2000);
      }
      showNotif('Partida guardada', 'item');
    }
  } catch (err) {
    console.error('[saveLoad] Error al guardar:', err);
    if (manual) {
      showNotif('Error al guardar la partida', 'danger');
    }
  }
}

/**
 * Carga el guardado principal desde localStorage.
 *
 * @returns {Object|null} datos de guardado migrados y validados, o null
 */
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;

    const data = JSON.parse(raw);
    const migrated = migrateSave(data);

    if (!validateSave(migrated)) {
      console.error('[saveLoad] Guardado migrado no supera la validación');
      return null;
    }

    return migrated;
  } catch (err) {
    console.error('[saveLoad] Error al cargar:', err);
    return null;
  }
}

/**
 * Comprueba si existe un guardado para una historia concreta.
 *
 * @param {string} storyId
 * @returns {boolean}
 */
function hasStorySave(storyId) {
  try {
    return !!localStorage.getItem(storySaveKey(storyId));
  } catch (err) {
    return false;
  }
}

/**
 * Exporta el guardado principal como archivo JSON descargable.
 */
function exportSave() {
  try {
    saveGame(false);
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) {
      alert('No hay partida guardada para exportar.');
      return;
    }

    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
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
  } catch (err) {
    console.error('[saveLoad] Error al exportar:', err);
    alert('Error al exportar: ' + err.message);
  }
}

/**
 * Importa un guardado desde un archivo JSON.
 */
function importSave(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const data = JSON.parse(e.target.result);
      const migrated = migrateSave(data);

      if (!validateSave(migrated)) {
        alert('Archivo de guardado inválido o corrupto.');
        return;
      }

      localStorage.setItem(SAVE_KEY, JSON.stringify(migrated));
      if (migrated.G?.storyId) {
        localStorage.setItem(storySaveKey(migrated.G.storyId), JSON.stringify(migrated));
      }

      const ind = document.getElementById('save-indicator');
      if (ind) {
        ind.textContent = '⬆ importado';
        ind.classList.add('show');
      }
      setTimeout(() => location.reload(), 800);
    } catch (err) {
      console.error('[saveLoad] Error al importar:', err);
      alert('Error al leer el archivo: ' + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

export {
  SAVE_KEY,
  storySaveKey,
  saveGame,
  loadGame,
  hasStorySave,
  exportSave,
  importSave,
};
