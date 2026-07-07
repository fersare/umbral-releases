// ═══════════════════════════════════════════════════════════
// NPCs DE EL RECIPIENTE
// ═══════════════════════════════════════════════════════════
//
// Personajes clave de la historia culminante de Umbral.
// Algunos son ecos manifestados por el WorldMemory; otros pertenecen
// al presente post-Ruptura.
// ═══════════════════════════════════════════════════════════

/**
 * Plantilla de NPCs de El Recipiente.
 * @type {Array<object>}
 */
export const RECIPIENTE_NPCS = [
  {
    name: 'Eco del Superviviente',
    role: 'Testigo de la Ruptura',
    location: 'grieta_tiempo',
    faction: 'supervivientes',
    affinity: 10,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'echo',
    avatarSeed: 'eco-superviviente',
    intro: 'No es un fantasma, ni un recuerdo. Es el gesto de alguien que dejó de existir antes de que tú despertaras.',
    tags: ['echo', 'world_memory'],
  },
  {
    name: 'Mensajero de la Resistencia',
    role: 'Enlace clandestino',
    location: 'grieta_tiempo',
    faction: 'resistencia_umbral',
    affinity: 20,
    relation: 'ally',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'mensajero-resistencia',
    intro: 'Lleva palabras prohibidas bajo la Ley del Héroe. Cree que un Recipiente puede ser su última oportunidad.',
    tags: ['resistance', 'quest_giver'],
  },
  {
    name: 'Eco del Primero',
    role: 'Primera invocación registrada',
    location: 'eco_convergencia',
    faction: 'invocados',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-primero',
    intro: 'El primero en llegar. El primero en entender que Umbral no era un juego. El primero en romperse.',
    tags: ['echo', 'world_memory'],
  },
  {
    name: 'La Escriba del Umbral',
    role: 'Archivista de lo imposible',
    location: 'eco_convergencia',
    faction: 'secta_umbral',
    affinity: 5,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'escriba-umbral',
    intro: 'Escribe con tinta que no existe. Sus registros cambian cuando el WorldMemory cambia.',
    tags: ['lore', 'world_memory'],
  },
  {
    name: 'Sacerdote del Umbral',
    role: 'Guardián de la memoria sagrada',
    location: 'eco_convergencia',
    faction: 'secta_umbral',
    affinity: -10,
    relation: 'hostile',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'sacerdote-umbral',
    intro: 'Considera que el Recipiente es una profanación. Quiere que regreses al vacío del que saliste.',
    tags: ['hostile', 'world_memory'],
  },
  {
    name: 'Herrero de Almas',
    role: 'Forjador de recipientes',
    location: 'umbral_forja',
    faction: 'ley_heroe',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'herrero-almas',
    intro: 'Construyó los cuerpos que el Héroe Tirano usa como vasijas. No sabe si arrepentirse o sentirse orgulloso.',
    tags: ['key_npc', 'crafting'],
  },
  {
    name: 'Eco del Héroe Tirano',
    role: 'Voluntad del régimen',
    location: 'umbral_forja',
    faction: 'ley_heroe',
    affinity: 30,
    relation: 'nemesis',
    recruitStage: 'known',
    status: 'echo',
    avatarSeed: 'eco-heroe-tirano',
    intro: 'No es el Héroe completo. Es la parte de él que quiere vivir para siempre. Y ha elegido tu cuerpo.',
    tags: ['echo', 'nemesis', 'world_memory'],
  },
  {
    name: 'El Umbral Personificado',
    role: 'Voz del ciclo',
    location: 'puerta_umbral',
    faction: 'umbral',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'manifestation',
    avatarSeed: 'umbral-personificado',
    intro: 'No juzga. Solo pregunta: ¿continúas, rompes o transformas?',
    tags: ['final_npc', 'world_memory'],
  },
  {
    name: 'Eco del Tejedor',
    role: 'Eco del creador primordial',
    location: 'mas_alla',
    faction: 'umbral',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-tejedor',
    intro: 'La última fibra del ser que una vez sostuvo el mundo. No habla. Solo teje.',
    tags: ['echo', 'world_memory', 'final_npc'],
  },
];

/**
 * Devuelve un NPC por nombre.
 * @param {string} name
 * @returns {object|undefined}
 */
export function getRecipienteNpcByName(name) {
  return RECIPIENTE_NPCS.find((n) => n.name === name);
}
