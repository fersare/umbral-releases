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

  // ── Dios Roto ──
  investigar_dios: {
    id: 'investigar_dios',
    type: 'investigate',
    title: 'Fragmentos de lo que fuiste',
    desc: 'Recupera pistas sobre tu caída y tu identidad divina en Aeturnis.',
    target: { clueType: 'divine_fragment', count: 3 },
    rewards: { gold: 200, xp: 100, reputation: 10 },
    giver: 'Hermana Cael',
    factionId: 'justicieros_dios',
  },

  // ── Cicatriz ──
  investigar_cicatrices: {
    id: 'investigar_cicatrices',
    type: 'investigate',
    title: 'Lectura de la Primera Marca',
    desc: 'Descubre quién te marcó y por qué tu cicatriz permite que resucites.',
    target: { clueType: 'scar', count: 3 },
    rewards: { gold: 150, xp: 80, reputation: 10 },
    giver: 'Anciano Lector',
    factionId: 'comerciantes_libres',
  },

  // ── La Maldición Heredada ──
  romper_maldicion: {
    id: 'romper_maldicion',
    type: 'investigate',
    title: 'Romper la cadena',
    desc: 'Encuentra la fuente original de la maldición ancestral antes de que te consuma.',
    target: { clueType: 'curse_source', count: 3 },
    rewards: { gold: 250, xp: 120, reputation: 15 },
    giver: 'Sirviente Traicionado',
    factionId: 'aliados_sombra',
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

  // ═══════════════════════════════════════════════════════════
  // AVENTURERO DESDE CERO — Misiones por rango
  // ═══════════════════════════════════════════════════════════
  aventurero_primera_mision: {
    id: 'aventurero_primera_mision',
    type: 'hunt',
    title: 'Ratas del sótano de Gorvan',
    desc: 'El herrero Gorvan necesita a alguien que limpie su sótano. Es una misión de rango F, pero todo ascenso empieza así.',
    target: { enemyName: 'Rata gigante', count: 5 },
    rewards: { gold: 20, xp: 30, reputation: 2 },
    giver: 'Gorvan',
    factionId: 'gremio_aventureros',
    rank: 'F',
  },
  aventurero_lobos_bosque: {
    id: 'aventurero_lobos_bosque',
    type: 'hunt',
    title: 'Colmillos en el Bosque de Vaeldor',
    desc: 'Los lobos están atacando viajeros cerca de Miredan. Elimina a varios para reducir la amenaza.',
    target: { enemyName: 'Lobo hambriento', count: 4 },
    rewards: { gold: 60, xp: 45, reputation: 3 },
    giver: 'Alguacil de Miredan',
    factionId: 'gremio_aventureros',
    rank: 'E',
  },
  aventurero_mineral_herrero: {
    id: 'aventurero_mineral_herrero',
    type: 'gather',
    title: 'Mineral para la forja',
    desc: 'Gorvan necesita mineral de hierro del Camino a Arethon para reponer existencias.',
    target: { itemId: 'mineral_hierro', count: 5 },
    rewards: { gold: 70, xp: 40, reputation: 3 },
    giver: 'Gorvan',
    factionId: 'gremio_aventureros',
    rank: 'D',
  },
  aventurero_cueva_orcos: {
    id: 'aventurero_cueva_orcos',
    type: 'bounty',
    title: 'Cabeza del jefe orco',
    desc: 'Un jefe orco ha reunido una banda en la Cueva de los Orcos. Solo aventureros de rango D o superior deberían intentarlo.',
    target: { enemyName: 'Jefe orco Grukk', count: 1 },
    rewards: { gold: 180, xp: 120, reputation: 8 },
    giver: 'Lira',
    factionId: 'gremio_aventureros',
    rank: 'D',
  },
  aventurero_caravana_arethon: {
    id: 'aventurero_caravana_arethon',
    type: 'escort',
    title: 'Escolta a Arethon',
    desc: 'Una caravana necesita protección en el camino a la capital. Los bandidos acechan.',
    target: { escorts: 1 },
    rewards: { gold: 120, xp: 80, reputation: 5 },
    giver: 'Capitán de caravanas',
    factionId: 'comerciantes_libres',
    rank: 'C',
  },
  aventurero_ruinas_veldrath: {
    id: 'aventurero_ruinas_veldrath',
    type: 'explore',
    title: 'Explorar las Ruinas Antiguas',
    desc: 'El Gremio necesita un informe de las Ruinas Antiguas. Lo que encuentres podría cambiar lo que se sabe del Muro.',
    target: { zoneType: 'dungeon', count: 1 },
    rewards: { gold: 250, xp: 180, reputation: 10 },
    giver: 'Seren',
    factionId: 'gremio_aventureros',
    rank: 'B',
  },
  aventurero_examen_ascenso: {
    id: 'aventurero_examen_ascenso',
    type: 'investigate',
    title: 'Examen de ascenso de gremio',
    desc: 'Demuestra tu valía ante los evaluadores del Gremio. Superar este examen es obligatorio para subir de rango.',
    target: { clueType: 'guild_exam', count: 3 },
    rewards: { gold: 0, xp: 200, reputation: 5 },
    giver: 'Cedric',
    factionId: 'gremio_aventureros',
    rank: 'B',
  },
  aventurero_desafio_coliseo: {
    id: 'aventurero_desafio_coliseo',
    type: 'bounty',
    title: 'Desafío en el Coliseo',
    desc: 'Un miembro de los Diez del Continente acepta enfrentarte. La fama —o la humillación— será inmediata.',
    target: { enemyName: 'Retador del Coliseo', count: 1 },
    rewards: { gold: 500, xp: 350, reputation: 15 },
    giver: 'Organizador del Coliseo',
    factionId: 'gremio_aventureros',
    rank: 'A',
  },
  aventurero_muro_norte: {
    id: 'aventurero_muro_norte',
    type: 'explore',
    title: 'Patrulla en el Muro',
    desc: 'El Guardián del Muro necesita voluntarios para una patrulla de alto riesgo.',
    target: { zoneType: 'wild', count: 1 },
    rewards: { gold: 800, xp: 600, reputation: 20 },
    giver: 'Guardián del Muro',
    factionId: 'corona_aldenmoor',
    rank: 'S',
  },

  investigar_grieta: {
    id: 'investigar_grieta',
    type: 'investigate',
    title: 'Ecos en la Grieta',
    desc: 'Has despertado en la Grieta Temporal. Descubre por qué el Héroe Tirano te reclama como su vaso y cómo funciona la carga del Umbral.',
    target: { clueType: 'umbral_echo', count: 3 },
    rewards: { gold: 100, xp: 60, reputation: 5 },
    giver: 'Tú mismo',
    factionId: 'rebeldes_tirano',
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
