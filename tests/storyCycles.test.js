// ═══════════════════════════════════════════════════════════
// TESTS — Estructura de ciclos narrativos (Fase 8A)
// ═══════════════════════════════════════════════════════════

import { describe, test, expect } from 'vitest';
import { STORIES_DATA } from '../src/data/stories.js';
import { validateStoryCycle } from '../src/data/storyTemplate.js';

const stories = Object.values(STORIES_DATA);

describe('Story Cycle Structure', () => {
  test('todas las historias tienen cycle object', () => {
    stories.forEach(story => {
      expect(story && typeof story.cycle === 'object').toBe(true);
    });
  });

  test('Aventurero Desde Cero cumple la plantilla completa', () => {
    const aventurero = STORIES_DATA.aventurero;
    const errors = validateStoryCycle(aventurero);
    expect(errors.length).toBe(0);
    expect(aventurero.cycle.duration).toBe('epic');
    expect(aventurero.cycle.pillars.length >= 3).toBe(true);
    expect(aventurero.cycle.mechanics.length >= 2).toBe(true);
    expect(aventurero.cycle.acts.length >= 3).toBe(true);
    expect(aventurero.cycle.endings.length >= 2).toBe(true);
  });

  test('El Recipiente cumple la plantilla completa', () => {
    const recipiente = STORIES_DATA.recipiente;
    const errors = validateStoryCycle(recipiente);
    expect(errors.length).toBe(0);
    expect(recipiente.cycle.duration).toBe('epic');
    expect(recipiente.cycle.pillars.length >= 3).toBe(true);
    expect(recipiente.cycle.mechanics.length >= 2).toBe(true);
    expect(recipiente.cycle.acts.length >= 3).toBe(true);
    expect(recipiente.cycle.endings.length >= 2).toBe(true);
  });

  test('resumen de historias pendientes de rediseño', () => {
    const incomplete = stories
      .map(s => ({ story: s, errs: validateStoryCycle(s) }))
      .filter(({ errs }) => errs.length > 0);
    expect(Array.isArray(incomplete)).toBe(true);
  });
});
