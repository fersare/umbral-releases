// ═══════════════════════════════════════════════════════════
// NPCs de LA MALDICIÓN HEREDADA
// ═══════════════════════════════════════════════════════════
//
// Personajes de Aldenmoor: la corte traicionera, el mercado
// negro, los aliados contra el rey y los ecos de la maldición.
// ═══════════════════════════════════════════════════════════

/**
 * Plantilla de NPCs de La Maldición Heredada.
 * @type {Array<object>}
 */
export const MALDICION_NPCS = [
  {
    name: 'Rey Aldric',
    role: 'Monarca de Aldenmoor',
    location: 'palacio_aldenmoor',
    faction: 'corona_aldenmoor',
    affinity: -50,
    relation: 'nemesis',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'rey-aldric',
    intro: 'Te sonrió mientras te condenaba. Ahora necesita que desaparezcas antes de que el reino se entere.',
    tags: ['nemesis', 'faction_leader'],
  },
  {
    name: 'Sirviente Traicionado',
    role: 'Espía de palacio',
    location: 'palacio_aldenmoor',
    faction: 'aliados_sombra',
    affinity: 15,
    relation: 'ally',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'sirviente-traicionado',
    intro: 'Te ayudó a escapar. No porque le importes, sino porque odia al rey más de lo que teme a la maldición.',
    tags: ['quest_giver', 'spy'],
  },
  {
    name: 'Curandera del Mercado Negro',
    role: 'Comerciante de alivios malditos',
    location: 'mercado_negro',
    faction: 'comerciantes_libres',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'curandera-mercado',
    intro: 'Puede darte días. Cada día tiene un precio que no siempre se paga en oro.',
    tags: ['merchant', 'quest_giver'],
  },
  {
    name: 'Líder de la Alianza de Sombra',
    role: 'Enemigo del rey',
    location: 'aliados_sombra',
    faction: 'aliados_sombra',
    affinity: 20,
    relation: 'ally',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'lider-sombra',
    intro: 'Quiere que vivas porque tu supervivencia avergüenza a la corona. No confundas eso con amistad.',
    tags: ['faction_leader', 'quest_giver'],
  },
  {
    name: 'Anciano del Pueblo Maldito',
    role: 'Sobreviviente de la maldición original',
    location: 'pueblo_maldito',
    faction: 'aliados_sombra',
    affinity: 10,
    relation: 'ally',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'anciano-pueblo',
    intro: 'Llevaba cien años esperando a alguien lo suficientemente joven para cargar con lo que él ya no puede.',
    tags: ['lore', 'quest_giver'],
  },
  {
    name: 'Vigía de la Torre',
    role: 'Observador del tiempo maldito',
    location: 'torre_vigia',
    faction: 'templos_aeturnis',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'vigia-torre',
    intro: 'Mide cuánto te queda. No te dice la verdad completa porque nadie la soportaría.',
    tags: ['lore'],
  },
  {
    name: 'Espíritu del Primer Rey',
    role: 'Eco del origen de la maldición',
    location: 'abismo_origen',
    faction: 'corona_aldenmoor',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'espiritu-primer-rey',
    intro: 'La maldición empezó con él. Te ofrece la respuesta que el rey actual teme que encuentres.',
    tags: ['echo', 'final_npc'],
  },
  {
    name: 'Voz del Abismo',
    role: 'Manifestación de la maldición',
    location: 'abismo_origen',
    faction: 'umbral',
    affinity: 0,
    relation: 'nemesis',
    recruitStage: 'unknown',
    status: 'manifestation',
    avatarSeed: 'voz-abismo-maldicion',
    intro: 'No es el villano. Es el contrato. Y te recuerda que ya firmaste.',
    tags: ['final_npc'],
  },
];

/**
 * Devuelve un NPC por nombre.
 * @param {string} name
 * @returns {object|undefined}
 */
export function getMaldicionNpcByName(name) {
  return MALDICION_NPCS.find((n) => n.name === name);
}
