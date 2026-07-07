import { G } from '../state.js';

const SWS_KEY = 'umbral_shared_worldstate';
const SWS_VERSION = 1;

export function createEmptySharedState() {
  return {
    version: SWS_VERSION,
    updatedAt: new Date().toISOString(),
    completedStories: {},
    completedEndings: [],
    globalEventsTriggered: [],
    deadNpcs: [],
    keyChoicesByStory: {},
  };
}

export function loadSharedWorldState() {
  try {
    const raw = localStorage.getItem(SWS_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.warn('[SWS] Error loading shared state:', e);
    return null;
  }
}

export function hasSharedWorldState() {
  return !!localStorage.getItem(SWS_KEY);
}

export function clearSharedWorldState() {
  localStorage.removeItem(SWS_KEY);
}

export function saveSharedWorldStateFromGame() {
  const sws = loadSharedWorldState() || createEmptySharedState();
  sws.updatedAt = new Date().toISOString();

  if (G.storyId && G.worldState?.memory?.completedStories) {
    G.worldState.memory.completedStories.forEach(entry => {
      const sid = entry.storyId || entry;
      if (!sws.completedStories[sid]) {
        sws.completedStories[sid] = { count: 0, endings: [], lastCompleted: null };
      }
      sws.completedStories[sid].count += 1;
      if (entry.ending && !sws.completedStories[sid].endings.includes(entry.ending)) {
        sws.completedStories[sid].endings.push(entry.ending);
      }
      sws.completedStories[sid].lastCompleted = new Date().toISOString();
    });
  }

  if (G.worldState?.memory?.events) {
    G.worldState.memory.events.forEach(ev => {
      const evId = ev.id || ev;
      if (!sws.globalEventsTriggered.includes(evId)) {
        sws.globalEventsTriggered.push(evId);
      }
    });
  }

  if (G.worldState?.memory?.deadNpcs) {
    G.worldState.memory.deadNpcs.forEach(npcId => {
      if (!sws.deadNpcs.includes(npcId)) {
        sws.deadNpcs.push(npcId);
      }
    });
  }

  if (G.worldState?.memory?.keyChoices) {
    if (!sws.keyChoicesByStory[G.storyId]) {
      sws.keyChoicesByStory[G.storyId] = [];
    }
    G.worldState.memory.keyChoices.forEach(kc => {
      const label = typeof kc === 'string' ? kc : (kc.choice || kc.id || JSON.stringify(kc));
      if (!sws.keyChoicesByStory[G.storyId].includes(label)) {
        sws.keyChoicesByStory[G.storyId].push(label);
      }
    });
  }

  try {
    localStorage.setItem(SWS_KEY, JSON.stringify(sws));
    return true;
  } catch (e) {
    console.warn('[SWS] Error saving shared state:', e);
    return false;
  }
}

export function applySharedWorldStateToGame(gameState) {
  const sws = loadSharedWorldState();
  if (!sws) return;

  if (!gameState.worldState) gameState.worldState = {};
  if (!gameState.worldState.memory) gameState.worldState.memory = {
    events: [], destroyedZones: [], deadNpcs: [],
    risenFactions: [], fallenFactions: [],
    completedStories: [], keyChoices: [],
  };

  if (sws.completedStories) {
    const completed = Object.keys(sws.completedStories);
    gameState.worldState.memory.completedStories = completed;
  }

  if (sws.globalEventsTriggered) {
    sws.globalEventsTriggered.forEach(evId => {
      if (!gameState.worldState.memory.events.includes(evId)) {
        gameState.worldState.memory.events.push(evId);
      }
    });
  }

  if (sws.deadNpcs) {
    sws.deadNpcs.forEach(npcId => {
      if (!gameState.worldState.memory.deadNpcs.includes(npcId)) {
        gameState.worldState.memory.deadNpcs.push(npcId);
      }
    });
  }
}

export { SWS_KEY };
