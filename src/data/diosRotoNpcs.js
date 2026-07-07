// ═══════════════════════════════════════════════════════════
// NPCs de DIOS ROTO
// ═══════════════════════════════════════════════════════════
//
// Personajes de Aeturnis: facciones mortales, guardianes del
// conocimiento divino y ecos de la deidad caída.
// ═══════════════════════════════════════════════════════════

/**
 * Plantilla de NPCs de Dios Roto.
 * @type {Array<object>}
 */
export const DIOS_ROTO_NPCS = [
  {
    name: 'Hermana Cael',
    role: 'Líder de los Justicieros',
    location: 'barrio_justicieros',
    faction: 'justicieros_dios',
    affinity: 30,
    relation: 'ally',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'hermana-cael',
    intro: 'Te esperó treinta y tres años. Ahora quiere que vuelvas a ser quien ella cree que eras.',
    tags: ['quest_giver', 'faction_leader'],
  },
  {
    name: 'Inquisidor Veyne',
    role: 'Cazador de Exterminadores',
    location: 'exterminadores',
    faction: 'exterminadores_dios',
    affinity: -30,
    relation: 'hostile',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'inquisidor-veyne',
    intro: 'No cree que los diosescaídos deban regresar. Ni siquiera los dioses buenos.',
    tags: ['hostile', 'faction_leader'],
  },
  {
    name: 'Sacerdote Aldric',
    role: 'Voz de los Temerosos',
    location: 'ciudad_mortales',
    faction: 'temerosos_dios',
    affinity: -10,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'sacerdote-aldric',
    intro: 'Reza para que no seas quien dicen que eres. Porque si lo eres, el mundo no está preparado.',
    tags: ['lore', 'quest_giver'],
  },
  {
    name: 'Archivista Thalos',
    role: 'Custodio del Archivo Divino',
    location: 'archivo_divino',
    faction: 'templos_aeturnis',
    affinity: 10,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'archivista-thalos-dios',
    intro: 'Guarda treinta y tres años de historia que no tiene sentido. Tu regreso empieza a darle forma.',
    tags: ['lore', 'quest_giver'],
  },
  {
    name: 'Custodio de la Raíz',
    role: 'Guardián de los fragmentos atrapados',
    location: 'raiz_memoria',
    faction: 'templos_aeturnis',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'custodio-raiz',
    intro: 'No habla. Te mira como si supiera quién eras antes de que tú lo supieras.',
    tags: ['key_npc'],
  },
  {
    name: 'Eco de Sorvael',
    role: 'Dios plateado usurpador',
    location: 'templo_sorvael',
    faction: 'templos_aeturnis',
    affinity: -20,
    relation: 'nemesis',
    recruitStage: 'known',
    status: 'echo',
    avatarSeed: 'eco-sorvael',
    intro: 'No quiere matarte. Quiere convencerte de que nunca fuiste nada.',
    tags: ['nemesis', 'echo'],
  },
  {
    name: 'Eco del Dios Caído',
    role: 'Tu yo anterior',
    location: 'trono_antiguo',
    faction: 'justicieros_dios',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'echo',
    avatarSeed: 'eco-dios-caido',
    intro: 'La versión de ti que cayó. Te pregunta si realmente quieres volver a serlo.',
    tags: ['echo', 'final_npc'],
  },
  {
    name: 'Voz del Abismo',
    role: 'Lo que te derribó',
    location: 'abismo_caida',
    faction: 'umbral',
    affinity: 0,
    relation: 'nemesis',
    recruitStage: 'unknown',
    status: 'manifestation',
    avatarSeed: 'voz-abismo',
    intro: 'No tiene nombre. Solo tiene una pregunta: ¿por qué despertaste?',
    tags: ['final_npc'],
  },
];

/**
 * Devuelve un NPC por nombre.
 * @param {string} name
 * @returns {object|undefined}
 */
export function getDiosRotoNpcByName(name) {
  return DIOS_ROTO_NPCS.find((n) => n.name === name);
}
