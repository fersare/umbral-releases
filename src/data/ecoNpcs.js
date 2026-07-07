// ═══════════════════════════════════════════════════════════
// NPCs DE ECO
// ═══════════════════════════════════════════════════════════
//
// Personajes del mundo de Vaelith y los seis Ecos del ciclo anterior.
// Los Ecos son memorias activas con personalidad propia.
// ═══════════════════════════════════════════════════════════

/**
 * Plantilla de NPCs de ECO.
 * @type {Array<object>}
 */
export const ECO_NPCS = [
  {
    name: 'Sacerdote Thalos',
    role: 'Guardián del Altar del Séptimo',
    location: 'altar_septimo',
    faction: 'eruditos_vaelith',
    affinity: 10,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'sacerdote-thalos',
    intro: 'Te invocó. Ahora no sabe si rezar por ti o contra ti.',
    tags: ['quest_giver', 'lore'],
  },
  {
    name: 'Archivista Miren',
    role: 'Erudita de los seis invocados',
    location: 'ciudad_vaelith',
    faction: 'eruditos_vaelith',
    affinity: 15,
    relation: 'ally',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'archivista-miren',
    intro: 'Lleva veinte años catalogando cómo fracasaron los héroes. Tú eres su séptima entrada.',
    tags: ['lore', 'quest_giver'],
  },
  {
    name: 'Mercader de Memorias',
    role: 'Traficante de ecos ajenos',
    location: 'mercado_sombras',
    faction: 'comerciantes_libres',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'mercador-memorias',
    intro: 'Compra y vende recuerdos como si fueran especias. Te mira como si supiera cuántos ecos caben en ti.',
    tags: ['merchant', 'quest_giver'],
  },
  {
    name: 'Eco de Kael',
    role: 'Primer invocado — guerrero',
    location: 'ruinas_kael',
    faction: 'invocados',
    affinity: 20,
    relation: 'ally',
    recruitStage: 'known',
    status: 'echo',
    avatarSeed: 'eco-kael',
    intro: 'Todo lo sacrificó por Vaelith. Ahora solo quiere que alguien no repita su error.',
    tags: ['echo', 'combat'],
  },
  {
    name: 'Eco de Lira',
    role: 'Segunda invocada — maga',
    location: 'torre_lira',
    faction: 'invocados',
    affinity: 10,
    relation: 'ally',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-lira',
    intro: 'Reescribió las leyes de la magia y nadie pronunció su nombre después.',
    tags: ['echo', 'magic'],
  },
  {
    name: 'Eco de Sael',
    role: 'Tercer invocado — niño',
    location: 'espejo_sael',
    faction: 'invocados',
    affinity: 25,
    relation: 'ally',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-sael',
    intro: 'Nunca quiso ser héroe. Su miedo es el más antiguo de todos.',
    tags: ['echo'],
  },
  {
    name: 'Eco de Vorn',
    role: 'Cuarto invocado — traicionado',
    location: 'abismo_vorn',
    faction: 'invocados',
    affinity: -10,
    relation: 'hostile',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-vorn',
    intro: 'Su rabia abrió una grieta en el mundo. Todavía arde.',
    tags: ['echo', 'hostile'],
  },
  {
    name: 'Eco de Sera',
    role: 'Quinta invocada — diplomática',
    location: 'cima_sera',
    faction: 'invocados',
    affinity: 15,
    relation: 'ally',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-sera',
    intro: 'Construyó paz con sus propias manos. Fue consumida por el silencio que impuso.',
    tags: ['echo', 'diplomacy'],
  },
  {
    name: 'Eco del Sexto',
    role: 'Sexto invocado — espejo del jugador',
    location: 'camara_sexto',
    faction: 'invocados',
    affinity: 0,
    relation: 'nemesis',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-sexto',
    intro: 'Te conoce antes de que tú te conozcas. Eso le da ventaja.',
    tags: ['echo', 'nemesis'],
  },
];

/**
 * Devuelve un NPC por nombre.
 * @param {string} name
 * @returns {object|undefined}
 */
export function getEcoNpcByName(name) {
  return ECO_NPCS.find((n) => n.name === name);
}
