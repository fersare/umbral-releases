// ═══════════════════════════════════════════════════════════
// AI RESPONSE SCHEMA — UMBRAL 2.0
// ═══════════════════════════════════════════════════════════
//
// Esquema de validación para las respuestas estructuradas de la IA.
// Se valida después del parseo/reparación de JSON. Si la respuesta no
// cumple el esquema, se rechaza y se intenta recuperar la narración.
//
// El esquema está basado en el contrato definido en buildSystemPrompt.
// ═══════════════════════════════════════════════════════════

/**
 * Tipos primitivos soportados.
 * @typedef {'string'|'number'|'boolean'|'object'|'array'|'null'|'any'} SchemaType
 */

/**
 * @typedef {Object} FieldSchema
 * @property {SchemaType|SchemaType[]} type
 * @property {boolean} [required] — si este campo es obligatorio en su nivel
 * @property {*[]} [enum]
 * @property {FieldSchema} [items] — para arrays
 * @property {Object.<string, FieldSchema>} [properties] — para objetos
 * @property {string[]} [requiredProps] — propiedades requeridas dentro de un objeto
 */

/**
 * Esquema de respuesta de la IA.
 * @type {Object.<string, FieldSchema>}
 */
export const AI_RESPONSE_SCHEMA = {
  // ── CAMPOS OBLIGATORIOS ──
  narration: { type: 'string', required: true },

  // ── CAMPOS OPCIONALES DE IDENTIFICACIÓN ──
  scene: { type: 'string' },
  chapter_name: { type: ['string', 'null'] },
  type: { type: 'string', enum: ['story', 'combat_start', 'combat_end', 'discovery', 'dramatic'] },

  // ── RAZONAMIENTO OCULTO DE LA IA (Fase 3) ──
  reasoning: { type: ['string', 'null'] },

  // ── CAMPOS NUMÉRICOS DE ESTADO ──
  hpChange: { type: 'number' },
  mpChange: { type: 'number' },
  xpGain: { type: 'number' },
  goldChange: { type: 'number' },
  moralityShift: { type: 'number' },
  tensionShift: { type: 'number' },

  // ── ESTADOS Y EFECTOS ──
  removeStatus: { type: 'array', items: { type: 'string' } },
  addStatus: { type: 'array', items: { type: 'string' } },

  // ── COMBATE ──
  combat: {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string', required: true },
      avatar: { type: 'string', required: true },
      title: { type: 'string', required: true },
      hp: { type: 'number', required: true },
      maxHp: { type: 'number', required: true },
      atk: { type: 'number', required: true },
      pattern: { type: 'string', enum: ['default', 'aggressive', 'defensive', 'mage', 'boss', 'fire', 'ice', 'dark', 'holy', 'beast'] },
    },
    requiredProps: ['name', 'avatar', 'title', 'hp', 'maxHp', 'atk'],
  },

  // ── ACCIONES ──
  quickActions: { type: 'array', items: { type: 'string' } },

  // ── SISTEMA Y MENSAJES ──
  systemMessage: { type: ['string', 'null'] },

  // ── NPCs ──
  npcMet: {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string', required: true },
      avatar: { type: 'string' },
      role: { type: 'string' },
      relation: { type: 'string' },
      relationChange: { type: 'number' },
      mood: { type: 'string', enum: ['feliz', 'triste', 'enojado', 'asustado', 'desconfiado', 'agradecido', 'herido', 'neutro', 'enamorado', 'desesperado', 'resignado'] },
      status: { type: 'string', enum: ['alive', 'dead', 'missing'] },
      location: { type: ['string', 'null'] },
      lastInteraction: { type: ['string', 'null'] },
    },
    requiredProps: ['name'],
  },

  // ── DECISIONES Y FLAGS ──
  keyChoice: {
    type: ['object', 'null'],
    properties: {
      text: { type: 'string', required: true },
      consequence: { type: 'string', required: true },
    },
    requiredProps: ['text', 'consequence'],
  },

  worldFlag: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      label: { type: 'string', required: true },
      icon: { type: 'string' },
      value: { type: 'string', enum: ['light', 'dark', 'neutral'] },
      category: { type: 'string', enum: ['decision', 'relacion', 'mundo', 'secreto'] },
    },
    requiredProps: ['id', 'label'],
  },

  resolveFlag: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      desc: { type: 'string', required: true },
    },
    requiredProps: ['id', 'desc'],
  },

  // ── OBJETOS Y EQUIPAMIENTO ──
  newItem: {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string', required: true },
      icon: { type: 'string', required: true },
      desc: { type: 'string', required: true },
    },
    requiredProps: ['name', 'icon', 'desc'],
  },

  equipItem: {
    type: ['object', 'null'],
    properties: {
      slot: { type: 'string', enum: ['weapon', 'armor', 'accessory'], required: true },
      name: { type: 'string', required: true },
      icon: { type: 'string', required: true },
      stat: { type: 'string', enum: ['str', 'mag', 'agi', 'vit'], required: true },
      bonus: { type: 'number', required: true },
      quality: { type: 'string', enum: ['common', 'rare', 'epic', 'legendary'] },
      desc: { type: 'string' },
      effect: {
        type: ['object', 'null'],
        properties: {
          type: { type: 'string', enum: ['crit', 'mp_regen', 'hp_regen', 'damage_reduction', 'xp_bonus'] },
          value: { type: 'number' },
        },
      },
    },
    requiredProps: ['slot', 'name', 'icon', 'stat', 'bonus'],
  },

  newConsumable: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      name: { type: 'string', required: true },
      icon: { type: 'string', required: true },
      effect: { type: 'string', enum: ['heal', 'mp', 'bomb', 'antidote'], required: true },
      value: { type: 'number', required: true },
      qty: { type: 'number' },
    },
    requiredProps: ['id', 'name', 'icon', 'effect', 'value'],
  },

  // ── HABILIDADES Y TRANSFORMACIONES ──
  newSkill: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      name: { type: 'string', required: true },
      icon: { type: 'string', required: true },
      mp: { type: 'number', required: true },
      type: { type: 'string', required: true },
      power: { type: 'number', required: true },
      effect: { type: 'string' },
      world: { type: 'string' },
    },
    requiredProps: ['id', 'name', 'icon', 'mp', 'type', 'power'],
  },

  newTransformation: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      name: { type: 'string', required: true },
      icon: { type: 'string', required: true },
      desc: { type: 'string', required: true },
      strBonus: { type: 'number' },
      magBonus: { type: 'number' },
      agiBonus: { type: 'number' },
      vitBonus: { type: 'number' },
      hpBonus: { type: 'number' },
      mpBonus: { type: 'number' },
    },
    requiredProps: ['id', 'name', 'icon', 'desc'],
  },

  // ── ZONA Y TIEMPO ──
  newZone: { type: ['string', 'null'] },
  timeAdvance: { type: 'boolean' },
  time_skip: { type: ['string', 'null'] },

  // ── ROMANCE Y FAMILIA ──
  romanceUpdate: {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string', required: true },
      avatar: { type: 'string' },
      affectionChange: { type: 'number' },
      milestone: { type: 'string' },
      petName: { type: 'string' },
      married: { type: 'boolean' },
    },
    requiredProps: ['name'],
  },

  newChild: {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string', required: true },
      avatar: { type: 'string', required: true },
      role: { type: 'string', enum: ['hijo', 'hija'], required: true },
      age: { type: 'number', required: true },
      trait: { type: 'string', required: true },
    },
    requiredProps: ['name', 'avatar', 'role', 'age', 'trait'],
  },

  // ── ECO ──
  ecoAwaken: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', enum: ['kael', 'lira', 'sael', 'vorn', 'sera', 'sexto'], required: true },
      name: { type: 'string', required: true },
      icon: { type: 'string', required: true },
      trauma: { type: 'string', required: true },
      abilityName: { type: 'string', required: true },
      color: { type: 'string', required: true },
    },
    requiredProps: ['id', 'name', 'icon', 'trauma', 'abilityName', 'color'],
  },

  ecoInterference: {
    type: ['object', 'null'],
    properties: {
      ecoName: { type: 'string', required: true },
      description: { type: 'string', required: true },
    },
    requiredProps: ['ecoName', 'description'],
  },

  // ── DIOS ROTO ──
  divineFragment: {
    type: ['object', 'null'],
    properties: {
      name: { type: 'string', required: true },
      memory: { type: 'string', required: true },
    },
    requiredProps: ['name', 'memory'],
  },

  divineBurst: {
    type: ['object', 'null'],
    properties: {
      description: { type: 'string', required: true },
      stabilityGain: { type: 'number' },
    },
    requiredProps: ['description'],
  },

  // ── ARCO NARRATIVO ──
  actAdvance: { type: 'boolean' },
  loomingThreat: { type: ['string', 'null'] },
  pendingTwist: { type: ['boolean', 'null'] },

  // ── MOMENTOS DE TENSIÓN (Fase 3B) ──
  tensionMoment: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      title: { type: 'string', required: true },
      description: { type: 'string', required: true },
      choices: {
        type: 'array',
        required: true,
        items: {
          type: 'object',
          properties: {
            id: { type: 'string', required: true },
            text: { type: 'string', required: true },
            consequencePreview: { type: 'string' },
            cost: {
              type: ['object', 'null'],
              properties: {
                hp: { type: 'number' },
                mp: { type: 'number' },
                gold: { type: 'number' },
                morality: { type: 'number' },
                timeHours: { type: 'number' },
                itemId: { type: 'string' },
              },
            },
            skillCheck: {
              type: ['object', 'null'],
              properties: {
                attribute: { type: 'string', enum: ['str', 'mag', 'agi', 'vit', 'cha'], required: true },
                difficulty: { type: 'number', required: true },
              },
            },
          },
          requiredProps: ['id', 'text'],
        },
      },
    },
    requiredProps: ['id', 'title', 'description', 'choices'],
  },

  // ── IA DIRECTORA: MISIONES SECUNDARIAS (Fase 3C) ──
  directorQuest: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      title: { type: 'string', required: true },
      hook: { type: 'string', required: true },
      type: { type: 'string', enum: ['hunt','gather','escort','explore','investigate','bounty','custom'], required: true },
      targetDesc: { type: 'string' },
      targetZone: { type: ['string', 'null'] },
      targetNPC: { type: ['string', 'null'] },
      suggestedSteps: { type: 'array', items: { type: 'string' } },
      urgency: { type: 'string', enum: ['baja','media','alta','urgente'] },
      rewardPreview: { type: 'string' },
      conditionDescription: { type: 'string' },
    },
    requiredProps: ['id', 'title', 'hook', 'type'],
  },

  // ── MOTOR DE CONSECUENCIAS (Fase 3C) ──
  consequences: {
    type: ['array', 'null'],
    items: {
      type: 'object',
      properties: {
        type: { type: 'string', enum: ['reputation','zone','npc','flag','economy','relationship','world','custom'], required: true },
        target: { type: ['string', 'null'] },
        delta: { type: 'number' },
        value: { type: ['string', 'boolean', 'number', 'null'] },
        reason: { type: 'string' },
      },
      requiredProps: ['type', 'target'],
    },
  },

  // ── ROMANCE ESTRUCTURADO: HITOS (Fase 3D) ──
  romanceMilestone: {
    type: ['object', 'null'],
    properties: {
      npcName: { type: 'string', required: true },
      avatar: { type: 'string' },
      stage: { type: 'string', required: true },
      milestone: { type: 'string', required: true },
      affectionChange: { type: 'number' },
      unlockedTopics: { type: 'array', items: { type: 'string' } },
      narration: { type: 'string' },
    },
    requiredProps: ['npcName', 'stage', 'milestone'],
  },

  // ── EVENTOS MUNDIALES / DE ZONA (Fase 4B) ──
  worldEvent: {
    type: ['object', 'null'],
    properties: {
      id: { type: 'string', required: true },
      name: { type: 'string', required: true },
      desc: { type: 'string', required: true },
      zoneId: { type: ['string', 'null'] },
      icon: { type: 'string' },
      expiresAfterDays: { type: 'number' },
    },
    requiredProps: ['id', 'name', 'desc'],
  },

  // ── MEMORIA EMOCIONAL ──
  anchorEvent: {
    type: ['object', 'null'],
    properties: {
      type: { type: 'string', enum: ['traicion', 'perdida', 'revelacion', 'victoria', 'promesa', 'encuentro', 'vinculo', 'culpa', 'miedo'], required: true },
      summary: { type: 'string', required: true },
      emotion: { type: 'string', enum: ['ira', 'culpa', 'esperanza', 'miedo', 'amor', 'incredulidad', 'determinacion', 'alivio', 'orgullo'], required: true },
      npc: { type: ['string', 'null'] },
    },
    requiredProps: ['type', 'summary', 'emotion'],
  },

  flashback: { type: ['string', 'null'] },
  dream: { type: ['string', 'null'] },
  vision: { type: ['string', 'null'] },
  revelation: { type: ['string', 'null'] },
  whisper: { type: ['string', 'null'] },

  // ── MEMORIA DEL MUNDO ──
  worldMemory: {
    type: ['array', 'null'],
    items: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['npc_dead', 'zone_destroyed', 'faction_risen', 'faction_fallen', 'story_completed', 'key_choice'],
          required: true,
        },
        npcName: { type: ['string', 'null'] },
        zoneId: { type: ['string', 'null'] },
        factionId: { type: ['string', 'null'] },
        storyId: { type: ['string', 'null'] },
        ending: { type: ['string', 'null'] },
        reason: { type: ['string', 'null'] },
        id: { type: ['string', 'null'] },
        text: { type: ['string', 'null'] },
        category: { type: ['string', 'null'] },
        global: { type: 'boolean' },
      },
      requiredProps: ['type'],
    },
  },

  // ── DIARIO ──
  journalEntry: { type: ['string', 'null'] },
};

/**
 * Valida un valor contra un esquema de campo.
 *
 * @param {*} value
 * @param {FieldSchema} schema
 * @param {string} path
 * @returns {string[]} lista de errores encontrados
 */
function validateValue(value, schema, path = 'root') {
  const errors = [];

  if (!schema) {
    return errors;
  }

  // Permitir null si el tipo lo incluye
  const allowedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
  const allowsNull = allowedTypes.includes('null');

  if (value === null || value === undefined) {
    if (schema.required) {
      errors.push(`${path}: campo requerido`);
    }
    return errors;
  }

  // Determinar tipo JS
  const jsType = Array.isArray(value) ? 'array' : typeof value;

  // Validar tipo primitivo
  const typeMatches = allowedTypes.some(t => {
    if (t === 'any') return true;
    if (t === 'array') return jsType === 'array';
    if (t === 'null') return value === null;
    return t === jsType;
  });

  if (!typeMatches) {
    errors.push(`${path}: tipo inválido. Esperado ${allowedTypes.join('|')}, recibido ${jsType}`);
    return errors;
  }

  // Validar enum
  if (schema.enum && !schema.enum.includes(value)) {
    errors.push(`${path}: valor "${value}" no permitido. Debe ser uno de: ${schema.enum.join(', ')}`);
  }

  // Validar array
  if (jsType === 'array' && schema.items) {
    value.forEach((item, idx) => {
      errors.push(...validateValue(item, schema.items, `${path}[${idx}]`));
    });
  }

  // Validar objeto
  if (jsType === 'object' && schema.properties) {
    // Validar propiedades requeridas del objeto
    if (schema.requiredProps) {
      for (const req of schema.requiredProps) {
        if (!(req in value) || value[req] === null || value[req] === undefined) {
          errors.push(`${path}.${req}: campo requerido`);
        }
      }
    }

    // Validar cada propiedad definida
    for (const [key, subSchema] of Object.entries(schema.properties)) {
      if (key in value) {
        errors.push(...validateValue(value[key], subSchema, `${path}.${key}`));
      }
    }
  }

  return errors;
}

/**
 * Valida un objeto completo contra AI_RESPONSE_SCHEMA.
 *
 * @param {object} data
 * @returns {{ok:boolean, errors:string[]}}
 */
export function validateAIResponse(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, errors: ['La respuesta no es un objeto JSON válido'] };
  }

  const errors = [];

  for (const [key, schema] of Object.entries(AI_RESPONSE_SCHEMA)) {
    if (key in data) {
      errors.push(...validateValue(data[key], schema, key));
    } else if (schema.required) {
      errors.push(`${key}: campo requerido`);
    }
  }

  // Advertir sobre campos desconocidos (no fallan la validación, pero se loguean)
  const knownKeys = new Set(Object.keys(AI_RESPONSE_SCHEMA));
  const unknownKeys = Object.keys(data).filter(k => !knownKeys.has(k));
  if (unknownKeys.length > 0) {
    console.warn('[aiSchema] Campos desconocidos en respuesta de IA:', unknownKeys.join(', '));
  }

  return { ok: errors.length === 0, errors };
}
