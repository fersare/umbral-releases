// ═══════════════════════════════════════════════════════════
// NPCs DE AVENTURERO DESDE CERO
// ═══════════════════════════════════════════════════════════
//
// Personajes clave de la historia buque insignia. Se inyectan en G.npcs
// al comenzar la historia y se usan desde partyController, questController
// y el director narrativo.
// ═══════════════════════════════════════════════════════════

/**
 * Plantilla de NPCs de Aventurero Desde Cero.
 * @type {Array<object>}
 */
export const AVENTURERO_NPCS = [
  {
    name: 'Lira',
    role: 'Recepcionista del Gremio de Miredan',
    location: 'gremio_miredan',
    faction: 'gremio_aventureros',
    affinity: 15,
    relation: 'ally',
    recruitStage: 'known',
    loyalty: 10,
    defaultOrder: 'support',
    status: 'alive',
    avatarSeed: 'lira-gremio-miredan',
    intro: 'La única persona en Miredan que creyó en ti desde el primer día.',
    tags: ['guild_staff', 'romanceable'],
  },
  {
    name: 'Cedric',
    role: 'Maestro de Gremio de Arethon',
    location: 'gremio_central_arethon',
    faction: 'gremio_aventureros',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'cedric-gremio-maestro',
    intro: 'No mueve un dedo sin razón. Mide a todo aventurero por resultados, no por linaje.',
    tags: ['guild_authority'],
  },
  {
    name: 'Padre de Miredan',
    role: 'Campesino',
    location: 'miredan',
    faction: 'comerciantes_libres',
    affinity: 40,
    relation: 'ally',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'padre-campesino-miredan',
    intro: 'No te dijo que volvieras. Tampoco dijo que no lo hicieras.',
    tags: ['family'],
  },
  {
    name: 'Gorvan',
    role: 'Herrero de Miredan',
    location: 'miredan',
    faction: 'gremio_aventureros',
    affinity: 5,
    relation: 'neutral',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'gorvan-herrero',
    intro: 'Sabe forjar con lo poco que tiene. Te dará trabajo si le traes mineral.',
    tags: ['craft_quests'],
  },
  {
    name: 'Elara',
    role: 'Cazadora de la Colina de los Lobos',
    location: 'colina_lobos',
    faction: 'gremio_aventureros',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    loyalty: 0,
    defaultOrder: 'aggressive',
    status: 'alive',
    avatarSeed: 'elara-cazadora-lobos',
    intro: 'Sobrevive sola en la Colina de los Lobos. Solo respeta a quien demuestra valía.',
    tags: ['recruitable', 'ranged'],
  },
  {
    name: 'Veyra',
    role: 'Aventurera de rango C',
    location: 'gremio_miredan',
    faction: 'gremio_aventureros',
    affinity: -15,
    relation: 'hostile',
    recruitStage: 'known',
    status: 'alive',
    avatarSeed: 'veyra-rival-gremio',
    intro: 'Hija de una familia de aventureros. Te considera una broma que durará poco.',
    tags: ['rival'],
  },
  {
    name: 'Lord Aldric von Arethon',
    role: 'Noble de bajo rango del Barrio Noble',
    location: 'barrio_noble',
    faction: 'corona_aldenmoor',
    affinity: -20,
    relation: 'hostile',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'aldric-noble-arethon',
    intro: 'Apuesta contra tu ascenso. Para él, los campesinos no deberían tocar acero.',
    tags: ['antagonist'],
  },
  {
    name: 'Seren',
    role: 'Informante del Gremio Central',
    location: 'gremio_central_arethon',
    faction: 'gremio_aventureros',
    affinity: 5,
    relation: 'neutral',
    recruitStage: 'unknown',
    defaultOrder: 'defensive',
    status: 'alive',
    avatarSeed: 'seren-informante-gremio',
    intro: 'Sabe lo que el Gremio oculta. Te hablará si le demuestras que no eres un peón.',
    tags: ['recruitable', 'lore'],
  },
  {
    name: 'Kira',
    role: 'Campeona del Coliseo',
    location: 'coliseo',
    faction: 'gremio_aventureros',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'kira-campeona-coliseo',
    intro: 'Uno de los Diez del Continente. No acepta desafíos de cualquiera.',
    tags: ['boss', 'ranking'],
  },
  {
    name: 'Guardián del Muro',
    role: 'Vigía de la Frontera Norte',
    location: 'muro_norte',
    faction: 'corona_aldenmoor',
    affinity: 0,
    relation: 'neutral',
    recruitStage: 'unknown',
    status: 'alive',
    avatarSeed: 'guardian-muro-norte',
    intro: 'Lleva décadas viendo cómo los SSS cruzan y no vuelven.',
    tags: ['gatekeeper'],
  },
];

/**
 * Devuelve un NPC por nombre.
 * @param {string} name
 * @returns {object|undefined}
 */
export function getAventureroNpc(name) {
  return AVENTURERO_NPCS.find(n => n.name.toLowerCase() === name.toLowerCase());
}

/**
 * Devuelve todos los NPCs que inician en una ubicación.
 * @param {string} location
 * @returns {object[]}
 */
export function getNpcsByLocation(location) {
  return AVENTURERO_NPCS.filter(n => n.location === location);
}
