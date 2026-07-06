// ═══════════════════════════════════════════════════════════
// DATOS DE MISIONES
// ═══════════════════════════════════════════════════════════
//
// Plantillas de misiones para UMBRAL.
// Cada misión tiene un objetivo, recompensas y condiciones.
// Las misiones se generan desde questController.js usando estas plantillas.
// ═══════════════════════════════════════════════════════════

/**
 * Tipos de misión y sus objetivos.
 */
export const QUEST_TYPES = {
  hunt: {
    id: 'hunt',
    label: 'Caza',
    icon: '🏹',
    desc: 'Elimina una cantidad de bestias específicas.',
    objectiveKey: 'kills',
  },
  gather: {
    id: 'gather',
    label: 'Recolección',
    icon: '🌿',
    desc: 'Recolecta materiales específicos.',
    objectiveKey: 'items',
  },
  escort: {
    id: 'escort',
    label: 'Escolta',
    icon: '🛡️',
    desc: 'Acompaña a un NPC hasta una zona segura.',
    objectiveKey: 'escorts',
  },
  explore: {
    id: 'explore',
    label: 'Exploración',
    icon: '🗺️',
    desc: 'Visita zonas específicas o explora ruinas.',
    objectiveKey: 'zones',
  },
  investigate: {
    id: 'investigate',
    label: 'Investigación',
    icon: '🔍',
    desc: 'Acumula pistas sobre un misterio.',
    objectiveKey: 'clues',
  },
  bounty: {
    id: 'bounty',
    label: 'Recompensa',
    icon: '💰',
    desc: 'Elimina a un objetivo peligroso.',
    objectiveKey: 'targets',
  },
};

/**
 * Plantillas de misiones por zona/tipo.
 */
export const QUEST_TEMPLATES = {
  // ── Caza ──
  caza_lobos: {
    id: 'caza_lobos',
    type: 'hunt',
    title: 'Colmillos en el bosque',
    desc: 'Los lobos están atacando viajeros cerca del pueblo. Elimina a varios para reducir la amenaza.',
    target: { enemyName: 'Lobo hambriento', count: 3 },
    rewards: { gold: 80, xp: 40, reputation: 5 },
    giver: 'Alguacil del pueblo',
    factionId: 'gremio_aventureros',
  },
  caza_jabali: {
    id: 'caza_jabali',
    type: 'hunt',
    title: 'Jabalíes en los campos',
    desc: 'Los jabalíes destrozan las cosechas. Se necesita alguien que los detenga.',
    target: { enemyName: 'Jabalí', count: 2 },
    rewards: { gold: 60, xp: 30 },
    giver: 'Granjero local',
    factionId: 'comerciantes_libres',
  },

  // ── Recolección ──
  hierbas_sacerdote: {
    id: 'hierbas_sacerdote',
    type: 'gather',
    title: 'Hierbas para el templo',
    desc: 'El sacerdote necesita hierbas silvestres para preparar remedios.',
    target: { itemId: 'hierba_silvestre', count: 5 },
    rewards: { gold: 50, xp: 25, reputation: 3 },
    giver: 'Sacerdote del templo',
    factionId: 'templos_aeturnis',
  },
  mineral_herrero: {
    id: 'mineral_herrero',
    type: 'gather',
    title: 'Mineral para la forja',
    desc: 'El herrero se quedó sin mineral de hierro. Tráele suficiente.',
    target: { itemId: 'mineral_hierro', count: 4 },
    rewards: { gold: 70, xp: 30 },
    giver: 'Herrero del pueblo',
    factionId: 'gremio_aventureros',
  },

  // ── Exploración ──
  explorar_ruinas: {
    id: 'explorar_ruinas',
    type: 'explore',
    title: 'Secretos bajo las piedras',
    desc: 'Explora las ruinas cercanas y reporta lo que encuentres.',
    target: { zoneType: 'ruins', count: 2 },
    rewards: { gold: 100, xp: 60 },
    giver: 'Erudito viajero',
    factionId: 'eruditos_vaelith',
  },
  mapear_bosque: {
    id: 'mapear_bosque',
    type: 'explore',
    title: 'Cartografía del bosque',
    desc: 'Visita varias zonas del bosque para completar un mapa.',
    target: { zoneType: 'wild', count: 3 },
    rewards: { gold: 90, xp: 50 },
    giver: 'Cartógrafo del gremio',
    factionId: 'gremio_aventureros',
  },

  // ── Investigación ──
  investigar_ecos: {
    id: 'investigar_ecos',
    type: 'investigate',
    title: 'Ecos del pasado',
    desc: 'Recopila pistas sobre los invocados anteriores en Vaelith.',
    target: { clueType: 'eco', count: 3 },
    rewards: { gold: 120, xp: 70, reputation: 10 },
    giver: 'Archivera del gremio',
    factionId: 'eruditos_vaelith',
  },

  // ── Recompensas ──
  recompensa_alfa: {
    id: 'recompensa_alfa',
    type: 'bounty',
    title: 'La cabeza del alfa',
    desc: 'Vientogris está sembrando el terror. Alguien debe acabar con él.',
    target: { enemyName: 'Vientogris', count: 1 },
    rewards: { gold: 300, xp: 150, reputation: 15 },
    giver: 'Capitán de la guardia',
    factionId: 'corona_aldenmoor',
  },
};

/**
 * Devuelve una plantilla por id.
 * @param {string} templateId
 * @returns {object|undefined}
 */
export function getQuestTemplate(templateId) {
  return QUEST_TEMPLATES[templateId];
}

/**
 * Devuelve todas las plantillas disponibles para el nivel del jugador.
 * @param {number} playerLevel
 * @returns {object[]}
 */
export function getAvailableTemplates(playerLevel = 1) {
  return Object.values(QUEST_TEMPLATES).filter(q => {
    const levelReq = q.levelReq || 1;
    return playerLevel >= levelReq;
  });
}

/**
 * Devuelve plantillas por tipo.
 * @param {string} type
 * @returns {object[]}
 */
export function getTemplatesByType(type) {
  return Object.values(QUEST_TEMPLATES).filter(q => q.type === type);
}
