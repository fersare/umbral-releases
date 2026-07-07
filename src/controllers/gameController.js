import { G, resetGameState, setGameState } from '../state.js';
import { loadGame, saveGame } from '../systems/saveLoad.js';
import { STORIES_DATA } from '../data/stories.js';
import { Music } from '../systems/audio.js';
import { showNotif } from '../ui/notifications.js';
import { stopEnemyLoop } from './combatController.js';
import { resetCombatState } from '../systems/combatState.js';
import { initHousing } from './housingController.js';
import { initZoneStatus } from './mapController.js';
import { initActivityState } from './activitiesController.js';
import { initForge } from './forgeController.js';
import { initQuests } from './questController.js';
import { initEconomy, initFactionInfluence } from './economyController.js';
import { initInventory2 } from '../systems/inventoryManager.js';
import { initEquipmentSets } from '../systems/equipmentSetManager.js';
import { initWorldMemory } from './worldMemoryController.js';
import { initWorldCalendar } from '../systems/worldCalendar.js';
import { applySharedWorldStateToGame, hasSharedWorldState } from '../systems/sharedWorldState.js';
import {
  addSystem, updateUI, scrollStory, goToStep, initMobileLayout,
  selectedStory, selectedClass
} from '../app.js';

export function continueGame() {
  const save = loadGame();
  if (!save) return;

  setGameState(save.G);

  initHousing();
  initZoneStatus();
  initActivityState();
  initForge();
  initQuests();
  initEconomy();
  initFactionInfluence();
  initInventory2();
  initEquipmentSets();
  initWorldMemory();
  initWorldCalendar();

  stopEnemyLoop();
  G.isLoading = false;
  G.inCombat = false;
  G.combatStarted = false;
  G.parryWindow = false;
  resetCombatState();
  G.inFreeMode = false;
  G.enemy = null;
  G.enemyLoopTimer = null;

  ['weapon', 'armor', 'accessory'].forEach(slot => {
    const eq = G.equipment?.[slot];
    if (eq && !eq.quality) { eq.quality = 'common'; eq.qColor = '#aaaaaa'; eq.qLabel = 'Común'; }
    if (eq && !eq.desc) eq.desc = null;
    if (eq && !eq.effect) eq.effect = null;
  });

  document.getElementById('intro-screen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  initMobileLayout();

  document.getElementById('story-content').innerHTML = save.storyHTML;
  if (save.sceneLabel) document.getElementById('scene-label').textContent = save.sceneLabel;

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

export function confirmNewGame() {
  showNewGameModal();
}

function showNewGameModal() {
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

export function executeNewGame() {
  try {
    if (typeof Music !== 'undefined') {
      Music.setState('calm', true);
      setTimeout(() => { try { Music.startMenuMusic(); } catch(e){ console.warn('[app] error al iniciar música de menú:', e); } }, 800);
    }

    resetGameState({
      storyId: selectedStory || 'eco',
      storyTitle: STORIES_DATA[selectedStory]?.title || 'ECO',
      playerClass: selectedClass || 'guerrero',
    });

    if (hasSharedWorldState()) {
      applySharedWorldStateToGame(G);
    }

    const sc = document.getElementById('story-content');
    if (sc) sc.innerHTML = '';
    const qb = document.getElementById('quick-actions');
    if (qb) qb.innerHTML = '';

    document.getElementById('combat-panel')?.classList.remove('active');
    document.getElementById('free-mode-overlay')?.classList.remove('active');
    const inp = document.getElementById('player-input');
    if (inp) { inp.disabled = false; inp.value = ''; }
    const sendBtn = document.getElementById('send-btn');
    if (sendBtn) sendBtn.disabled = false;
    const li = document.getElementById('loading-indicator');
    if (li) li.style.display = 'none';

    document.getElementById('app').style.display = 'none';
    document.getElementById('intro-screen').style.display = 'flex';

    goToStep('step-story');
  } catch(err) {
    console.error('Error en nueva partida:', err);
    location.reload();
  }
}
