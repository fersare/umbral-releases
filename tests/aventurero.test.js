// ═══════════════════════════════════════════════════════════
// TESTS — Aventurero Desde Cero (Fase 8B)
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, resetGameState } from '../src/state.js';
import { STORIES_DATA } from '../src/data/stories.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';
import { AVENTURERO_NPCS, getAventureroNpc } from '../src/data/aventureroNpcs.js';
import {
  GUILD_RANKS,
  getCurrentRankIndex,
  getUnlockedZones,
  addGuildRankPoints,
  tryPromote,
  getGuildRankSummary,
} from '../src/systems/guildRankSystem.js';
import { generateDuel, resolveDuel, startTournament, resolveTournamentRound } from '../src/systems/coliseumSystem.js';
import { initAventureroStory } from '../src/controllers/aventureroController.js';

describe('Aventurero Desde Cero', () => {
  test('ciclo narrativo válido', () => {
    const errors = validateStoryCycle(STORIES_DATA.aventurero);
    expect(errors.length).toBe(0);
    expect(STORIES_DATA.aventurero.startZone).toBe('miredan');
  });

  test('NPCs definidos', () => {
    expect(AVENTURERO_NPCS.length >= 8).toBe(true);
    expect(!!getAventureroNpc('Lira')).toBe(true);
    expect(!!getAventureroNpc('Cedric')).toBe(true);
    expect(!!getAventureroNpc('Elara')).toBe(true);
  });

  test('inicialización de historia', () => {
    resetGameState({ storyId: 'aventurero', playerName: 'Test', playerClass: 'guerrero' });
    initAventureroStory();
    expect(G.storyId).toBe('aventurero');
    expect(G.guildRank).toBe('F');
    expect(G.guildRankPoints).toBe(0);
    expect(G.npcs.length >= AVENTURERO_NPCS.length).toBe(true);
    expect(!!G.npcs.find(n => n.name === 'Lira')).toBe(true);
    expect(G.quests.main).not.toBe(null);
    expect(G.quests.main.templateId).toBe('aventurero_primera_mision');
  });

  test('sistema de rangos', () => {
    expect(getCurrentRankIndex()).toBe(0);
    const unlockedStart = getUnlockedZones();
    expect(unlockedStart.includes('miredan')).toBe(true);

    const r1 = addGuildRankPoints(100, 'test');
    expect(r1.rankUp === true && G.guildRank === 'E').toBe(true);
    expect(getUnlockedZones().includes('colina_lobos')).toBe(true);

    G.level = 10;
    G.guildRankPoints = GUILD_RANKS.find(r => r.id === 'D').minPoints;
    const r2 = addGuildRankPoints(0, 'test');
    expect(r2.pendingExam === true).toBe(true);
    expect(G.guildRank).toBe('E');
    const promoD = tryPromote({ examPassed: true });
    expect(promoD.ok === true && G.guildRank === 'D').toBe(true);

    const summary = getGuildRankSummary();
    expect(summary.rank).toBe('D');
    expect(summary.nextRank).toBe('C');
  });

  test('coliseo', () => {
    const duel = generateDuel('D');
    expect(duel.ok === true && !!duel.opponent).toBe(true);
    expect(typeof duel.opponent.level === 'number').toBe(true);

    const result = resolveDuel(duel.opponent);
    expect(result.ok === true && typeof result.won === 'boolean').toBe(true);

    const tourney = startTournament('C');
    expect(tourney.ok === true && tourney.tournament.opponents.length === 3).toBe(true);
    let rounds = 0;
    while (rounds < 4 && G.coliseumRecord.currentTournament) {
      resolveTournamentRound();
      rounds++;
    }
    expect(G.coliseumRecord.currentTournament === null).toBe(true);
  });
});
