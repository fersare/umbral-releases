// ═══════════════════════════════════════════════════════════
// DATOS DE CLASES, HABILIDADES, ESPECIALIZACIONES Y TRANSFORMACIONES
// ═══════════════════════════════════════════════════════════

const CLASSES = {

  // ── CLASES BASE ──────────────────────────────────────────────

  guerrero: {
    icon: '⚔️',
    hp: 120, mp: 40, str: 14, mag: 6, agi: 10, vit: 13,
    label: 'Guerrero Invocado',
    quickSpell: 'Golpe Fuerte',
    // Backstory de invocación
    backstory: 'Moriste en el frente de batalla, lanza en mano, cubriendo la retirada de tus hombres. El último pensamiento fue que valió la pena. Valdris te invocó por eso — no por tu fuerza, sino por tu voluntad de no caer.',
    // Estilo de juego
    playstyle: 'Alta resistencia · Daño físico sostenido · Tanque',
    playstyleDesc: 'Absorbes castigo y devuelves el doble. Lento pero imposible de ignorar.',
    // Pasiva de combate
    passive: {
      id: 'bloqueo',
      name: 'Bloqueo',
      desc: '20% de probabilidad de reducir el daño recibido un 50%',
      icon: '🛡️',
    },
    // Acción exclusiva en Modo Libre
    freeModeAction: {
      id: 'guerrero_train',
      name: 'Entrenamiento Intenso',
      desc: 'Doble ganancia de stats',
      icon: '💪',
    },
    // Títulos por nivel
    titles: {
      1:  'Guerrero Invocado',
      5:  'Veterano de Valdris',
      10: 'Campeón del Umbral',
      15: 'Leyenda de Acero',
      20: 'El Inquebrantable',
    },
    // Stats visuales para barras (0-100)
    statBars: { str:88, mag:25, agi:50, vit:82, hp:90, mp:25 },
  },

  mago: {
    icon: '🔮',
    hp: 80, mp: 100, str: 7, mag: 16, agi: 9, vit: 8,
    label: 'Mago Invocado',
    quickSpell: 'Bola de Fuego',
    backstory: 'Un experimento de transmutación te consumió desde adentro. Tus últimas palabras fueron una ecuación. Valdris te invocó porque el mundo necesitaba alguien que entendiera que el poder tiene un precio — y que estuviera dispuesto a pagarlo.',
    playstyle: 'Daño mágico alto · Frágil · Control del campo',
    playstyleDesc: 'Un solo hechizo puede decidir el combate. Si sobrevives el primer turno.',
    passive: {
      id: 'reaccion_arcana',
      name: 'Reacción Arcana',
      desc: 'Los críticos mágicos aplican un estado aleatorio al enemigo (quemado, ralentizado o aturdido)',
      icon: '✨',
    },
    freeModeAction: {
      id: 'mago_meditate',
      name: 'Meditación Arcana',
      desc: 'Doble XP y MP máx al meditar',
      icon: '🧠',
    },
    titles: {
      1:  'Mago Invocado',
      5:  'Arcanista de Valdris',
      10: 'Maestro del Velo',
      15: 'Tejedor de Realidad',
      20: 'El Que Reescribe',
    },
    statBars: { str:22, mag:95, agi:45, vit:28, hp:45, mp:95 },
  },

  cazador: {
    icon: '🏹',
    hp: 95, mp: 50, str: 10, mag: 9, agi: 16, vit: 10,
    label: 'Cazador Invocado',
    quickSpell: 'Flecha Sombría',
    backstory: 'Te perdiste en una tormenta de nieve persiguiendo una presa que nunca encontraste. Nadie fue a buscarte. Valdris te invocó porque conoces lo que es estar solo en territorio hostil — y sobrevivir de todas formas.',
    playstyle: 'Velocidad · Críticos · Veneno',
    playstyleDesc: 'El primer golpe siempre es crítico. Lo que no matas rápido, lo envenas.',
    passive: {
      id: 'primer_golpe',
      name: 'Primer Golpe',
      desc: 'El primer ataque de cada combate es siempre crítico (×2)',
      icon: '🎯',
    },
    freeModeAction: {
      id: 'cazador_explore',
      name: 'Exploración Silenciosa',
      desc: 'Explora sin gastar acción',
      icon: '👣',
    },
    titles: {
      1:  'Cazador Invocado',
      5:  'Rastreador de Valdris',
      10: 'Sombra del Umbral',
      15: 'El Silencio que Mata',
      20: 'Depredador Eterno',
    },
    statBars: { str:52, mag:38, agi:95, vit:50, hp:62, mp:45 },
  },

  sanador: {
    icon: '✨',
    hp: 90, mp: 90, str: 8, mag: 13, agi: 10, vit: 11,
    label: 'Sanador Invocado',
    quickSpell: 'Pulso Vital',
    backstory: 'Moriste agotado, después de tres días sin dormir atendiendo una plaga que arrasó tu aldea. Salvaste a todos menos a ti. Valdris te invocó porque el mundo tiene demasiados guerreros y muy pocos que recuerden por qué vale la pena luchar.',
    playstyle: 'Sostenimiento · Curación · Soporte ofensivo',
    playstyleDesc: 'Difícil de matar. Cada ataque devuelve vida. El tiempo juega a tu favor.',
    passive: {
      id: 'robo_vital',
      name: 'Robo Vital',
      desc: 'Cada ataque básico recupera 8% del daño causado como HP',
      icon: '💚',
    },
    freeModeAction: {
      id: 'sanador_rest',
      name: 'Descanso Sagrado',
      desc: 'Recupera HP y MP al máximo',
      icon: '🌿',
    },
    titles: {
      1:  'Sanador Invocado',
      5:  'Guardián de Valdris',
      10: 'Luz del Umbral',
      15: 'El Que No Abandona',
      20: 'Alma Inextinguible',
    },
    statBars: { str:30, mag:75, agi:48, vit:65, hp:65, mp:88 },
  },

  // ── CLASES NUEVAS ────────────────────────────────────────────

  asesino: {
    icon: '🗡️',
    hp: 85, mp: 60, str: 12, mag: 8, agi: 18, vit: 7,
    label: 'Asesino Invocado',
    quickSpell: 'Golpe en las Sombras',
    backstory: 'Nadie sabe cómo moriste. Ni siquiera tú lo recuerdas con claridad — solo el frío, la oscuridad, y la certeza de que fue limpio. Valdris te invocó porque a veces el mundo necesita que alguien haga lo que otros no pueden nombrar.',
    playstyle: 'Críticos extremos · Evasión · Un golpe decisivo',
    playstyleDesc: 'Vives en el filo entre el primer golpe y el último. No hay término medio.',
    passive: {
      id: 'sombra_perpetua',
      name: 'Sombra Perpetua',
      desc: '15% de evasión pasiva. Al esquivar, el siguiente ataque hace +60% daño',
      icon: '🌑',
    },
    freeModeAction: {
      id: 'asesino_explore',
      name: 'Infiltración',
      desc: 'Explora y siempre encuentra oro o ítem raro',
      icon: '🕶️',
    },
    titles: {
      1:  'Asesino Invocado',
      5:  'Cuchillo de Valdris',
      10: 'El Nombre Borrado',
      15: 'Sombra del Umbral',
      20: 'El Que No Existió',
    },
    statBars: { str:68, mag:30, agi:100, vit:22, hp:52, mp:55 },
  },

  nigromante: {
    icon: '💀',
    hp: 75, mp: 120, str: 6, mag: 17, agi: 8, vit: 9,
    label: 'Nigromante Invocado',
    quickSpell: 'Toque de Muerte',
    backstory: 'Llevabas años hablando con los muertos antes de unirte a ellos. El cruce fue casi un alivio. Valdris te invocó porque el velo entre vida y muerte en este mundo es demasiado delgado — y necesitan a alguien que lo conozca de los dos lados.',
    playstyle: 'MP altísimo · Invocar muertos · Drenar vida',
    playstyleDesc: 'Cuanto más tiempo pasa el combate, más poderoso eres. Los muertos trabajan para ti.',
    passive: {
      id: 'drenaje_eterno',
      name: 'Drenaje Eterno',
      desc: 'Los enemigos con estados negativos (veneno, maldición) reciben +30% daño mágico',
      icon: '☠️',
    },
    freeModeAction: {
      id: 'nigromante_meditate',
      name: 'Comunión con los Muertos',
      desc: 'Medita y gana XP extra + ítem de historia aleatorio',
      icon: '🕯️',
    },
    titles: {
      1:  'Nigromante Invocado',
      5:  'Médium de Valdris',
      10: 'Señor del Velo',
      15: 'El Que Manda a los Muertos',
      20: 'La Muerte que Camina',
    },
    statBars: { str:18, mag:98, agi:35, vit:38, hp:38, mp:100 },
  },

  paladin: {
    icon: '🛡️',
    hp: 110, mp: 70, str: 11, mag: 12, agi: 8, vit: 14,
    label: 'Paladín Invocado',
    quickSpell: 'Golpe Sagrado',
    backstory: 'Moriste interponiendo tu cuerpo entre una espada y un desconocido. No lo conocías. No importaba. Valdris te invocó porque en un mundo donde todos buscan poder, alguien que simplemente protege es el arma más extraña de todas.',
    playstyle: 'Híbrido STR/MAG · Tanque sagrado · Resistencia',
    playstyleDesc: 'Golpeas con luz y absorbes con acero. Nunca el más fuerte — siempre el último en caer.',
    passive: {
      id: 'aura_sagrada',
      name: 'Aura Sagrada',
      desc: 'Reduce todos los estados negativos 1 turno antes. Inmune a Maldito.',
      icon: '✦',
    },
    freeModeAction: {
      id: 'paladin_rest',
      name: 'Vigilia Sagrada',
      desc: 'Descansa y elimina todos los estados negativos activos',
      icon: '🙏',
    },
    titles: {
      1:  'Paladín Invocado',
      5:  'Escudo de Valdris',
      10: 'Campeón de la Luz',
      15: 'Bastión del Umbral',
      20: 'El Último Escudo',
    },
    statBars: { str:65, mag:65, agi:35, vit:88, hp:82, mp:65 },
  },

  // ── CLASE EXCLUSIVA AISTAIR ────────────────────────────────────
  condenado: {
    icon: '⛓️',
    hp: 60, mp: 20, str: 7, mag: 5, agi: 7, vit: 6,
    label: 'Condenado',
    quickSpell: 'Golpe Desesperado',
    backstory: 'No eres un héroe. No tienes entrenamiento ni poderes ni ninguna razón para sobrevivir que no sea la rabia de saber que lo que te hicieron fue injusto. Eso tendrá que ser suficiente.',
    playstyle: 'Sin clase · Sin ventaja · Sin equipo',
    playstyleDesc: 'No tienes habilidades especiales. No tienes pasiva. Eres una persona normal en el lugar más letal del reino. Eso es todo.',
    passive: {
      id: 'ninguna',
      name: 'Sin Pasiva',
      desc: 'No tienes habilidades de clase. Lo que consigas en el dungeon será todo lo que tengas.',
      icon: '—',
    },
    freeModeAction: {
      id: 'condenado_rest',
      name: 'Aguantar',
      desc: 'Descanso básico. Sin bonificaciones.',
      icon: '💤',
    },
    titles: {
      1:  'Condenado',
      5:  'Sobreviviente del Piso 1',
      10: 'El Que No Debería Seguir Vivo',
      15: 'Pesadilla de Malrik',
      20: 'El Que Salió de Aistair',
    },
    statBars: { str:30, mag:20, agi:30, vit:25, hp:30, mp:15 },
  },

};


const CLASS_SKILLS = {
  guerrero: [
    { id:'g1', name:'Golpe Brutal',    icon:'💥', mp:8,  unlockLv:1, type:'atk',    power:1.9, effect:null,       desc:'Golpe físico devastador' },
    { id:'g2', name:'Torbellino',      icon:'🌀', mp:14, unlockLv:3, type:'atk2',   power:1.1, effect:null,       desc:'Dos golpes consecutivos' },
    { id:'g3', name:'Grito de Guerra', icon:'🗣️', mp:10, unlockLv:5, type:'buff',   power:0,   effect:'str_up',   desc:'STR+4 por 3 turnos' },
    { id:'g4', name:'Ejecución',       icon:'🩸', mp:18, unlockLv:8, type:'exec',   power:3.5, effect:null,       desc:'x3.5 daño si enemigo <35% HP' },
  ],
  mago: [
    { id:'m1', name:'Bola de Fuego',   icon:'🔥', mp:12, unlockLv:1, type:'mag',    power:2.2, effect:null,       desc:'Daño mágico de fuego' },
    { id:'m2', name:'Rayo Helado',     icon:'❄️', mp:16, unlockLv:3, type:'mag',    power:1.9, effect:'slow',     desc:'Daño + ralentiza enemigo' },
    { id:'m3', name:'Escudo Arcano',   icon:'🔵', mp:12, unlockLv:5, type:'shield', power:0,   effect:'shield',   desc:'Absorbe el próximo ataque' },
    { id:'m4', name:'Tormenta de Meteoros', icon:'☄️', mp:28, unlockLv:8, type:'mag', power:3.8, effect:null,    desc:'Daño mágico masivo' },
  ],
  cazador: [
    { id:'c1', name:'Flecha Sombría',  icon:'🏹', mp:8,  unlockLv:1, type:'atk',    power:1.7, effect:'poison',   desc:'Daño + envenena' },
    { id:'c2', name:'Trampa Explosiva',icon:'💣', mp:14, unlockLv:3, type:'atk',    power:2.1, effect:'stun',     desc:'Daño + posible stun' },
    { id:'c3', name:'Lluvia de Flechas',icon:'🌧️',mp:16, unlockLv:5, type:'multi',  power:0.9, effect:null,       desc:'3 impactos de 0.9x cada uno' },
    { id:'c4', name:'Tiro Mortal',     icon:'🎯', mp:20, unlockLv:8, type:'crit',   power:2.8, effect:null,       desc:'Crítico garantizado x2.8' },
  ],
  sanador: [
    { id:'s1', name:'Pulso Sagrado',   icon:'✨', mp:10, unlockLv:1, type:'mag',    power:1.6, effect:'lifesteal',desc:'Daño sagrado + cura 12HP' },
    { id:'s2', name:'Cura Mayor',      icon:'💚', mp:22, unlockLv:3, type:'heal',   power:0,   effect:'heal_big', desc:'Cura 50% del HP máximo' },
    { id:'s3', name:'Barrera Divina',  icon:'🛡️', mp:14, unlockLv:5, type:'barrier',power:0,   effect:'barrier',  desc:'Reduce 70% daño próximo turno' },
    { id:'s4', name:'Resurrección',    icon:'⚡', mp:0,  unlockLv:8, type:'passive',power:0,   effect:'revive',   desc:'Pasivo: revive con 40% HP (1 vez)' },
  ],
  asesino: [
    { id:'a1', name:'Sombra Veloz',      icon:'🌑', mp:8,  unlockLv:1, type:'atk',  power:1.8, effect:'poison',   desc:'Ataque rápido + envenena' },
    { id:'a2', name:'Golpe Doble',       icon:'🗡️', mp:12, unlockLv:3, type:'atk2', power:1.3, effect:null,       desc:'Dos golpes de 1.3x cada uno' },
    { id:'a3', name:'Paso de Sombras',   icon:'👣', mp:10, unlockLv:5, type:'evasion',power:0,  effect:'evasion',  desc:'80% evasión este turno' },
    { id:'a4', name:'Golpe Definitivo',  icon:'💀', mp:22, unlockLv:8, type:'crit',  power:4.0, effect:null,       desc:'Crítico ×4 si enemigo está envenenado' },
  ],
  nigromante: [
    { id:'n1', name:'Toque de Muerte',   icon:'💀', mp:12, unlockLv:1, type:'mag',   power:2.0, effect:'curse',    desc:'Daño oscuro + maldice al enemigo' },
    { id:'n2', name:'Drenar Alma',       icon:'🌑', mp:16, unlockLv:3, type:'mag',   power:1.7, effect:'lifesteal',desc:'Daño + roba 20HP del enemigo' },
    { id:'n3', name:'Invocar Espectro',  icon:'👻', mp:20, unlockLv:5, type:'summon',power:1.5, effect:'summon',   desc:'Invoca espectro que ataca 2 turnos' },
    { id:'n4', name:'Plaga de los Muertos',icon:'☠️',mp:30,unlockLv:8, type:'mag',   power:3.2, effect:'poison',   desc:'Daño masivo + envenena + maldice' },
  ],
  paladin: [
    { id:'p1', name:'Golpe Sagrado',     icon:'✦',  mp:10, unlockLv:1, type:'mag',   power:1.8, effect:null,       desc:'Daño físico-mágico combinado' },
    { id:'p2', name:'Escudo de Luz',     icon:'🛡️', mp:14, unlockLv:3, type:'barrier',power:0,  effect:'barrier',  desc:'Absorbe 60% del daño + cura 10HP' },
    { id:'p3', name:'Juicio Divino',     icon:'⚡', mp:18, unlockLv:5, type:'mag',   power:2.4, effect:'stun',     desc:'Daño sagrado + posible stun' },
    { id:'p4', name:'Martillo del Alba', icon:'🌅', mp:25, unlockLv:8, type:'mag',   power:3.0, effect:'heal_big', desc:'Daño ×3 + cura 30% HP propio' },
  ],
  // ── CLASE EXCLUSIVA AISTAIR — sin ventajas, sin habilidades ──
  condenado: [],
};

const SPEC_TREE = {
  guerrero: {
    tier1: [
      { id:'berserker', name:'Bersérker', icon:'🩸',
        desc:'La rabia es tu armadura. Cada golpe que recibes alimenta tu furia.',
        passive: { name:'Furia Sangrienta', icon:'🩸', desc:'Al recibir daño, STR +1 acumulable (máx +8) hasta fin de combate.' },
        statBonus: { str:3, vit:1 } },
      { id:'caballero', name:'Caballero', icon:'🛡️',
        desc:'Acero y honor. Proteges tanto como atacas.',
        passive: { name:'Postura Defensiva', icon:'🛡️', desc:'El bloqueo pasivo sube a 35% y reduce el daño un 60%.' },
        statBonus: { vit:3, str:1 } },
    ],
    tier2: {
      berserker: [
        { id:'campeón_abismo', name:'Campeón del Abismo', icon:'⚔️🌑',
          desc:'Cruzaste el límite. El dolor es combustible.',
          passive: { name:'Umbral de Dolor', icon:'⚔️', desc:'Por debajo del 30% HP, STR x1.5 y críticos al 40%.' },
          statBonus: { str:4, agi:2 } },
        { id:'titan_guerra', name:'Titán de la Guerra', icon:'💪',
          desc:'Tu cuerpo es un arma. Cada célula, una cicatriz.',
          passive: { name:'Cuerpo de Acero', icon:'💪', desc:'Inmune a Aturdido. HP máx +30 permanente al activar.' },
          statBonus: { str:2, vit:4 } },
      ],
      caballero: [
        { id:'guardian_umbral', name:'Guardián del Umbral', icon:'✦🛡️',
          desc:'Eres el último escudo antes de que el mundo se rompa.',
          passive: { name:'Último Bastión', icon:'✦', desc:'Al llegar a 1 HP, barrera automática por 2 turnos (1 vez por combate).' },
          statBonus: { vit:5, mag:1 } },
        { id:'paladin_acero', name:'Paladín de Acero', icon:'⚡🛡️',
          desc:'Luz y acero como una sola cosa. Ni la maldición te toca.',
          passive: { name:'Pureza de Acero', icon:'⚡', desc:'Cada bloqueo exitoso cura 8 HP.' },
          statBonus: { vit:3, str:3 } },
      ],
    },
  },
  mago: {
    tier1: [
      { id:'elementalista', name:'Elementalista', icon:'🔥',
        desc:'El fuego, el hielo, el rayo. Los elementos responden a tu nombre.',
        passive: { name:'Resonancia Elemental', icon:'🔥', desc:'Cada hechizo consecutivo del mismo tipo hace +15% daño acumulable.' },
        statBonus: { mag:3, agi:1 } },
      { id:'arcanista', name:'Arcanista', icon:'🌀',
        desc:'La magia pura. Sin forma, sin límite, sin precio conocido.',
        passive: { name:'Sobrecarga Arcana', icon:'🌀', desc:'10% de probabilidad de lanzar el hechizo gratis (sin coste de MP).' },
        statBonus: { mag:2, mp:20 } },
    ],
    tier2: {
      elementalista: [
        { id:'señor_tormenta', name:'Señor de la Tormenta', icon:'⚡',
          desc:'El cielo te obedece. El trueno no distingue entre amigo y enemigo.',
          passive: { name:'Tormenta Perpetua', icon:'⚡', desc:'Críticos mágicos encadenan un segundo hechizo de 50% del daño gratis.' },
          statBonus: { mag:4, agi:2 } },
        { id:'tejedor_escarcha', name:'Tejedor de Escarcha', icon:'❄️',
          desc:'El frío que ralentiza todo. El tiempo mismo se congela ante ti.',
          passive: { name:'Frío Eterno', icon:'❄️', desc:'Todo daño mágico aplica Ralentizado (1 turno). Acumulable.' },
          statBonus: { mag:3, vit:2 } },
      ],
      arcanista: [
        { id:'maestro_velo', name:'Maestro del Velo', icon:'🔮',
          desc:'Ves los hilos de la realidad. Puedes tirar de ellos.',
          passive: { name:'Visión del Velo', icon:'🔮', desc:'Primer hechizo de cada combate siempre crítico y sin coste de MP.' },
          statBonus: { mag:5, mp:15 } },
        { id:'transmutor', name:'Transmutor', icon:'⚗️',
          desc:'Conviertes una cosa en otra. El daño en cura. La debilidad en poder.',
          passive: { name:'Transmutación', icon:'⚗️', desc:'20% de convertir daño recibido en MP recuperado.' },
          statBonus: { mag:2, mp:25 } },
      ],
    },
  },
  cazador: {
    tier1: [
      { id:'depredador', name:'Depredador', icon:'🐆',
        desc:'Eres más rápido que tu presa. Siempre.',
        passive: { name:'Instinto Cazador', icon:'🐆', desc:'AGI +2 acumulable cada vez que matas un enemigo en combate (máx +6).' },
        statBonus: { agi:3, str:1 } },
      { id:'acechador', name:'Acechador', icon:'🌫️',
        desc:'Nunca te ven venir. Nunca saben de dónde.',
        passive: { name:'Sombra Constante', icon:'🌫️', desc:'Evasión base +10%. Al esquivar, el siguiente ataque ignora defensa.' },
        statBonus: { agi:2, mag:1 } },
    ],
    tier2: {
      depredador: [
        { id:'cazador_bestias', name:'Cazador de Bestias', icon:'🐉',
          desc:'Los monstruos te huelen. Huyen. O atacan, desesperados.',
          passive: { name:'Presa Mayor', icon:'🐉', desc:'Contra jefes y bestias, daño +40% y primer golpe crítico siempre.' },
          statBonus: { agi:3, str:3 } },
        { id:'veloz_sombra', name:'Veloz Sombra', icon:'💨',
          desc:'Un destello. Tres golpes. Ya no estás ahí.',
          passive: { name:'Torbellino de Sombras', icon:'💨', desc:'Ataque básico tiene 25% de golpear dos veces.' },
          statBonus: { agi:5, str:1 } },
      ],
      acechador: [
        { id:'asesino_fantasma', name:'Asesino Fantasma', icon:'👻',
          desc:'Tu nombre no existe. Tu rastro, tampoco.',
          passive: { name:'Sin Rastro', icon:'👻', desc:'Primer turno de cada combate eres intangible (0 daño recibido).' },
          statBonus: { agi:3, mag:2 } },
        { id:'maestro_venenos', name:'Maestro de Venenos', icon:'☠️',
          desc:'Conoces mil venenos. Usas exactamente el correcto.',
          passive: { name:'Veneno Virulento', icon:'☠️', desc:'Venenos hacen el doble de daño por turno y duran 1 turno más.' },
          statBonus: { agi:2, str:2 } },
      ],
    },
  },
  sanador: {
    tier1: [
      { id:'guardian', name:'Guardián', icon:'💚',
        desc:'La vida de los demás vale más que la tuya. Eso te da poder.',
        passive: { name:'Aura Vital', icon:'💚', desc:'Roba vital sube a 15% y cura también 5 MP por ataque.' },
        statBonus: { vit:3, mag:1 } },
      { id:'oraculo', name:'Oráculo', icon:'🌟',
        desc:'Ves el daño antes de que llegue. A veces puedes detenerlo.',
        passive: { name:'Presagio', icon:'🌟', desc:'15% de predecir el siguiente ataque enemigo y evitarlo completamente.' },
        statBonus: { mag:3, agi:1 } },
    ],
    tier2: {
      guardian: [
        { id:'alma_eterna', name:'Alma Eterna', icon:'✦💚',
          desc:'Has visto morir a suficiente gente. Ya no dejas que pase.',
          passive: { name:'Vínculo Vital', icon:'✦', desc:'Resurrección pasiva sube a 60% HP. Puede activarse 2 veces por partida.' },
          statBonus: { vit:4, mag:2 } },
        { id:'bastión_luz', name:'Bastión de Luz', icon:'🌅',
          desc:'La luz no ataca. Pero quema todo lo que la oscuridad construyó.',
          passive: { name:'Luz Purificadora', icon:'🌅', desc:'Cada curación también elimina 1 estado negativo del jugador.' },
          statBonus: { vit:3, mag:3 } },
      ],
      oraculo: [
        { id:'vidente', name:'Vidente', icon:'🔭',
          desc:'El futuro no es fijo. Pero tú lo ves antes que nadie.',
          passive: { name:'Visión Futura', icon:'🔭', desc:'Predecir sube a 30%. Al predecir, contraatacas por 40% del daño evitado.' },
          statBonus: { mag:4, agi:2 } },
        { id:'tejedor_destino', name:'Tejedor de Destino', icon:'🕸️',
          desc:'Los hilos del destino pasan por tus manos.',
          passive: { name:'Hilo de Vida', icon:'🕸️', desc:'Al curar, tienes 20% de curar el doble.' },
          statBonus: { mag:3, vit:2 } },
      ],
    },
  },
  asesino: {
    tier1: [
      { id:'sicario', name:'Sicario', icon:'🗡️',
        desc:'Un trabajo. Un precio. Sin preguntas.',
        passive: { name:'Objetivo Marcado', icon:'🗡️', desc:'El primer ataque de cada combate ignora defensa y hace daño puro.' },
        statBonus: { agi:2, str:2 } },
      { id:'espectro', name:'Espectro', icon:'👁️',
        desc:'No eres una persona. Eres una idea. Una sombra con voluntad.',
        passive: { name:'Forma de Niebla', icon:'👁️', desc:'Evasión sube a 25%. Al esquivar 2 veces seguidas, desapareces 1 turno.' },
        statBonus: { agi:3, mag:1 } },
    ],
    tier2: {
      sicario: [
        { id:'ejecutor', name:'Ejecutor', icon:'💀⚡',
          desc:'Eficiencia total. Sin desperdicios. Sin errores.',
          passive: { name:'Golpe Definitivo', icon:'💀', desc:'Ejecución: si el enemigo tiene <25% HP, siguiente ataque x5 daño.' },
          statBonus: { str:4, agi:2 } },
        { id:'sombra_roja', name:'Sombra Roja', icon:'🩸🌑',
          desc:'La sangre es tu rastro. Y tu combustible.',
          passive: { name:'Sed de Sangre', icon:'🩸', desc:'Cada crítico recupera 15 HP y aumenta AGI +1 hasta fin de combate.' },
          statBonus: { str:2, agi:4 } },
      ],
      espectro: [
        { id:'nombre_borrado', name:'El Nombre Borrado', icon:'🌑',
          desc:'No existes en ningún registro. Ni en la memoria de los que te ven.',
          passive: { name:'Inexistencia', icon:'🌑', desc:'Primera vez en HP crítico (<20%), te vuelves intangible 2 turnos.' },
          statBonus: { agi:4, mag:2 } },
        { id:'danza_sombras', name:'Danza de Sombras', icon:'🌀🌑',
          desc:'El combate es coreografía. Tú llevas el ritmo.',
          passive: { name:'Fluidez', icon:'🌀', desc:'Después de esquivar, siguiente ataque es doble golpe automático.' },
          statBonus: { agi:3, str:3 } },
      ],
    },
  },
  nigromante: {
    tier1: [
      { id:'medico_muerte', name:'Médico de la Muerte', icon:'🩺💀',
        desc:'Entiendes la muerte mejor que la vida. Por eso puedes revertirla.',
        passive: { name:'Anatomía Oscura', icon:'🩺', desc:'Drenar alma roba 30 HP en vez de 20. Funciona incluso en muertos vivientes.' },
        statBonus: { mag:2, vit:2 } },
      { id:'señor_muertos', name:'Señor de los Muertos', icon:'👑💀',
        desc:'Los muertos no descansan. Trabajan para ti.',
        passive: { name:'Ejército Espectral', icon:'👑', desc:'Invocar espectro dura 3 turnos y ataca 2 veces por turno.' },
        statBonus: { mag:3, mp:15 } },
    ],
    tier2: {
      medico_muerte: [
        { id:'alquimista_almas', name:'Alquimista de Almas', icon:'⚗️💀',
          desc:'Las almas son materia prima. La muerte, un proceso químico.',
          passive: { name:'Destilación', icon:'⚗️', desc:'Al matar un enemigo, recuperas 25% de tu HP y MP máximos.' },
          statBonus: { mag:3, vit:3 } },
        { id:'vampiro_arcano', name:'Vampiro Arcano', icon:'🧛',
          desc:'Cada muerte te alimenta. No necesitas descansar. Solo necesitas que haya más.',
          passive: { name:'Hambre Eterna', icon:'🧛', desc:'Drenaje Eterno sube a +50% y también se aplica a enemigos con HP bajo (<40%).' },
          statBonus: { mag:4, mp:10 } },
      ],
      señor_muertos: [
        { id:'liche', name:'Liche', icon:'☠️✦',
          desc:'Ya no eres del todo vivo. Pero tampoco del todo muerto.',
          passive: { name:'Forma Liche', icon:'☠️', desc:'Al llegar a 0 HP, continúas con 1 HP y MP completo durante 2 turnos (1 vez).' },
          statBonus: { mag:4, mp:20 } },
        { id:'nigromante_supremo', name:'Nigromante Supremo', icon:'💀✦',
          desc:'El velo entre mundos se abre a tu voluntad.',
          passive: { name:'Velo Abierto', icon:'💀', desc:'Todos los estados negativos del enemigo duran 1 turno más.' },
          statBonus: { mag:3, vit:2 } },
      ],
    },
  },
  paladin: {
    tier1: [
      { id:'cruzado', name:'Cruzado', icon:'⚔️✦',
        desc:'La fe como arma. La convicción como escudo.',
        passive: { name:'Golpe Sagrado Potenciado', icon:'⚔️', desc:'Golpe Sagrado hace +30% daño adicional contra enemigos con estados negativos.' },
        statBonus: { str:2, mag:2 } },
      { id:'templario', name:'Templario', icon:'🛡️✦',
        desc:'Eres el muro. Nada pasa. Nada.',
        passive: { name:'Muro Viviente', icon:'🛡️', desc:'Aura Sagrada también reduce daño recibido un 10% pasivo siempre.' },
        statBonus: { vit:3, str:1 } },
    ],
    tier2: {
      cruzado: [
        { id:'campeon_luz', name:'Campeón de la Luz', icon:'🌟⚔️',
          desc:'La oscuridad no tiene nombre para ti. Solo objetivo.',
          passive: { name:'Juicio Final', icon:'🌟', desc:'Martillo del Alba hace x1.5 daño adicional contra jefes y enemigos oscuros.' },
          statBonus: { str:3, mag:3 } },
        { id:'inquisidor', name:'Inquisidor', icon:'🔥✦',
          desc:'La pureza no se negocia. La herejía no se perdona.',
          passive: { name:'Purga Sagrada', icon:'🔥', desc:'Cada ataque tiene 20% de eliminar todos los buffs del enemigo.' },
          statBonus: { str:4, mag:2 } },
      ],
      templario: [
        { id:'ultimo_escudo', name:'El Último Escudo', icon:'🛡️💫',
          desc:'Cuando todo falla, queda el escudo. Siempre queda el escudo.',
          passive: { name:'Escudo Eterno', icon:'🛡️', desc:'Muro Viviente sube a 20%. Al bloquear con barrera, recupera 15 HP.' },
          statBonus: { vit:5, str:1 } },
        { id:'paladín_celestial', name:'Paladín Celestial', icon:'✦💫',
          desc:'La luz ya no es tuya. Tú eres suyo.',
          passive: { name:'Gracia Celestial', icon:'✦', desc:'Vigilia Sagrada cura HP completo y otorga barrera automática al inicio del combate.' },
          statBonus: { vit:3, mag:3 } },
      ],
    },
  },
};

const WORLD_SKILLS_POOL = {
  'rugido_abismo':  { id:'rugido_abismo',  name:'Rugido del Abismo', icon:'👁️', mp:15, type:'debuff',  power:0,   effect:'atk_down',   world:true, desc:'Aterroriza al enemigo: ATK -40%' },
  'velo_sombras':   { id:'velo_sombras',   name:'Velo de Sombras',   icon:'🌑', mp:12, type:'evasion', power:0,   effect:'evasion',     world:true, desc:'80% de evasión el próximo turno' },
  'marca_cazado':   { id:'marca_cazado',   name:'Marca del Cazado',  icon:'🔮', mp:10, type:'buff',    power:0,   effect:'dmg_up',      world:true, desc:'Siguiente ataque x1.8 de daño' },
  'furia_draconica':{ id:'furia_draconica',name:'Furia Dracónica',   icon:'🐉', mp:22, type:'buff',    power:0,   effect:'dragonrage',  world:true, desc:'STR+MAG x1.5 por 2 turnos' },
  'veneno_antiguo': { id:'veneno_antiguo', name:'Veneno Antiguo',    icon:'☠️', mp:8,  type:'dot',     power:0,   effect:'poison_strong',world:true,desc:'Envenena: -15HP por turno (3 turnos)' },
  'llama_eterna':   { id:'llama_eterna',   name:'Llama Eterna',      icon:'🕯️', mp:18, type:'mag',     power:2.6, effect:null,          world:true, desc:'Llama inextinguible, daño puro' },
  'abrazo_muerte':  { id:'abrazo_muerte',  name:'Abrazo de la Muerte',icon:'💀',mp:25, type:'atk',     power:4.0, effect:null,          world:true, desc:'Daño extremo. Cuesta 15% de tu HP' },
};

const TRANSFORMS_POOL = {
  'forma_umbral':     { id:'forma_umbral',     name:'Forma Umbral',        icon:'🌑', desc:'El poder del abismo se apodera de ti. Tu cuerpo se distorsiona entre la luz y la oscuridad.',      strBonus:6,  magBonus:6,  agiBonus:4,  vitBonus:0,  hpBonus:0,   mpBonus:30,  color:'#9b72cf' },
  'furia_berserker':  { id:'furia_berserker',  name:'Furia Bersérker',     icon:'🩸', desc:'La rabia ancestral rompe tus cadenas. Cada golpe lleva el peso de mil batallas olvidadas.',        strBonus:12, magBonus:0,  agiBonus:6,  vitBonus:4,  hpBonus:30,  mpBonus:0,   color:'#c0392b' },
  'ascension_divina': { id:'ascension_divina', name:'Ascensión Divina',    icon:'✦',  desc:'La luz te consume desde adentro. Por un instante eres más que humano, más que invocado.',          strBonus:2,  magBonus:10, agiBonus:2,  vitBonus:6,  hpBonus:20,  mpBonus:50,  color:'#d4af37' },
  'sombra_cazadora':  { id:'sombra_cazadora',  name:'Sombra Cazadora',     icon:'🌫️', desc:'Te fundes con las sombras. Tus movimientos se vuelven invisibles para el ojo no entrenado.',      strBonus:4,  magBonus:4,  agiBonus:14, vitBonus:0,  hpBonus:0,   mpBonus:20,  color:'#4a3060' },
  'dragón_primordial':{ id:'dragón_primordial',name:'Dragón Primordial',   icon:'🐉', desc:'La sangre del dragón despierta en tus venas. Escamas etéreas cubren tu piel. El fuego es tuyo.',  strBonus:10, magBonus:8,  agiBonus:2,  vitBonus:8,  hpBonus:50,  mpBonus:20,  color:'#e67e22' },
  'espectro_eterno':  { id:'espectro_eterno',  name:'Espectro Eterno',     icon:'👁️', desc:'Tu forma se vuelve parcialmente intangible. Los ataques físicos te atraviesan como niebla.',     strBonus:0,  magBonus:14, agiBonus:8,  vitBonus:0,  hpBonus:0,   mpBonus:60,  color:'#5dade2' },
};

export { CLASSES, CLASS_SKILLS, SPEC_TREE, WORLD_SKILLS_POOL, TRANSFORMS_POOL };

