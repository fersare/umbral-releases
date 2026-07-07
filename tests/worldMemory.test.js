// ═══════════════════════════════════════════════════════════
// Tests de WorldMemoryController — Fase 6
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { G, createDefaultGameState, setGameState } from '../src/state.js';
import {
  initWorldMemory,
  recordWorldEvent,
  markZoneDestroyed,
  markNpcDead,
  markFactionStatus,
  markStoryCompleted,
  recordKeyChoice,
  getWorldMemory,
  getMemoryForStory,
  summarizeWorldMemory,
  GLOBAL_WORLD_EVENTS,
  triggerGlobalEvent,
  getGlobalMemory,
  summarizeGlobalMemory,
  getCrossStoryImpact,
} from '../src/controllers/worldMemoryController.js';

function resetState() {
  setGameState(createDefaultGameState());
}

describe('WorldMemoryController', () => {
  test('initWorldMemory', () => {
    resetState();
    delete G.worldState.memory;
    initWorldMemory();
    expect(G.worldState.memory).toBeTruthy();
    expect(Array.isArray(G.worldState.memory.events)).toBe(true);
  });

  test('recordEvent defaults', () => {
    resetState();
    G.storyId = 'umbral';
    const ev = recordWorldEvent({ type: 'test', title: 'Prueba', desc: 'desc' });
    expect(ev.storyId).toBe('umbral');
    expect(ev.global).toBe(false);
    expect(ev.day).toBe(1);
  });

  test('global flag preserved', () => {
    resetState();
    const ev = recordWorldEvent({ type: 'test', title: 'Global', global: true });
    expect(ev.global).toBe(true);
  });

  test('markZoneDestroyed', () => {
    resetState();
    markZoneDestroyed('bosque_norte', 'Quemado');
    const mem = getWorldMemory();
    expect(mem.destroyedZones.includes('bosque_norte')).toBe(true);
    expect(mem.events[mem.events.length - 1].type).toBe('zone_destroyed');
    markZoneDestroyed('bosque_norte');
    expect(mem.destroyedZones.length).toBe(1);
  });

  test('markNpcDead', () => {
    resetState();
    markNpcDead('Gorvan', 'umbral');
    const mem = getWorldMemory();
    expect(mem.deadNpcs.includes('Gorvan')).toBe(true);
    expect(mem.events[mem.events.length - 1].storyId).toBe('umbral');
  });

  test('markFactionStatus', () => {
    resetState();
    markFactionStatus('gremio', 'risen');
    markFactionStatus('secta_oscura', 'fallen');
    const mem = getWorldMemory();
    expect(mem.risenFactions.includes('gremio')).toBe(true);
    expect(mem.fallenFactions.includes('secta_oscura')).toBe(true);
  });

  test('markStoryCompleted', () => {
    resetState();
    markStoryCompleted('umbral', 'bueno');
    const mem = getWorldMemory();
    const found = mem.completedStories.find(s => s.storyId === 'umbral');
    expect(found).toBeTruthy();
    expect(found.ending).toBe('bueno');
  });

  test('recordKeyChoice', () => {
    resetState();
    recordKeyChoice({ id: 'k1', text: 'Traicionar al guardia', category: 'moral' });
    const mem = getWorldMemory();
    expect(mem.keyChoices.length).toBe(1);
    expect(mem.keyChoices[0].text).toBe('Traicionar al guardia');
  });

  test('getMemoryForStory filters by storyId', () => {
    resetState();
    G.storyId = 'eco';
    recordWorldEvent({ type: 'test', title: 'Eco event', storyId: 'eco' });
    recordWorldEvent({ type: 'test', title: 'Umbral event', storyId: 'umbral' });
    const eco = getMemoryForStory('eco');
    expect(eco.length).toBe(1);
    expect(eco[0].title).toBe('Eco event');
  });

  test('summarizeWorldMemory respects limit', () => {
    resetState();
    for (let i = 0; i < 12; i++) {
      recordWorldEvent({ type: 'test', title: `E${i}` });
    }
    const summary = summarizeWorldMemory(5);
    const lines = summary.split('\n');
    expect(lines.length).toBe(5);
  });

  test('validation rejects missing fields', () => {
    resetState();
    expect(() => recordWorldEvent({ title: 'Sin tipo' })).toThrow(/type es obligatorio/);
    expect(() => recordWorldEvent({ type: 'test' })).toThrow(/title es obligatorio/);
  });

  test('validation rejects wrong types', () => {
    resetState();
    expect(() => recordWorldEvent({ type: 123, title: 'Mal tipo' })).toThrow(/type debe ser un string/);
    expect(() => recordWorldEvent({ type: 'test', title: true })).toThrow(/title debe ser un string/);
    expect(() => markZoneDestroyed(null)).toThrow(/zoneId es obligatorio/);
    expect(() => markNpcDead(123)).toThrow(/npcName debe ser un string/);
    expect(() => markFactionStatus('gremio', 'unknown')).toThrow(/status debe ser/);
  });

  test('GLOBAL_WORLD_EVENTS registry', () => {
    expect(GLOBAL_WORLD_EVENTS.eco_awakened).toBeTruthy();
    expect(GLOBAL_WORLD_EVENTS.god_redeemed).toBeTruthy();
    expect(GLOBAL_WORLD_EVENTS.curse_sealed).toBeTruthy();
    expect(GLOBAL_WORLD_EVENTS.scar_war).toBeTruthy();
    expect(GLOBAL_WORLD_EVENTS.tyrant_rejected).toBeTruthy();
    expect(GLOBAL_WORLD_EVENTS.umbral_broken).toBeTruthy();
    expect(GLOBAL_WORLD_EVENTS.eco_awakened.condition).toBeTruthy();
  });

  test('triggerGlobalEvent', () => {
    resetState();
    const result = triggerGlobalEvent('god_redeemed', { storyId: 'dios_roto', ending: 'dios_roto_redencion' });
    expect(result.ok).toBe(true);
    expect(result.record).toBeTruthy();
    expect(result.record.global).toBe(true);
    expect(G.worldState.memory.globalEventsTriggered.includes('god_redeemed')).toBe(true);
    expect(getGlobalMemory().some(e => e.id === 'global_god_redeemed')).toBe(true);
  });

  test('triggerGlobalEvent avoids duplicates', () => {
    resetState();
    triggerGlobalEvent('curse_sealed', { storyId: 'maldicion', ending: 'maldicion_sellada' });
    const second = triggerGlobalEvent('curse_sealed', { storyId: 'maldicion', ending: 'maldicion_sellada' });
    expect(second.ok).toBe(false);
  });

  test('triggerGlobalEvent applies effects', () => {
    resetState();
    triggerGlobalEvent('god_redeemed', { storyId: 'dios_roto', ending: 'dios_roto_redencion' });
    const rep = G.reputation?.justicieros_dios ?? 0;
    const power = G.factionPower?.justicieros_dios ?? 50;
    expect(rep).toBe(15);
    expect(power).toBe(60);
  });

  test('triggerGlobalEvent condition mismatch', () => {
    resetState();
    const result = triggerGlobalEvent('god_redeemed', { storyId: 'eco', ending: 'dios_roto_redencion' });
    expect(result.ok).toBe(false);
  });

  test('summarizeGlobalMemory', () => {
    resetState();
    triggerGlobalEvent('umbral_broken', { storyId: 'recipiente', ending: 'recipiente_ruptura' });
    const summary = summarizeGlobalMemory(5);
    expect(summary.includes('Umbral Roto')).toBe(true);
  });

  test('getCrossStoryImpact', () => {
    resetState();
    triggerGlobalEvent('god_redeemed', { storyId: 'dios_roto', ending: 'dios_roto_redencion' });
    triggerGlobalEvent('curse_sealed', { storyId: 'maldicion', ending: 'maldicion_sellada' });
    const impact = getCrossStoryImpact('eco');
    expect(impact.includes('Redención Divina')).toBe(true);
    expect(impact.includes('Sello Viviente')).toBe(true);
  });

  test('getCrossStoryImpact empty', () => {
    resetState();
    const impact = getCrossStoryImpact('eco');
    expect(impact.includes('Ningún evento global')).toBe(true);
  });
});
