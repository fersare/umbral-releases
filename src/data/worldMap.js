// ═══════════════════════════════════════════════════════════
// MAPA MUNDIAL DE UMBRAL
// ═══════════════════════════════════════════════════════════
//
// Mapa unificado de regiones y zonas para UMBRAL 2.0.
// Todas las historias de Umbral ocurren en este mundo compartido.
// Los crossovers (Re:Zero, Kisaki, Sistema Roto) NO aparecen aquí;
// son cápsulas separadas.
//
// Cada zona tiene:
// - id único
// - name, icon, color
// - region: id de región
// - x, y: coordenadas porcentuales dentro del mapa (0-100)
// - connections: ids de zonas adyacentes
// - type: 'hub' | 'city' | 'wild' | 'dungeon' | 'resource' | 'instance'
// - storyId: historia principal asociada (opcional)
// - danger: 1-10
// - resources: array de ids de recursos disponibles
// - desc: descripción para el jugador
// ═══════════════════════════════════════════════════════════

/**
 * Regiones del mundo de Umbral.
 * @type {Object.<string, {id:string, name:string, x:number, y:number, color:string, desc:string}>}
 */
export const REGIONS = {
  vaeldor: {
    id: 'vaeldor',
    name: 'Vaeldor',
    x: 55, y: 70,
    color: '#5dade2',
    desc: 'El corazón del mundo conocido. Gremios, ciudades medias y bosques antiguos.',
  },
  vaelith: {
    id: 'vaelith',
    name: 'Vaelith',
    x: 25, y: 35,
    color: '#9b72cf',
    desc: 'Tierra de los Ecos. Ritualista, inestable, donde seis invocados fracasaron antes que tú.',
  },
  aldenmoor: {
    id: 'aldenmoor',
    name: 'Aldenmoor',
    x: 78, y: 55,
    color: '#c0392b',
    desc: 'Reino de reyes y maldiciones ancestrales. El poder se paga con sangre.',
  },
  velcarn: {
    id: 'velcarn',
    name: 'Velcarn',
    x: 45, y: 88,
    color: '#16a085',
    desc: 'Costas oscuras donde las cicatrices son lenguaje y los coleccionistas cazan marcados.',
  },
  dravenn: {
    id: 'dravenn',
    name: 'Dravenn',
    x: 15, y: 15,
    color: '#8e44ad',
    desc: 'Región donde la identidad se repite. El Primero y el Segundo desaparecieron el mismo día.',
  },
  vaelmoor: {
    id: 'vaelmoor',
    name: 'Vaelmoor',
    x: 85, y: 25,
    color: '#d4af37',
    desc: 'Reino cuyos ritos salvaguardan un mundo paralelo a costa de otro.',
  },
  valdenn: {
    id: 'valdenn',
    name: 'Valdenn',
    x: 70, y: 10,
    color: '#7f8c8d',
    desc: 'Reino que usa el dungeon Aistair como sentencia. Piedra, frío y olvido.',
  },
  aeturnis: {
    id: 'aeturnis',
    name: 'Aeturnis',
    x: 88, y: 70,
    color: '#f39c12',
    desc: 'Donde los dioses caminaron entre mortales. Ahora es política divina y templos de mármol.',
  },
  mireth: {
    id: 'mireth',
    name: 'Mireth',
    x: 35, y: 55,
    color: '#2ecc71',
    desc: 'Plano espejo donde existe una versión alternativa del yo.',
  },
  aeldryn: {
    id: 'aeldryn',
    name: 'Aeldryn',
    x: 60, y: 45,
    color: '#e67e22',
    desc: 'Tierra de monumentos y ancestros invocados. Las canciones recuerdan a quienes llegaron antes.',
  },
  rupturadas: {
    id: 'rupturadas',
    name: 'Zonas Rupturadas',
    x: 50, y: 20,
    color: '#ff00ff',
    desc: 'Áreas donde el tiempo no fluye correctamente. Ecos del pasado y del futuro coexisten.',
  },
};

/**
 * Zonas del mundo de Umbral.
 * @type {Object.<string, {id:string, name:string, region:string, x:number, y:number, color:string, icon:string, connections:string[], type:string, storyId?:string, danger:number, resources:string[], desc:string}>}
 */
export const ZONES = {
  // ── VAELITH (ECO) ──
  altar_septimo: {
    id: 'altar_septimo',
    name: 'Altar del Séptimo',
    region: 'vaelith',
    x: 26, y: 38,
    color: '#9b72cf',
    icon: '👁️',
    connections: ['ciudad_vaelith', 'bosque_ecos'],
    type: 'hub',
    storyId: 'eco',
    danger: 2,
    resources: ['flor_ritual', 'piedra_eco'],
    desc: 'Donde fuiste invocado. El suelo aún vibra con los seis anteriores.',
  },
  ciudad_vaelith: {
    id: 'ciudad_vaelith',
    name: 'Ciudad de Vaelith',
    region: 'vaelith',
    x: 28, y: 48,
    color: '#5dade2',
    icon: '🏙️',
    connections: ['altar_septimo', 'mercado_sombras', 'templo_invocacion'],
    type: 'city',
    storyId: 'eco',
    danger: 1,
    resources: ['suministros'],
    desc: 'La ciudad que lleva 200 años esperando un héroe.',
  },
  bosque_ecos: {
    id: 'bosque_ecos',
    name: 'Bosque de los Ecos',
    region: 'vaelith',
    x: 18, y: 32,
    color: '#27ae60',
    icon: '🌲',
    connections: ['altar_septimo', 'ruinas_kael'],
    type: 'wild',
    storyId: 'eco',
    danger: 4,
    resources: ['madera', 'hierba_sueño', 'piel_lobo'],
    desc: 'Los árboles susurran con voces de los seis anteriores.',
  },
  ruinas_kael: {
    id: 'ruinas_kael',
    name: 'Ruinas de Kael',
    region: 'vaelith',
    x: 12, y: 25,
    color: '#aa8855',
    icon: '⚔️',
    connections: ['bosque_ecos', 'torre_lira'],
    type: 'dungeon',
    storyId: 'eco',
    danger: 6,
    resources: ['acero_antiguo', 'recuerdo_guerrero'],
    desc: 'Lo que quedó del primer invocado. El guerrero que todo lo sacrificó.',
  },
  torre_lira: {
    id: 'torre_lira',
    name: 'Torre de Lira',
    region: 'vaelith',
    x: 20, y: 18,
    color: '#cc88ff',
    icon: '🔮',
    connections: ['ruinas_kael', 'abismo_vorn'],
    type: 'dungeon',
    storyId: 'eco',
    danger: 7,
    resources: ['pergamino_magico', 'esencia_arcana'],
    desc: 'La maga que reescribió las leyes de la magia antes de perderse.',
  },
  abismo_vorn: {
    id: 'abismo_vorn',
    name: 'Abismo de Vorn',
    region: 'vaelith',
    x: 32, y: 22,
    color: '#cc4422',
    icon: '🕳️',
    connections: ['torre_lira', 'cima_sera'],
    type: 'dungeon',
    storyId: 'eco',
    danger: 8,
    resources: ['fragmento_ira', 'obsidiana_vorn'],
    desc: 'El traicionado. Aquí su rabia abrió una grieta en el mundo.',
  },
  cima_sera: {
    id: 'cima_sera',
    name: 'Cima de Sera',
    region: 'vaelith',
    x: 38, y: 28,
    color: '#ffd700',
    icon: '🕊️',
    connections: ['abismo_vorn', 'mercado_sombras'],
    type: 'wild',
    storyId: 'eco',
    danger: 5,
    resources: ['incienso_paz', 'pluma_blanca'],
    desc: 'La diplomática construyó paz aquí. Y fue consumida por ello.',
  },
  mercado_sombras: {
    id: 'mercado_sombras',
    name: 'Mercado de Sombras',
    region: 'vaelith',
    x: 34, y: 44,
    color: '#886644',
    icon: '🏪',
    connections: ['ciudad_vaelith', 'cima_sera', 'camara_sexto'],
    type: 'city',
    storyId: 'eco',
    danger: 3,
    resources: ['informacion', 'objetos_raros'],
    desc: 'Donde se comercia con memorias y poderes de los caídos.',
  },
  templo_invocacion: {
    id: 'templo_invocacion',
    name: 'Templo de Invocación',
    region: 'vaelith',
    x: 22, y: 52,
    color: '#d4af37',
    icon: '🏛️',
    connections: ['ciudad_vaelith', 'espejo_sael'],
    type: 'dungeon',
    storyId: 'eco',
    danger: 6,
    resources: ['cinta_invocacion', 'polvo_estrella'],
    desc: 'El origen del ritual. Aquí comenzó todo hace 200 años.',
  },
  espejo_sael: {
    id: 'espejo_sael',
    name: 'Jardín de Sael',
    region: 'vaelith',
    x: 14, y: 48,
    color: '#88ffcc',
    icon: '🌸',
    connections: ['templo_invocacion', 'bosque_ecos'],
    type: 'wild',
    storyId: 'eco',
    danger: 4,
    resources: ['petalo_sael', 'semilla_recuerdo'],
    desc: 'El niño invocado que nunca quiso ser héroe. Su jardín aún florece.',
  },
  camara_sexto: {
    id: 'camara_sexto',
    name: 'Cámara del Sexto',
    region: 'vaelith',
    x: 42, y: 40,
    color: '#ff88aa',
    icon: '🪞',
    connections: ['mercado_sombras'],
    type: 'dungeon',
    storyId: 'eco',
    danger: 9,
    resources: ['espejo_alma', 'eco_final'],
    desc: 'El espejo del jugador. El más peligroso de todos.',
  },

  // ── VAELDOR (Aventurero, Más Rápido) ──
  miredan: {
    id: 'miredan',
    name: 'Miredan',
    region: 'vaeldor',
    x: 52, y: 78,
    color: '#886644',
    icon: '🏘️',
    connections: ['gremio_central', 'bosque_vaeldor'],
    type: 'city',
    storyId: 'aventurero',
    danger: 1,
    resources: ['suministros', 'trigo'],
    desc: 'Pueblo donde el mayor orgullo es sobrevivir el invierno.',
  },
  gremio_central: {
    id: 'gremio_central',
    name: 'Gremio Central de Arethon',
    region: 'vaeldor',
    x: 58, y: 72,
    color: '#5dade2',
    icon: '🏛️',
    connections: ['miredan', 'ciudad_arethon', 'frontera_norte'],
    type: 'hub',
    storyId: 'aventurero',
    danger: 1,
    resources: ['misiones', 'contratos'],
    desc: 'El corazón del Sistema de Gremio de Aventureros.',
  },
  ciudad_arethon: {
    id: 'ciudad_arethon',
    name: 'Ciudad de Arethon',
    region: 'vaeldor',
    x: 62, y: 66,
    color: '#3498db',
    icon: '🏰',
    connections: ['gremio_central', 'mercado_arethon'],
    type: 'city',
    storyId: 'aventurero',
    danger: 1,
    resources: ['equipo', 'suministros'],
    desc: 'Capital regional de Vaeldor. Donde las decisiones importan.',
  },
  mercado_arethon: {
    id: 'mercado_arethon',
    name: 'Mercado de Arethon',
    region: 'vaeldor',
    x: 66, y: 70,
    color: '#cc8844',
    icon: '🏪',
    connections: ['ciudad_arethon'],
    type: 'city',
    storyId: 'aventurero',
    danger: 1,
    resources: ['equipo', 'consumibles'],
    desc: 'Comercio de todo lo que un aventurero pueda necesitar.',
  },
  bosque_vaeldor: {
    id: 'bosque_vaeldor',
    name: 'Bosque de Vaeldor',
    region: 'vaeldor',
    x: 48, y: 70,
    color: '#27ae60',
    icon: '🌲',
    connections: ['miredan', 'colina_lobos'],
    type: 'wild',
    storyId: 'aventurero',
    danger: 3,
    resources: ['madera', 'hierbas', 'piel_lobo'],
    desc: 'Bosque cercano con suficientes peligros para un rango F.',
  },
  colina_lobos: {
    id: 'colina_lobos',
    name: 'Colina de los Lobos',
    region: 'vaeldor',
    x: 44, y: 64,
    color: '#7f8c8d',
    icon: '🐺',
    connections: ['bosque_vaeldor'],
    type: 'wild',
    storyId: 'aventurero',
    danger: 5,
    resources: ['piel_lobo', 'colmillo_afilado', 'carne'],
    desc: 'Territorio de Vientogris y su manada.',
  },
  frontera_norte: {
    id: 'frontera_norte',
    name: 'Frontera Norte',
    region: 'vaeldor',
    x: 58, y: 58,
    color: '#c0392b',
    icon: '⚔️',
    connections: ['gremio_central', 'paso_montana'],
    type: 'wild',
    storyId: 'aventurero',
    danger: 7,
    resources: ['mineral_hierro', 'piel_bestia'],
    desc: 'Donde Vaeldor se vuelve peligroso y las misiones de alto rango comienzan.',
  },
  paso_montana: {
    id: 'paso_montana',
    name: 'Paso de Montaña',
    region: 'vaeldor',
    x: 54, y: 52,
    color: '#95a5a6',
    icon: '⛰️',
    connections: ['frontera_norte', 'ruinas_antiguas'],
    type: 'wild',
    storyId: 'aventurero',
    danger: 6,
    resources: ['mineral_hierro', 'piedra_preciosa'],
    desc: 'Camino elevado entre Vaeldor y las regiones del norte.',
  },
  ruinas_antiguas: {
    id: 'ruinas_antiguas',
    name: 'Ruinas Antiguas',
    region: 'vaeldor',
    x: 50, y: 46,
    color: '#aa8855',
    icon: '🏚️',
    connections: ['paso_montana'],
    type: 'dungeon',
    storyId: 'aventurero',
    danger: 8,
    resources: ['artefacto_roto', 'pergamino_antiguo'],
    desc: 'Restos de una civilización que el primer rey enterró.',
  },

  // ── AETERNIS (Dios Roto) ──
  llanura_caida: {
    id: 'llanura_caida',
    name: 'Llanura de la Caída',
    region: 'aeturnis',
    x: 86, y: 68,
    color: '#9b72cf',
    icon: '✦',
    connections: ['ciudad_mortales', 'templo_sorvael'],
    type: 'hub',
    storyId: 'dios_roto',
    danger: 4,
    resources: ['esencia_divina', 'piedra_caida'],
    desc: 'Donde el dios cayó. El cráter todavía humea.',
  },
  ciudad_mortales: {
    id: 'ciudad_mortales',
    name: 'Ciudad de los Mortales',
    region: 'aeturnis',
    x: 88, y: 74,
    color: '#5dade2',
    icon: '🏙️',
    connections: ['llanura_caida', 'barrio_justicieros', 'mercado_dioses'],
    type: 'city',
    storyId: 'dios_roto',
    danger: 2,
    resources: ['suministros', 'incienso'],
    desc: 'Los mortales que te veneraron, temen o quieren destruirte.',
  },
  barrio_justicieros: {
    id: 'barrio_justicieros',
    name: 'Barrio de Justicieros',
    region: 'aeturnis',
    x: 82, y: 76,
    color: '#ffd700',
    icon: '⚖️',
    connections: ['ciudad_mortales', 'archivo_divino'],
    type: 'city',
    storyId: 'dios_roto',
    danger: 2,
    resources: ['informacion', 'proteccion'],
    desc: 'Los que te veneran y esperan que recuerdes quién eras.',
  },
  templo_sorvael: {
    id: 'templo_sorvael',
    name: 'Templo de Sorvael',
    region: 'aeturnis',
    x: 92, y: 62,
    color: '#c0c0c0',
    icon: '🏛️',
    connections: ['llanura_caida', 'cumbre_dioses'],
    type: 'dungeon',
    storyId: 'dios_roto',
    danger: 7,
    resources: ['fragmento_sorvael', 'polvo_plateado'],
    desc: 'El dios plateado que tomó tu lugar. Su poder se construyó sobre tu ausencia.',
  },
  archivo_divino: {
    id: 'archivo_divino',
    name: 'Archivo Divino',
    region: 'aeturnis',
    x: 78, y: 72,
    color: '#cc8844',
    icon: '📚',
    connections: ['barrio_justicieros', 'raiz_memoria'],
    type: 'dungeon',
    storyId: 'dios_roto',
    danger: 5,
    resources: ['pergamino_divino', 'memoria_rota'],
    desc: '33 años de historia sin ti. Todo está aquí, si puedes leerlo.',
  },
  raiz_memoria: {
    id: 'raiz_memoria',
    name: 'Raíz de Memoria',
    region: 'aeturnis',
    x: 74, y: 68,
    color: '#88ccff',
    icon: '🌿',
    connections: ['archivo_divino', 'abismo_caida'],
    type: 'wild',
    storyId: 'dios_roto',
    danger: 6,
    resources: ['raiz_memoria', 'esencia_recuerdo'],
    desc: 'Donde los fragmentos de tu divinidad quedaron atrapados.',
  },
  cumbre_dioses: {
    id: 'cumbre_dioses',
    name: 'Cumbre de los Dioses',
    region: 'aeturnis',
    x: 94, y: 52,
    color: '#ffffaa',
    icon: '⛰️',
    connections: ['templo_sorvael', 'trono_antiguo'],
    type: 'wild',
    storyId: 'dios_roto',
    danger: 8,
    resources: ['escama_celeste', 'luz_pura'],
    desc: 'La asamblea divina. Te declararon muerto hace 33 años.',
  },
  trono_antiguo: {
    id: 'trono_antiguo',
    name: 'Trono Antiguo',
    region: 'aeturnis',
    x: 90, y: 46,
    color: '#d4af37',
    icon: '👑',
    connections: ['cumbre_dioses'],
    type: 'dungeon',
    storyId: 'dios_roto',
    danger: 9,
    resources: ['corona_olvido', 'poder_divino'],
    desc: 'Tu trono. Vacío. Esperando.',
  },
  mercado_dioses: {
    id: 'mercado_dioses',
    name: 'Mercado de Poderes',
    region: 'aeturnis',
    x: 92, y: 76,
    color: '#cc4422',
    icon: '🔮',
    connections: ['ciudad_mortales', 'exterminadores'],
    type: 'city',
    storyId: 'dios_roto',
    danger: 4,
    resources: ['fragmento_poder', 'reliquia_barata'],
    desc: 'Se comercia con fragmentos de poder divino. Incluido el tuyo.',
  },
  exterminadores: {
    id: 'exterminadores',
    name: 'Guarida Exterminadora',
    region: 'aeturnis',
    x: 86, y: 80,
    color: '#884444',
    icon: '💀',
    connections: ['archivo_divino', 'mercado_dioses'],
    type: 'dungeon',
    storyId: 'dios_roto',
    danger: 8,
    resources: ['arma_exterminio', 'orden_muerte'],
    desc: 'Los que llevan 33 años cazando lo que queda de ti.',
  },
  abismo_caida: {
    id: 'abismo_caida',
    name: 'Abismo de la Caída',
    region: 'aeturnis',
    x: 72, y: 62,
    color: '#440044',
    icon: '🕳️',
    connections: ['raiz_memoria'],
    type: 'dungeon',
    storyId: 'dios_roto',
    danger: 10,
    resources: ['verdad_caida', 'semilla_dios'],
    desc: 'El lugar exacto donde algo te derribó. La respuesta está aquí.',
  },

  // ── ALDENMOOR (Maldición Heredada) ──
  aldea_inicio_maldicion: {
    id: 'aldea_inicio_maldicion',
    name: 'Aldea de Entrada',
    region: 'aldenmoor',
    x: 76, y: 58,
    color: '#886644',
    icon: '🏘️',
    connections: ['mercado_cicatrices', 'camino_cazadores'],
    type: 'hub',
    storyId: 'maldicion',
    danger: 2,
    resources: ['suministros'],
    desc: 'El primer lugar que leyó tu marca. Ahora te miran diferente.',
  },

  // ── VELCARN (Cicatriz) ──
  aldea_velcarn: {
    id: 'aldea_velcarn',
    name: 'Aldea de Entrada',
    region: 'velcarn',
    x: 44, y: 92,
    color: '#886644',
    icon: '🏘️',
    connections: ['mercado_cicatrices_velcarn', 'camino_cazadores_velcarn'],
    type: 'hub',
    storyId: 'cicatriz',
    danger: 2,
    resources: ['suministros'],
    desc: 'Puerto oscuro donde un anciano leyó tu primera cicatriz.',
  },
  mercado_cicatrices_velcarn: {
    id: 'mercado_cicatrices_velcarn',
    name: 'Mercado de Marcados',
    region: 'velcarn',
    x: 38, y: 88,
    color: '#cc8844',
    icon: '🏪',
    connections: ['aldea_velcarn'],
    type: 'city',
    storyId: 'cicatriz',
    danger: 4,
    resources: ['informacion', 'objetos_marcados'],
    desc: 'Aquí se compran y venden marcas. El negocio más oscuro del mundo.',
  },
  camino_cazadores_velcarn: {
    id: 'camino_cazadores_velcarn',
    name: 'Camino de los Cazadores',
    region: 'velcarn',
    x: 50, y: 86,
    color: '#cc4422',
    icon: '🗡️',
    connections: ['aldea_velcarn'],
    type: 'wild',
    storyId: 'cicatriz',
    danger: 6,
    resources: ['piel_bestia', 'trofeo_cazador'],
    desc: 'Los que rastrean marcados. Llevan días siguiéndote.',
  },

  // ── VALDENN / AISTAIR (Instancia) ──
  aistair_portal: {
    id: 'aistair_portal',
    name: 'Puerta de Aistair',
    region: 'valdenn',
    x: 70, y: 14,
    color: '#7f8c8d',
    icon: '🚪',
    connections: ['valdenn_camino'],
    type: 'instance',
    storyId: 'aistair',
    danger: 5,
    resources: [],
    desc: 'La entrada al dungeon de 20 pisos. Una condena sin retorno.',
  },
  valdenn_camino: {
    id: 'valdenn_camino',
    name: 'Camino de Valdenn',
    region: 'valdenn',
    x: 66, y: 18,
    color: '#7f8c8d',
    icon: '🛤️',
    connections: ['aistair_portal'],
    type: 'wild',
    storyId: 'aistair',
    danger: 4,
    resources: ['piedra_valdenn'],
    desc: 'El camino hacia la Puerta de Aistair. Frío y silencioso.',
  },

  // ── ZONAS RUPTURADAS (Eventos de escala / El Recipiente) ──
  grieta_tiempo: {
    id: 'grieta_tiempo',
    name: 'Grieta Temporal',
    region: 'rupturadas',
    x: 48, y: 22,
    color: '#ff00ff',
    icon: '⚡',
    connections: ['paso_montana'],
    type: 'wild',
    danger: 9,
    resources: ['eco_tiempo', 'fragmento_ruptura'],
    desc: 'Aquí el pasado, presente y futuro coexisten sin orden.',
  },

  // ── AELDRYN (El Mundo Que Te Recuerda) ──
  aeldryn_pueblo: {
    id: 'aeldryn_pueblo',
    name: 'Pueblo de Aeldryn',
    region: 'aeldryn',
    x: 58, y: 48,
    color: '#e67e22',
    icon: '🏘️',
    connections: ['monumento_ancestro'],
    type: 'hub',
    storyId: 'mundo_recuerda',
    danger: 2,
    resources: ['suministros', 'cancion_vieja'],
    desc: 'Donde un músico interrumpió su canción al verte la cara.',
  },
  monumento_ancestro: {
    id: 'monumento_ancestro',
    name: 'Monumento del Ancestro',
    region: 'aeldryn',
    x: 64, y: 44,
    color: '#d4af37',
    icon: '🗿',
    connections: ['aeldryn_pueblo'],
    type: 'dungeon',
    storyId: 'mundo_recuerda',
    danger: 6,
    resources: ['sangre_ancestro', 'recuerdo_piedra'],
    desc: 'Un monumento dedicado a quien llegó antes y se quedó.',
  },

  // ── MIRETH (Paralelo) ──
  mireth_espejo: {
    id: 'mireth_espejo',
    name: 'Lago del Espejo',
    region: 'mireth',
    x: 36, y: 58,
    color: '#2ecc71',
    icon: '🪞',
    connections: ['bosque_vaeldor'],
    type: 'wild',
    storyId: 'paralelo',
    danger: 5,
    resources: ['agua_espejo'],
    desc: 'Aquí el otro tú te estaba esperando.',
  },

  // ── VAELMOOR (El Precio del Reino) ──
  vaelmoor_ritual: {
    id: 'vaelmoor_ritual',
    name: 'Cámara del Ritual',
    region: 'vaelmoor',
    x: 84, y: 28,
    color: '#d4af37',
    icon: '⚖️',
    connections: ['vaelmoor_ciudad'],
    type: 'hub',
    storyId: 'precio_reino',
    danger: 3,
    resources: ['pergamino_vaelmoor'],
    desc: 'Donde firmaron en tu nombre un contrato que no recuerdas.',
  },
  vaelmoor_ciudad: {
    id: 'vaelmoor_ciudad',
    name: 'Ciudad de Vaelmoor',
    region: 'vaelmoor',
    x: 86, y: 32,
    color: '#5dade2',
    icon: '🏙️',
    connections: ['vaelmoor_ritual'],
    type: 'city',
    storyId: 'precio_reino',
    danger: 2,
    resources: ['suministros'],
    desc: 'Ciudad de celebraciones ensayadas y magos que evitan tu mirada.',
  },

  // ── DRAVENN (Réplica) ──
  dravenn_plaza: {
    id: 'dravenn_plaza',
    name: 'Plaza Pública de Dravenn',
    region: 'dravenn',
    x: 16, y: 18,
    color: '#8e44ad',
    icon: '🏛️',
    connections: ['dravenn_mural'],
    type: 'hub',
    storyId: 'replica',
    danger: 2,
    resources: ['suministros'],
    desc: 'Donde una anciana dejó caer su puesto al verte la cara. "Otro", dijo.',
  },
  dravenn_mural: {
    id: 'dravenn_mural',
    name: 'Mural de las Dos Coronas',
    region: 'dravenn',
    x: 12, y: 14,
    color: '#9b59b6',
    icon: '🎨',
    connections: ['dravenn_plaza'],
    type: 'wild',
    storyId: 'replica',
    danger: 4,
    resources: ['pintura_antigua'],
    desc: 'Un mural desgastado: dos figuras con tu cara. Una coronada, otra encadenada.',
  },
};

/**
 * Recursos del mundo. Cada recurso tiene un tipo y una descripción.
 */
export const RESOURCES = {
  // Materiales básicos
  madera: { id: 'madera', name: 'Madera', icon: '🪵', type: 'material', desc: 'Madera común para construcción y reparaciones.' },
  hierro: { id: 'hierro', name: 'Mineral de Hierro', icon: '⛏️', type: 'material', desc: 'Mineral básico para forja.' },
  hierbas: { id: 'hierbas', name: 'Hierbas Silvestres', icon: '🌿', type: 'material', desc: 'Hierbas para pociones y remedios.' },
  piel_lobo: { id: 'piel_lobo', name: 'Piel de Lobo', icon: '🐺', type: 'material', desc: 'Piel resistente, útil para armaduras ligeras.' },
  colmillo_afilado: { id: 'colmillo_afilado', name: 'Colmillo Afilado', icon: '🦷', type: 'material', desc: 'Material para dagas y armas punzantes.' },
  carne: { id: 'carne', name: 'Carne de Bestia', icon: '🍖', type: 'material', desc: 'Carne comestible tras cocinarla.' },

  // Materiales especiales
  acero_antiguo: { id: 'acero_antiguo', name: 'Acero Antiguo', icon: '⚙️', type: 'material', desc: 'Metal de civilizaciones perdidas.' },
  esencia_arcana: { id: 'esencia_arcana', name: 'Esencia Arcana', icon: '✨', type: 'material', desc: 'Residuo mágico concentrado.' },
  obsidiana_vorn: { id: 'obsidiana_vorn', name: 'Obsidiana de Vorn', icon: '🖤', type: 'material', desc: 'Piedra volcánica cargada de ira.' },
  esencia_divina: { id: 'esencia_divina', name: 'Esencia Divina', icon: '☀️', type: 'material', desc: 'Rastro de poder de una deidad.' },
  fragmento_ruptura: { id: 'fragmento_ruptura', name: 'Fragmento de Ruptura', icon: '💠', type: 'material', desc: 'Pedazo de realidad rota por la Era de la Ruptura.' },

  // Consumibles y otros
  suministros: { id: 'suministros', name: 'Suministros', icon: '📦', type: 'misc', desc: 'Provisiones básicas.' },
  informacion: { id: 'informacion', name: 'Información', icon: '📜', type: 'misc', desc: 'Rumores, mapas o secretos.' },
};

/**
 * Obtiene una zona por id.
 * @param {string} zoneId
 * @returns {object|undefined}
 */
export function getZone(zoneId) {
  return ZONES[zoneId];
}

/**
 * Obtiene una región por id.
 * @param {string} regionId
 * @returns {object|undefined}
 */
export function getRegion(regionId) {
  return REGIONS[regionId];
}

/**
 * Obtiene todas las zonas de una región.
 * @param {string} regionId
 * @returns {object[]}
 */
export function getZonesByRegion(regionId) {
  return Object.values(ZONES).filter(z => z.region === regionId);
}

/**
 * Obtiene todas las zonas asociadas a una historia.
 * @param {string} storyId
 * @returns {object[]}
 */
export function getZonesByStory(storyId) {
  return Object.values(ZONES).filter(z => z.storyId === storyId);
}

/**
 * Obtiene la zona inicial para una historia.
 * @param {string} storyId
 * @returns {string|null}
 */
export function getStartZoneForStory(storyId) {
  const zones = getZonesByStory(storyId);
  const hub = zones.find(z => z.type === 'hub');
  return hub ? hub.id : (zones[0]?.id || null);
}

/**
 * Obtiene los ids de todas las zonas.
 * @returns {string[]}
 */
export function getAllZoneIds() {
  return Object.keys(ZONES);
}

/**
 * Obtiene los ids de todas las regiones.
 * @returns {string[]}
 */
export function getAllRegionIds() {
  return Object.keys(REGIONS);
}

/**
 * Estados posibles de una zona y sus efectos en el mundo.
 */
export const ZONE_STATES = {
  safe: {
    id: 'safe',
    label: 'Segura',
    icon: '🛡️',
    color: '#2ecc71',
    travelMult: 1.0,
    dangerBonus: 0,
    priceMult: 1.0,
    lootMult: 1.0,
    resourceBonus: 0,
    encounterChance: 0.0,
    desc: 'La zona está tranquila. Viaje y comercio son normales.',
  },
  tense: {
    id: 'tense',
    label: 'Tensa',
    icon: '⚠️',
    color: '#f39c12',
    travelMult: 1.15,
    dangerBonus: 1,
    priceMult: 1.2,
    lootMult: 1.1,
    resourceBonus: 0,
    encounterChance: 0.15,
    desc: 'Facciones en conflicto. Precios altos y encuentros más probables.',
  },
  dangerous: {
    id: 'dangerous',
    label: 'Peligrosa',
    icon: '☠️',
    color: '#c0392b',
    travelMult: 1.3,
    dangerBonus: 2,
    priceMult: 1.0,
    lootMult: 1.35,
    resourceBonus: 1,
    encounterChance: 0.35,
    desc: 'Enemigos activos. Viaje arriesgado pero mejor botín y recursos.',
  },
  corrupted: {
    id: 'corrupted',
    label: 'Corrupta',
    icon: '🔮',
    color: '#9b59b6',
    travelMult: 1.4,
    dangerBonus: 2,
    priceMult: 0.9,
    lootMult: 1.5,
    resourceBonus: 2,
    encounterChance: 0.45,
    desc: 'Corrupción mágica. Enemigos alterados y recursos especiales.',
  },
  prosperous: {
    id: 'prosperous',
    label: 'Próspera',
    icon: '✨',
    color: '#f1c40f',
    travelMult: 0.9,
    dangerBonus: -1,
    priceMult: 0.85,
    lootMult: 1.0,
    resourceBonus: 1,
    encounterChance: 0.0,
    desc: 'Economía fuerte, mejores precios y más recursos.',
  },
  destroyed: {
    id: 'destroyed',
    label: 'Destruida',
    icon: '💀',
    color: '#2c3e50',
    travelMult: 2.0,
    dangerBonus: 3,
    priceMult: 2.0,
    lootMult: 0.5,
    resourceBonus: 0,
    encounterChance: 0.5,
    desc: 'Devastada por un evento de escala. Viajar y comerciar es difícil.',
  },
  ruins: {
    id: 'ruins',
    label: 'Ruinas',
    icon: '🏚️',
    color: '#7f8c8d',
    travelMult: 1.1,
    dangerBonus: 1,
    priceMult: 1.0,
    lootMult: 1.25,
    resourceBonus: 0,
    encounterChance: 0.25,
    desc: 'Restos antiguos con secretos, peligros y objetos de historia.',
  },
};

/**
 * Estado por defecto para nuevas zonas.
 * @returns {string}
 */
export function getDefaultZoneState() {
  return 'safe';
}

/**
 * Devuelve la definición de un estado de zona.
 * @param {string} stateId
 * @returns {object|undefined}
 */
export function getZoneState(stateId) {
  return ZONE_STATES[stateId];
}
