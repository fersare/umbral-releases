// ═══════════════════════════════════════════════════════════
// Tests de SaveSchema — Deuda técnica
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { createDefaultGameState, STATE_SCHEMA_VERSION } from '../src/state.js';
import { validateSave, getSaveSchema } from '../src/systems/saveSchema.js';

describe('SaveSchema', () => {
  test('valid save passes', () => {
    const state = createDefaultGameState();
    const result = validateSave(state);
    expect(result.ok).toBe(true);
    expect(result.schemaVersion).toBe(STATE_SCHEMA_VERSION);
  });

  test('missing meta fails', () => {
    const state = createDefaultGameState();
    delete state.meta;
    const result = validateSave(state);
    expect(result.ok).toBe(false);
    expect(result.errors.some(e => e.includes('meta'))).toBe(true);
  });

  test('wrong type fails', () => {
    const state = createDefaultGameState();
    state.gold = 'mucho';
    const result = validateSave(state);
    expect(result.ok).toBe(false);
    expect(result.errors.some(e => e.includes('gold'))).toBe(true);
  });

  test('outdated version fails', () => {
    const state = createDefaultGameState();
    state.meta.schemaVersion = 1;
    const result = validateSave(state);
    expect(result.ok).toBe(false);
    expect(result.errors.some(e => e.includes('schemaVersion'))).toBe(true);
  });

  test('schema export includes key fields', () => {
    const schema = getSaveSchema();
    expect(schema.fields.meta).toBeTruthy();
    expect(schema.fields.inventory2).toBeTruthy();
  });
});
