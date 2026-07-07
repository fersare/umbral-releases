// ═══════════════════════════════════════════════════════════
// PLANTILLA DE CICLO NARRATIVO PARA HISTORIAS DE UMBRAL
// ═══════════════════════════════════════════════════════════
//
// Toda historia del mundo Umbral debe definir su estructura de ciclo
// siguiendo esta plantilla. Los campos son contractuales: el director
// narrativo y los sistemas de progresión los leerán para adaptar
// misiones, eventos mundiales y consecuencias.
//
// Ver: DESIGN.md > Fase 8 — Rediseño de historias.
// ═══════════════════════════════════════════════════════════

/**
 * Duraciones objetivo permitidas para una historia.
 * @type {Record<string, {label:string, hoursMin:number, hoursMax:number, description:string}>}
 */
export const STORY_DURATIONS = {
  short: {
    label: 'Corta',
    hoursMin: 3,
    hoursMax: 6,
    description: 'Arco cerrado que se puede completar en una o dos sesiones. Pocos actos y un giro central.',
  },
  medium: {
    label: 'Media',
    hoursMin: 8,
    hoursMax: 15,
    description: 'Historia con actos definidos, múltiples zonas y al menos dos giros narrativos.',
  },
  epic: {
    label: 'Épica',
    hoursMin: 20,
    hoursMax: 40,
    description: 'Saga larga con sistemas propios, progresión por etapas y varios finales posibles.',
  },
};

/**
 * Plantilla vacía de ciclo narrativo.
 *
 * @type {{
 *   duration: string|null,
 *   pillars: Array<{id:string, text:string, nonNegotiable:boolean}>,
 *   mechanics: Array<{id:string, name:string, description:string, systems:string[]}>,
 *   acts: Array<{
 *     order: number,
 *     name: string,
 *     objective: string,
 *     keyZones: string[],
 *     keyNpcs: string[],
 *     twists: Array<{id:string, description:string, consequenceType:string}>,
 *     milestones: Array<{id:string, description:string}>,
 *     mainQuest: {id:string, name:string, description:string, rank:string|null}
 *   }>,
 *   endings: Array<{id:string, name:string, description:string, condition:string, type:string, worldMemoryTag:string|null}>,
 *   factions: string[],
 *   worldMemoryHooks: string[]
 * }}
 */
export const STORY_CYCLE_TEMPLATE = {
  duration: null,
  pillars: [],
  mechanics: [],
  acts: [],
  endings: [],
  factions: [],
  worldMemoryHooks: [],
};

/**
 * Tipos de final reconocidos por el sistema.
 */
export const ENDING_TYPES = ['good', 'bad', 'bittersweet', 'secret', 'neutral'];

/**
 * Rellenar los campos de ciclo que falten con los valores por defecto.
 * No sobrescribe valores ya definidos.
 *
 * @param {object} story
 * @returns {object} la misma historia con `cycle` garantizado
 */
export function applyTemplateDefaults(story) {
  if (!story || typeof story !== 'object') return story;

  const base = { ...STORY_CYCLE_TEMPLATE };
  story.cycle = story.cycle && typeof story.cycle === 'object'
    ? { ...base, ...story.cycle }
    : base;

  // Asegurar arrays en cada acto.
  story.cycle.acts = (story.cycle.acts || []).map(act => ({
    order: 0,
    name: '',
    objective: '',
    keyZones: [],
    keyNpcs: [],
    twists: [],
    milestones: [],
    mainQuest: { id: '', name: '', description: '', rank: null },
    ...act,
  }));

  return story;
}

/**
 * Validar que una historia cumple los mínimos de la plantilla de ciclo.
 * Devuelve un array de errores descriptivos (vacío si es válida).
 *
 * @param {object} story
 * @returns {string[]}
 */
export function validateStoryCycle(story) {
  const errors = [];
  if (!story || typeof story !== 'object') {
    errors.push('La historia no es un objeto válido.');
    return errors;
  }

  const id = story.id || '(sin id)';
  const cycle = story.cycle;

  if (!cycle || typeof cycle !== 'object') {
    errors.push(`[${id}] Falta el campo 'cycle'.`);
    return errors;
  }

  if (!cycle.duration) {
    errors.push(`[${id}] 'cycle.duration' no está definido (short|medium|epic).`);
  } else if (!STORY_DURATIONS[cycle.duration]) {
    errors.push(`[${id}] 'cycle.duration' tiene valor inválido: ${cycle.duration}.`);
  }

  if (!Array.isArray(cycle.pillars) || cycle.pillars.length === 0) {
    errors.push(`[${id}] Debe tener al menos un pilar en 'cycle.pillars'.`);
  } else {
    cycle.pillars.forEach((p, i) => {
      if (!p.text || typeof p.text !== 'string') {
        errors.push(`[${id}] cycle.pillars[${i}] debe tener 'text'.`);
      }
    });
  }

  if (!Array.isArray(cycle.mechanics) || cycle.mechanics.length === 0) {
    errors.push(`[${id}] Debe tener al menos una mecánica propia en 'cycle.mechanics'.`);
  } else {
    cycle.mechanics.forEach((m, i) => {
      if (!m.id || !m.name || !m.description) {
        errors.push(`[${id}] cycle.mechanics[${i}] debe tener id, name y description.`);
      }
    });
  }

  if (!Array.isArray(cycle.acts) || cycle.acts.length === 0) {
    errors.push(`[${id}] Debe tener al menos un acto en 'cycle.acts'.`);
  } else {
    cycle.acts.forEach((act, i) => {
      if (!act.name) errors.push(`[${id}] cycle.acts[${i}] sin 'name'.`);
      if (!act.objective) errors.push(`[${id}] cycle.acts[${i}] sin 'objective'.`);
      if (!Array.isArray(act.keyZones) || act.keyZones.length === 0) {
        errors.push(`[${id}] cycle.acts[${i}] debe listar 'keyZones'.`);
      }
      if (!Array.isArray(act.keyNpcs)) {
        errors.push(`[${id}] cycle.acts[${i}] 'keyNpcs' debe ser un array.`);
      }
      if (!Array.isArray(act.twists) || act.twists.length === 0) {
        errors.push(`[${id}] cycle.acts[${i}] debe tener al menos un giro ('twists').`);
      }
    });
  }

  if (!Array.isArray(cycle.endings) || cycle.endings.length === 0) {
    errors.push(`[${id}] Debe definir al menos un final posible en 'cycle.endings'.`);
  } else {
    cycle.endings.forEach((e, i) => {
      if (!e.id || !e.name || !e.condition || !e.type) {
        errors.push(`[${id}] cycle.endings[${i}] debe tener id, name, condition y type.`);
      }
      if (e.type && !ENDING_TYPES.includes(e.type)) {
        errors.push(`[${id}] cycle.endings[${i}] tiene type inválido: ${e.type}.`);
      }
    });
  }

  if (!Array.isArray(cycle.factions)) {
    errors.push(`[${id}] 'cycle.factions' debe ser un array.`);
  }

  if (!Array.isArray(cycle.worldMemoryHooks)) {
    errors.push(`[${id}] 'cycle.worldMemoryHooks' debe ser un array.`);
  }

  return errors;
}

/**
 * Etiqueta legible de una duración.
 *
 * @param {string} duration
 * @returns {string}
 */
export function getDurationLabel(duration) {
  return STORY_DURATIONS[duration]?.label || duration || 'Sin definir';
}

/**
 * Verifica si un texto contradice alguno de los pilares inamovibles de la historia.
 * Útil para validar salidas de la IA o contenido generado proceduralmente.
 *
 * @param {object} story
 * @param {string} text
 * @returns {string[]}
 */
export function checkPillarViolations(story, text) {
  if (!story?.cycle?.pillars || !text) return [];
  const lowered = text.toLowerCase();
  return story.cycle.pillars
    .filter(p => p.nonNegotiable && p.text && lowered.includes(p.text.toLowerCase()))
    .map(p => p.text);
}
