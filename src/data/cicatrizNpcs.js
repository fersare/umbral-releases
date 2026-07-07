// ═══════════════════════════════════════════════════════════
// NPCs de CICATRIZ
// ═══════════════════════════════════════════════════════════
//
// Personajes de Velcarn: lectores, comerciantes, cazadores,
// marcados y el Coleccionista.
// ═══════════════════════════════════════════════════════════

/**
 * Plantilla de NPCs de Cicatriz.
 * @type {Array<object>}
 */
export const CICATRIZ_NPCS = [
  {
    name: 'Anciano Lector',
    role: 'Primero que leyó tus marcas',
    location: 'aldea_velcarn',
    faction: 'comerciantes_libres',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'anciano-lector',
    intro: 'No dijo nada cuando te vio. Su silencio fue la primera advertencia.',
    tags: ['lore', 'quest_giver'],
  },
  {
    name: 'Primer Cazador',
    role: 'Cazador de Cicatriz',
    location: 'camino_cazadores_velcarn',
    faction: 'cazadores_cicatriz',
    affinity: -20,
    relation: 'hostile',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'primer-cazador',
    intro: 'Te vio antes de que supieras que eras marcado. Desde entonces no ha parado.',
    tags: ['hostile', 'quest_giver'],
  },
  {
    name: 'Comerciante de Marcas',
    role: 'Traficante de cicatrices',
    location: 'mercado_cicatrices_velcarn',
    faction: 'comerciantes_libres',
    affinity: 5,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'comerciante-marcas',
    intro: 'Te ofrece oro por cicatrices que aún no te has hecho. Dice que es un negocio de futuro.',
    tags: ['merchant', 'quest_giver'],
  },
  {
    name: 'Sacerdote Lector',
    role: 'Intérprete sagrado de marcas',
    location: 'templo_lectores_velcarn',
    faction: 'templos_aeturnis',
    affinity: 10,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'sacerdote-lector',
    intro: 'Cree que tus marcas dicen algo que el mundo no está listo para escuchar.',
    tags: ['lore', 'quest_giver'],
  },
  {
    name: 'Líder de la Guarida',
    role: 'Jefe de los marcados',
    location: 'guarida_marcados_velcarn',
    faction: 'marcados_velcarn',
    affinity: 20,
    relation: 'ally',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'lider-guarida',
    intro: 'Tiene más cicatrices que dedos. Te mira como quien ve un posible heredero.',
    tags: ['faction_leader', 'quest_giver'],
  },
  {
    name: 'Capitán de Cazadores',
    role: 'Comandante de los cazadores de Velcarn',
    location: 'camino_cazadores_velcarn',
    faction: 'cazadores_cicatriz',
    affinity: -30,
    relation: 'hostile',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'capitan-cazadores',
    intro: 'No odia a los marcados. Solo sabe que cuantas más marcas tengan, más peligrosos son.',
    tags: ['faction_leader', 'hostile'],
  },
  {
    name: 'El Coleccionista',
    role: 'Antagonista',
    location: 'fortaleza_coleccionista_velcarn',
    faction: 'cazadores_cicatriz',
    affinity: -50,
    relation: 'nemesis',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'coleccionista',
    intro: 'Lleva siglos cosechando marcas. La tuya sería la pieza que complete algo que empezó antes de que nacieras.',
    tags: ['nemesis', 'final_npc'],
  },
];

/**
 * Devuelve un NPC por nombre.
 * @param {string} name
 * @returns {object|undefined}
 */
export function getCicatrizNpcByName(name) {
  return CICATRIZ_NPCS.find((n) => n.name === name);
}
