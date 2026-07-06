// ═══════════════════════════════════════════════════════════
// DATOS DE HISTORIAS Y CATEGORIAS
// ═══════════════════════════════════════════════════════════

const STORIES_DATA = {
  // ── ESTÁNDAR ──
  eco: {
    id:'eco', title:'ECO', subtitle:'Eres el Séptimo',
    category:'estandar',
    tagline:'Seis invocados llegaron antes que tú. Todos fracasaron. Tú heredas sus poderes... y sus traumas.',
    tone:'Psicológico · Oscuro · Identidad fragmentada',
    icon:'👁️',
    available: true,
    chapters: ['El Último Ritual','La Voz que No Es Tuya','Fragmentos','El Eco que Quiere Vivir','Lo Que Hicieron Antes','El Séptimo Decide','Después del Séptimo'],
    modifiers: {
      xpMult: 1.6,
      startGold: 10,
      statMult: 0.85,
      startSkills: [],
      startItems: [{ name:'Fragmento del Primero', icon:'💎', desc:'Un eco del primer invocado. Calienta en tu mano como si tuviera vida propia.' }],
    },
    systemContext: `El mundo es Vaelith, que lleva 200 años invocando héroes. El jugador es el séptimo invocado. Los seis anteriores dejaron Ecos — memorias activas que viven dentro del jugador, dándole habilidades pero también traumas. El jugador sube de nivel más rápido que lo normal pero empieza más débil. Los Ecos tienen personalidad propia y a veces toman el control brevemente. En orden: Kael(guerrero), Lira(maga), Sael(niño), Vorn(traicionado/conflictivo), Sera(diplomática), Sexto(espejo del jugador). El mundo los recibió sin celebración — hay terror, no esperanza.`,
    zones: {
      altar_septimo:    { name:'Altar del Séptimo',    x:50, y:55, color:'#9b72cf', icon:'👁️', connections:['ciudad_vaelith','bosque_ecos'], desc:'Donde fuiste invocado. El suelo aún vibra con los seis anteriores.' },
      ciudad_vaelith:   { name:'Ciudad de Vaelith',    x:50, y:72, color:'#5dade2', icon:'🏙️', connections:['altar_septimo','mercado_sombras','templo_invocacion'], desc:'La ciudad que lleva 200 años esperando un héroe.' },
      bosque_ecos:      { name:'Bosque de los Ecos',   x:28, y:42, color:'#27ae60', icon:'🌲', connections:['altar_septimo','ruinas_kael'], desc:'Los árboles susurran con voces de los seis anteriores.' },
      ruinas_kael:      { name:'Ruinas de Kael',       x:15, y:25, color:'#aa8855', icon:'⚔️', connections:['bosque_ecos','torre_lira'], desc:'Lo que quedó del primer invocado. El guerrero que todo lo sacrificó.' },
      torre_lira:       { name:'Torre de Lira',        x:30, y:10, color:'#cc88ff', icon:'🔮', connections:['ruinas_kael','abismo_vorn'], desc:'La maga que reescribió las leyes de la magia antes de perderse.' },
      abismo_vorn:      { name:'Abismo de Vorn',       x:62, y:15, color:'#cc4422', icon:'🕳️', connections:['torre_lira','cima_sera'], desc:'El traicionado. Aquí su rabia abrió una grieta en el mundo.' },
      cima_sera:        { name:'Cima de Sera',         x:80, y:22, color:'#ffd700', icon:'🕊️', connections:['abismo_vorn','mercado_sombras'], desc:'La diplomática construyó paz aquí. Y fue consumida por ello.' },
      mercado_sombras:  { name:'Mercado de Sombras',   x:75, y:60, color:'#886644', icon:'🏪', connections:['ciudad_vaelith','cima_sera','camara_sexto'], desc:'Donde se comercia con memorias y poderes de los caídos.' },
      templo_invocacion:{ name:'Templo de Invocación', x:35, y:72, color:'#d4af37', icon:'🏛️', connections:['ciudad_vaelith','espejo_sael'], desc:'El origen del ritual. Aquí comenzó todo hace 200 años.' },
      espejo_sael:      { name:'Jardín de Sael',       x:18, y:62, color:'#88ffcc', icon:'🌸', connections:['templo_invocacion','bosque_ecos'], desc:'El niño invocado que nunca quiso ser héroe. Su jardín aún florece.' },
      camara_sexto:     { name:'Cámara del Sexto',     x:88, y:45, color:'#ff88aa', icon:'🪞', connections:['mercado_sombras'], desc:'El espejo del jugador. El más peligroso de todos.' },
    },
    startZone: 'altar_septimo',
  },

  dios_roto: {
    id:'dios_roto', title:'DIOS ROTO', subtitle:'Caíste desde Arriba',
    category:'estandar',
    tagline:'Eras una deidad. Algo te derribó. Ahora vives en un cuerpo humano sin recuerdos... pero el poder regresa.',
    tone:'Épico · Crisis de identidad · Grandioso por fuera',
    icon:'✦',
    available: true,
    chapters: ['Carne','Versiones','El Archivo','Lo Que Derribó a un Dios','Elegir Quién Ser','El Precio de Recordar','Un Dios que Cayó por Algo'],
    modifiers: {
      xpMult: 0.7,
      startGold: 40,
      statMult: 1.4,
      startSkills: [],
      startItems: [{ name:'Fragmento de Divinidad', icon:'⚡', desc:'Un pedazo de lo que fuiste. Vibra con un poder que no reconoces pero que te reconoce a ti.' }],
    },
    systemContext: `El mundo es Aeturnis donde los dioses son reales, visibles y políticos. El jugador ERA una deidad que desapareció hace 33 años. Ahora en cuerpo humano sin recuerdos. Tres facciones: Justicieros(lo veneran), Temerosos(lo temen), Exterminadores(quieren matarlo). El antagonista es SORVAEL, dios plateado que tomó su lugar. El poder divino explota de forma DESCONTROLADA en momentos de crisis (HP<30% o decisiones épicas). Con cada fragmento de memoria recuperado el poder se estabiliza. El jugador puede elegir qué versión de sí mismo reconstruir.`,
    zones: {
      llanura_caida:    { name:'Llanura de la Caída',  x:50, y:58, color:'#9b72cf', icon:'✦', connections:['ciudad_mortales','templo_sorvael'], desc:'Donde el dios cayó. El cráter todavía humea.' },
      ciudad_mortales:  { name:'Ciudad de los Mortales',x:50, y:78, color:'#5dade2', icon:'🏙️', connections:['llanura_caida','barrio_justicieros','mercado_dioses'], desc:'Los mortales que te veneraron, temen o quieren destruirte.' },
      barrio_justicieros:{ name:'Barrio de Justicieros',x:28, y:68, color:'#ffd700', icon:'⚖️', connections:['ciudad_mortales','archivo_divino'], desc:'Los que te veneran y esperan que recuerdes quién eras.' },
      templo_sorvael:   { name:'Templo de Sorvael',    x:72, y:40, color:'#c0c0c0', icon:'🏛️', connections:['llanura_caida','cumbre_dioses'], desc:'El dios plateado que tomó tu lugar. Su poder se construyó sobre tu ausencia.' },
      archivo_divino:   { name:'Archivo Divino',       x:22, y:45, color:'#cc8844', icon:'📚', connections:['barrio_justicieros','raiz_memoria'], desc:'33 años de historia sin ti. Todo está aquí, si puedes leerlo.' },
      raiz_memoria:     { name:'Raíz de Memoria',      x:15, y:28, color:'#88ccff', icon:'🌿', connections:['archivo_divino','abismo_caida'], desc:'Donde los fragmentos de tu divinidad quedaron atrapados.' },
      cumbre_dioses:    { name:'Cumbre de los Dioses', x:80, y:18, color:'#ffffaa', icon:'⛰️', connections:['templo_sorvael','trono_antiguo'], desc:'La asamblea divina. Te declararon muerto hace 33 años.' },
      trono_antiguo:    { name:'Trono Antiguo',        x:60, y:8,  color:'#d4af37', icon:'👑', connections:['cumbre_dioses'], desc:'Tu trono. Vacío. Esperando.' },
      mercado_dioses:   { name:'Mercado de Poderes',   x:72, y:72, color:'#cc4422', icon:'🔮', connections:['ciudad_mortales','exterminadores'], desc:'Se comercia con fragmentos de poder divino. Incluido el tuyo.' },
      exterminadores:   { name:'Guarida Exterminadora',x:35, y:30, color:'#884444', icon:'💀', connections:['archivo_divino','mercado_dioses'], desc:'Los que llevan 33 años cazando lo que queda de ti.' },
      abismo_caida:     { name:'Abismo de la Caída',   x:8,  y:15, color:'#440044', icon:'🕳️', connections:['raiz_memoria'], desc:'El lugar exacto donde algo te derribó. La respuesta está aquí.' },
    },
    startZone: 'llanura_caida',
  },

  cicatriz: {
    id:'cicatriz', title:'CICATRIZ', subtitle:'El Mundo Te Recuerda',
    category:'estandar',
    tagline:'Cada muerte deja una marca que el mundo puede leer. Cuantas más, más te temen... y más te cazan.',
    tone:'Oscuro · Brutal · Supervivencia',
    icon:'🩸',
    available: true,
    chapters: ['La Primera Marca','Los Que Leen Carne','El Mercado de Cicatrices','Cazadores de Marcados','Lo Que Cuesta Vivir','El Coleccionista','Más Allá de la Última Marca'],
    modifiers: {
      xpMult: 1.2,
      startGold: 20,
      statMult: 1.0,
      startSkills: [],
      startItems: [{ name:'Espejo Roto', icon:'🪞', desc:'Refleja tus cicatrices. Cada una cuenta una muerte.' }],
    },
    systemContext: `El mundo de Velcarn puede LEER las cicatrices del jugador — cada muerte deja una marca física visible que cualquiera puede interpretar. El jugador resucita tras cada muerte pero con una nueva cicatriz permanente. Cuantas más cicatrices, más lo temen y más lo cazan "coleccionistas de marcados". El jugador empieza con 0 cicatrices. Las cicatrices también dan poder acumulativo. El antagonista es El Coleccionista — un ser que lleva siglos cosechando marcados.`,
    zones: {
      aldea_inicio:     { name:'Aldea de Entrada',     x:50, y:65, color:'#886644', icon:'🏘️', connections:['mercado_cicatrices','camino_cazadores'], desc:'El primer lugar que leyó tus marcas. Ahora te miran diferente.' },
      mercado_cicatrices:{ name:'Mercado de Marcados', x:32, y:48, color:'#cc8844', icon:'🏪', connections:['aldea_inicio','templo_lectores','guarida_marcados'], desc:'Aquí se compran y venden marcas. El negocio más oscuro del mundo.' },
      camino_cazadores: { name:'Camino de los Cazadores',x:68, y:48, color:'#cc4422', icon:'🗡️', connections:['aldea_inicio','fortaleza_coleccionista'], desc:'Los que rastrean marcados. Llevan días siguiéndote.' },
      templo_lectores:  { name:'Templo de los Lectores',x:20, y:28, color:'#5588cc', icon:'🏛️', connections:['mercado_cicatrices','archivo_muertes'], desc:'Solo ellos pueden leer el significado completo de tus marcas.' },
      guarida_marcados: { name:'Guarida de Marcados',  x:45, y:32, color:'#884444', icon:'🕳️', connections:['mercado_cicatrices','pico_resistencia'], desc:'Los que llevan más marcas que tú. Tu única posible alianza.' },
      archivo_muertes:  { name:'Archivo de Muertes',   x:12, y:15, color:'#440044', icon:'📚', connections:['templo_lectores'], desc:'Cada muerte en Velcarn queda registrada. Incluidas las tuyas.' },
      pico_resistencia: { name:'Pico de Resistencia',  x:60, y:18, color:'#558855', icon:'⛰️', connections:['guarida_marcados','fortaleza_coleccionista'], desc:'Los que luchan para abolir el sistema de marcas. O usarlo para liberarse.' },
      fortaleza_coleccionista:{ name:'Fortaleza del Coleccionista',x:82, y:28, color:'#ff4444', icon:'🏰', connections:['camino_cazadores','pico_resistencia'], desc:'El que lleva siglos cosechando marcados. Tu destino final.' },
    },
    startZone: 'aldea_inicio',
  },

  maldicion: {
    id:'maldicion', title:'MALDICIÓN HEREDADA', subtitle:'El Pecado del Rey es Tuyo',
    category:'estandar',
    tagline:'Te usaron para cargar la maldición del monarca. Tienes días antes de que te consuma.',
    tone:'Oscuro · Urgencia · Traición desde el inicio',
    icon:'☠️',
    available: true,
    chapters: ['El Peso del Rey','Siete Días','Lo Que la Maldición Sabe','El Precio Real','Contra el Reloj','La Raíz del Mal','Romper la Cadena'],
    modifiers: {
      xpMult: 1.3,
      startGold: 5,
      statMult: 0.9,
      startSkills: [],
      startItems: [{ name:'Marca de la Maldición', icon:'💀', desc:'Arde en tu pecho. Cuenta regresiva visible para quienes pueden ver el mal.' }],
    },
    systemContext: `El rey de Aldenmoor transfirió su maldición ancestral al jugador sin su consentimiento justo al convocarlo. El jugador tiene exactamente 21 días narrativos antes de ser consumido. La maldición da acceso a poderes oscuros pero corroe el cuerpo. El rey ahora está a salvo y quiere que el jugador "desaparezca" antes de que la verdad salga. El jugador empieza con un marcador de urgencia — cada capítulo consume días. La única forma de romperla es encontrar la fuente original de la maldición, enterrada hace 300 años.`,
    zones: {
      palacio_aldenmoor:{ name:'Palacio de Aldenmoor', x:50, y:55, color:'#d4af37', icon:'👑', connections:['ciudad_baja','biblioteca_maldita','caminos_reino'], desc:'Donde el rey te usó. La traición comenzó aquí.' },
      ciudad_baja:      { name:'Ciudad Baja',          x:38, y:72, color:'#5dade2', icon:'🏙️', connections:['palacio_aldenmoor','mercado_negro'], desc:'La gente que no sabe que su rey te condenó por ellos.' },
      biblioteca_maldita:{ name:'Biblioteca Maldita',  x:28, y:38, color:'#cc8844', icon:'📚', connections:['palacio_aldenmoor','raiz_maldicion'], desc:'300 años de registros de la maldición ancestral. Las respuestas están aquí.' },
      caminos_reino:    { name:'Caminos del Reino',    x:72, y:45, color:'#886644', icon:'🛤️', connections:['palacio_aldenmoor','torre_vigia','pueblo_maldito'], desc:'El reino que el rey sacrificó para salvar. Su ignorancia es real.' },
      raiz_maldicion:   { name:'Raíz de la Maldición',x:15, y:22, color:'#884444', icon:'🌑', connections:['biblioteca_maldita','abismo_origen'], desc:'Donde la maldición nació hace 300 años. Nadie ha llegado y vuelto.' },
      mercado_negro:    { name:'Mercado Negro',        x:25, y:62, color:'#440044', icon:'🏪', connections:['ciudad_baja','aliados_sombra'], desc:'Los que comercian con alivio temporal para maldiciones. A precio.' },
      torre_vigia:      { name:'Torre Vigía',          x:78, y:30, color:'#5588cc', icon:'🗼', connections:['caminos_reino','frontera_oscura'], desc:'Desde aquí se puede ver cuánto tiempo te queda. Si te atreves a mirar.' },
      pueblo_maldito:   { name:'Pueblo Maldito',       x:82, y:65, color:'#cc4422', icon:'🏚️', connections:['caminos_reino'], desc:'Los que sufrieron la maldición antes. Sobrevivientes o advertencias.' },
      aliados_sombra:   { name:'Alianza de Sombra',    x:42, y:42, color:'#9b72cf', icon:'🤝', connections:['mercado_negro','biblioteca_maldita'], desc:'Enemigos del rey que quieren tu supervivencia por sus propias razones.' },
      abismo_origen:    { name:'Abismo del Origen',    x:8,  y:8,  color:'#220022', icon:'🕳️', connections:['raiz_maldicion'], desc:'El corazón de 300 años de maldición. La única salida real.' },
      frontera_oscura:  { name:'Frontera Oscura',      x:92, y:15, color:'#664422', icon:'🌑', connections:['torre_vigia'], desc:'Donde la maldición intenta salir del reino. Si llegas tarde, es tarde.' },
    },
    startZone: 'palacio_aldenmoor',
  },

  excavacion: {
    id:'excavacion', title:'EXCAVACIÓN', subtitle:'Caíste hasta el Fondo',
    category:'estandar',
    tagline:'No llegaste al reino brillante. Caíste a la Capa 7 — las ruinas de una civilización enterrada a propósito.',
    tone:'Oscuro · Misterio · Sin retorno fácil',
    icon:'⛏️',
    available: true,
    chapters: ['Capa 7','Los Que Nunca Subieron','Lo Que Fue Enterrado','Arqueología del Horror','La Capa que Respira','Por Qué Lo Enterraron','La Superficie No Está Lista'],
    modifiers: {
      xpMult: 1.4,
      startGold: 0,
      statMult: 0.8,
      startSkills: [],
      startItems: [{ name:'Linterna de Hueso', icon:'🕯️', desc:'La única fuente de luz en la Capa 7. Nunca dejes que se apague.' }],
    },
    systemContext: `El jugador cayó a la Capa 7 — las ruinas de una civilización pre-existente que el mundo de arriba enterró deliberadamente. No hay luz solar. Los habitantes llevan generaciones aquí y tienen su propia cultura, idioma fragmentado y formas de sobrevivir. El jugador es el primero en "caer" en 200 años. Para subir debe atravesar las capas 6, 5, 4, 3, 2 y 1 — cada una más perturbadora que la anterior. Lo que fue enterrado tiene razones para seguir enterrado. El mundo de arriba sabe que el jugador está ahí y no quiere que regrese con lo que puede encontrar.`,
    zones: {
      capa7_entrada:    { name:'Capa 7 — Entrada',     x:50, y:55, color:'#886644', icon:'⛏️', connections:['asentamiento_bajo','tunel_capa6','ruinas_enterradas'], desc:'Donde caíste. El único punto de entrada en 200 años.' },
      asentamiento_bajo:{ name:'Asentamiento Bajo',    x:35, y:68, color:'#5588cc', icon:'🏘️', connections:['capa7_entrada','mercado_profundo'], desc:'Los que llevan generaciones aquí. Te miran como si fueras un fantasma.' },
      ruinas_enterradas:{ name:'Ruinas Enterradas',    x:68, y:45, color:'#aa8855', icon:'🏚️', connections:['capa7_entrada','archivo_prohibido'], desc:'La civilización que fue enterrada. Sus razones empiezan a ser claras.' },
      tunel_capa6:      { name:'Túnel a Capa 6',       x:50, y:30, color:'#cc4422', icon:'🕳️', connections:['capa7_entrada','capa6_borde'], desc:'El camino hacia arriba. Más perturbador que hacia abajo.' },
      mercado_profundo: { name:'Mercado Profundo',     x:22, y:55, color:'#664422', icon:'🏪', connections:['asentamiento_bajo','artesanos_luz'], desc:'Economía sin luz solar. Completamente autocontenida. Completamente extraña.' },
      archivo_prohibido:{ name:'Archivo Prohibido',    x:80, y:30, color:'#440044', icon:'📚', connections:['ruinas_enterradas','razon_entierro'], desc:'Por qué los enterraron. Escrito por los propios enterrados.' },
      artesanos_luz:    { name:'Artesanos de Luz',     x:15, y:38, color:'#ffd700', icon:'🕯️', connections:['mercado_profundo','capa7_entrada'], desc:'Los que fabrican luz en la oscuridad. Llevan 7 generaciones haciéndolo.' },
      capa6_borde:      { name:'Borde de Capa 6',      x:50, y:12, color:'#cc8844', icon:'⬆️', connections:['tunel_capa6'], desc:'Lo que hay en Capa 6 hace que Capa 7 parezca segura.' },
      razon_entierro:   { name:'La Razón del Entierro',x:85, y:12, color:'#220022', icon:'☠️', connections:['archivo_prohibido'], desc:'Lo que fue enterrado tiene razones para seguir enterrado. Aquí están.' },
    },
    startZone: 'capa7_entrada',
  },

  replica: {
    id:'replica', title:'RÉPLICA', subtitle:'Eres el Tercero',
    category:'estandar',
    tagline:'Dos personas con tu cara llegaron antes. Una fue héroe. La otra, el mayor villano que este mundo ha visto.',
    tone:'Identidad · Oscuro · Decisión de quién ser',
    icon:'🪞',
    available: true,
    chapters: ['La Cara Conocida','Dos Legados','Lo Que Dejaron','El Precio de un Nombre','Ni Héroe Ni Villano','La Tercera Opción','Romper el Espejo'],
    modifiers: {
      xpMult: 1.0,
      startGold: 25,
      statMult: 1.0,
      startSkills: [],
      startItems: [{ name:'Retrato Doble', icon:'🖼️', desc:'Dos caras iguales a la tuya. Una con corona, la otra con cadenas.' }],
    },
    systemContext: `El mundo Dravenn vio llegar dos personas con la cara del jugador hace 50 años — el Primero se convirtió en el héroe más grande, el Segundo en el mayor villano. Ambos desaparecieron el mismo día misteriosamente. El jugador es el Tercero. El mundo no sabe cómo reaccionar — algunos lo veneran, otros lo temen, otros quieren usarlo. Hay facciones del héroe y del villano que reclaman lealtad. El jugador puede elegir reconstruir el legado de uno, construir el suyo propio, o descubrir por qué los dos anteriores desaparecieron juntos — que es la verdadera historia.`,
  },

  precio_reino: {
    id:'precio_reino', title:'EL PRECIO DEL REINO', subtitle:'Para Salvar Uno, Destruir Otro',
    category:'estandar',
    tagline:'La condición del ritual fue clara desde el principio. Solo que nadie te la dijo.',
    tone:'Oscuro · Moral · Sin villano externo',
    icon:'⚖️',
    available: true,
    chapters: ['El Contrato','Lo Que No Te Dijeron','El Otro Mundo','Caras del Costo','La Balanza','No Hay Inocentes','El Precio Final'],
    modifiers: {
      xpMult: 0.9,
      startGold: 30,
      statMult: 1.1,
      startSkills: [],
      startItems: [{ name:'Contrato del Ritual', icon:'📜', desc:'Firmado en tu nombre sin tu presencia. La letra pequeña es terrible.' }],
    },
    systemContext: `El ritual que trajo al jugador a Vaelmoor funciona consumiendo energía de un mundo paralelo habitado. Cada acto del jugador en este mundo drena lentamente al otro. El jugador lo descubre gradualmente — primero rumores, luego evidencia, finalmente certeza. No hay villano: el reino lo hizo conscientemente porque no había otra opción. El dilema central es si el jugador continúa (condenando al otro mundo) o busca otra solución que puede no existir. Cada decisión moral tiene peso literal — el sistema rastrea cuánto daño colateral ha causado la presencia del jugador.`,
  },

  sistema_roto: {
    id:'sistema_roto', title:'EL SISTEMA ESTÁ ROTO', subtitle:'ERROR: NULL',
    category:'estandar',
    tagline:'Tu clase dice "¿¿??". Tu habilidad se llama "Undefined". Los administradores divinos llevan tres capítulos sin arreglarte.',
    tone:'Cómico · Absurdo · Meta',
    icon:'⚠️',
    available: true,
    chapters: ['ERROR 404: Héroe no encontrado','Ticket #00847','Parche de Emergencia','El Bug se Expande','Escalado a Soporte Divino','Hotfix Divino','La Feature era el Bug'],
    modifiers: {
      xpMult: 1.5,
      startGold: 999,
      statMult: 1.0,
      startSkills: [],
      startItems: [
        { name:'[UNDEFINED]', icon:'⚠️', desc:'Un objeto. Probablemente. El sistema no está seguro.' },
        { name:'Manual del Sistema (Corrupto)', icon:'📕', desc:'Páginas ilegibles excepto una frase: "esto no debería pasar".' },
      ],
    },
    systemContext: `El Sistema divino que gestiona niveles, clases y habilidades tiene un bug crítico con el jugador. Su clase es "ERROR_CLASS_NULL", su habilidad especial se llama "undefined()" y sus stats fluctúan aleatoriamente. Los Administradores Divinos (deidades menores que gestionan el sistema) llevan capítulos intentando parcharlo y empeorando todo. El tono es CÓMICO Y META — el jugador y los NPCs son conscientes del absurdo. Los bugs producen efectos ridículos pero a veces increíblemente poderosos. La historia culmina cuando el jugador descubre que el bug es intencional.`,
    zones: {
      spawn_roto:       { name:'[SPAWN_POINT_ERROR]',  x:50, y:55, color:'#ff4444', icon:'⚠️', connections:['ciudad_tutorial','zona_undefined'], desc:'Donde apareciste. El sistema registró tu llegada como ERROR 404.' },
      ciudad_tutorial:  { name:'Ciudad Tutorial',      x:50, y:72, color:'#5dade2', icon:'🏙️', connections:['spawn_roto','mercado_glitches','templo_admins'], desc:'La ciudad diseñada para enseñarle al héroe las reglas. Las reglas no te aplican.' },
      zona_undefined:   { name:'Zona UNDEFINED',       x:28, y:40, color:'#aa88ff', icon:'❓', connections:['spawn_roto','bug_mayor'], desc:'Una zona que no debería existir. El sistema lleva 3 parches intentando borrarla.' },
      templo_admins:    { name:'Templo de los Admins', x:72, y:40, color:'#ffd700', icon:'🏛️', connections:['ciudad_tutorial','sala_servidores'], desc:'Las deidades menores que gestionan el sistema. En reunión de emergencia por tu culpa.' },
      mercado_glitches: { name:'Mercado de Glitches',  x:25, y:62, color:'#cc8844', icon:'🏪', connections:['ciudad_tutorial','zona_undefined'], desc:'Donde se venden bugs como si fueran features. Algunos son mejores que habilidades reales.' },
      bug_mayor:        { name:'Bug Mayor',            x:18, y:22, color:'#cc4422', icon:'💥', connections:['zona_undefined','core_sistema'], desc:'El error del que tú eres síntoma. O quizás la causa.' },
      sala_servidores:  { name:'Sala de Servidores',   x:80, y:22, color:'#88ccff', icon:'💾', connections:['templo_admins','origen_bug'], desc:'Donde corre el mundo. Literalmente. Hay un ventilador.' },
      core_sistema:     { name:'Core del Sistema',     x:40, y:10, color:'#440044', icon:'⚙️', connections:['bug_mayor','origen_bug'], desc:'El corazón del sistema divino. Aquí está la verdad del bug intencional.' },
      origen_bug:       { name:'Origen del Bug',       x:68, y:8,  color:'#220022', icon:'🔴', connections:['sala_servidores','core_sistema'], desc:'La razón por la que el bug existe. Y por qué nadie lo ha arreglado realmente.' },
    },
    startZone: 'spawn_roto',
  },

  reputacion: {
    id:'reputacion', title:'REPUTACIÓN IMPOSIBLE', subtitle:'Alguien Más Usa Tu Cara',
    category:'estandar',
    tagline:'Llevas tres días aquí y ya tienes leyendas de hazañas que no hiciste.',
    tone:'Cómico · Absurdo · Social',
    icon:'😈',
    available: true,
    chapters: ['El Famoso Desconocido','¿Tú Hiciste Qué?','El Impostol de Tu Cara','La Reputación Crece Sola','Tres Compromisos Rotos','Cara a Cara con el Otro Tú','Quién es Quién al Final'],
    modifiers: {
      xpMult: 1.1,
      startGold: 15,
      statMult: 0.9,
      startSkills: [],
      startItems: [{ name:'Cartel de Se Busca (Tuyo)', icon:'📋', desc:'Tu cara. Hazañas que no recuerdas haber hecho. Recompensa considerable.' }],
    },
    systemContext: `Alguien con la descripción exacta del jugador estuvo en este mundo antes — y dejó una reputación legendaria, absurda y contradictoria. En cada pueblo nuevo hay versiones distintas de "lo que hizo el forastero de cabello blanco": venció a un dragón, robó al rey, salvó un orfanato en llamas, rompió tres compromisos matrimoniales y fundó una religión por accidente. El jugador debe navegar esta reputación imposible — puede usarla a su favor o intentar desmentirla. El doble real existe y aún está en algún lugar del mundo, acumulando más leyendas.`,
  },

  paralelo: {
    id:'paralelo', title:'PARALELO', subtitle:'La Vida Que No Tomaste',
    category:'estandar',
    tagline:'En este mundo existe una versión de ti que tomó todas las decisiones que tú no tomaste.',
    tone:'Emocional · Introspectivo · Melancólico',
    icon:'🌀',
    available: true,
    chapters: ['El Espejo que Camina','Sus Decisiones, Tu Cara','Lo Que Él Construyó','Lo Que Tú Perdiste','Dos Versiones del Mismo Error','La Convergencia','Una Sola Versión Puede Quedarse'],
    modifiers: {
      xpMult: 1.0,
      startGold: 20,
      statMult: 1.0,
      startSkills: [],
      startItems: [{ name:'Fotografía Imposible', icon:'🖼️', desc:'Una imagen de ti en un momento que no viviste. Sonríes.' }],
    },
    systemContext: `En el mundo Mireth existe "El Paralelo" — una versión del jugador que tomó las decisiones que él evitó en su vida real. Tiene el trabajo que el jugador dejó, las relaciones que nunca construyó, la vida que eligió no vivir. El jugador debe convivir con esta versión de sí mismo mientras ambos intentan salvar el mundo. El conflicto no es violento — es la incomodidad de ver lo que podrías haber sido. Al final, el mundo solo puede sostener a uno de los dos. La historia es un duelo emocional, no físico.`,
    zones: {
      punto_llegada:    { name:'Punto de Llegada',     x:50, y:58, color:'#9b72cf', icon:'🌀', connections:['ciudad_mireth','cruce_caminos'], desc:'Donde apareciste. Él también estuvo aquí. Hace exactamente 3 años.' },
      ciudad_mireth:    { name:'Ciudad de Mireth',     x:50, y:75, color:'#5dade2', icon:'🏙️', connections:['punto_llegada','barrio_su_vida','plaza_convergencia'], desc:'Su ciudad. Los que lo conocen te miran como si ya te conocieran.' },
      barrio_su_vida:   { name:'Su Barrio',            x:28, y:65, color:'#27ae60', icon:'🏘️', connections:['ciudad_mireth','trabajo_que_dejo'], desc:'El lugar donde construyó la vida que tú no quisiste.' },
      cruce_caminos:    { name:'Cruce de Caminos',     x:72, y:45, color:'#cc8844', icon:'🛤️', connections:['punto_llegada','zona_conflicto','mirador_eleccion'], desc:'Donde sus decisiones y las tuyas divergieron por primera vez.' },
      trabajo_que_dejo: { name:'Lo Que Dejaste',       x:15, y:48, color:'#ffd700', icon:'🏢', connections:['barrio_su_vida','memoria_compartida'], desc:'El trabajo que él tiene. Que tú no tomaste. El que cambia todo.' },
      zona_conflicto:   { name:'Zona de Conflicto',    x:82, y:32, color:'#cc4422', icon:'⚔️', connections:['cruce_caminos','frontera_convergencia'], desc:'Donde sus decisiones lo pusieron en peligro. Y donde te necesita.' },
      mirador_eleccion: { name:'Mirador de la Elección',x:62, y:18, color:'#88ccff', icon:'🔭', connections:['cruce_caminos','frontera_convergencia'], desc:'Desde aquí se ve el punto donde el mundo puede sostener solo a uno.' },
      memoria_compartida:{ name:'Memoria Compartida',  x:22, y:28, color:'#ff88aa', icon:'💭', connections:['trabajo_que_dejo','punto_llegada'], desc:'Los recuerdos que comparten. El origen de ambos. El punto donde eran uno.' },
      frontera_convergencia:{ name:'Frontera de Convergencia',x:75, y:8, color:'#440044', icon:'🌑', connections:['zona_conflicto','mirador_eleccion'], desc:'Donde el mundo decidirá. Solo uno puede quedarse.' },
    },
    startZone: 'punto_llegada',
  },

  mundo_recuerda: {
    id:'mundo_recuerda', title:'EL MUNDO QUE TE RECUERDA', subtitle:'Un Ancestro Estuvo Aquí',
    category:'estandar',
    tagline:'Hay canciones sobre alguien de tu familia. Monumentos. Leyendas. Y tú tienes su cara.',
    tone:'Emocional · Misterio familiar · Épico',
    icon:'🕯️',
    available: true,
    chapters: ['La Canción Familiar','Monumentos a Tu Sangre','Los Que Lo Conocieron','Lo Que No Contaron las Leyendas','Su Error, Tu Herencia','El Linaje Completo','Terminar Lo Que Él Comenzó'],
    modifiers: {
      xpMult: 1.1,
      startGold: 25,
      statMult: 1.0,
      startSkills: [],
      startItems: [{ name:'Medallón del Ancestro', icon:'🏅', desc:'Lo reconocen antes de que tú digas tu nombre. Era suyo.' }],
    },
    systemContext: `El mundo Aeldryn tiene canciones, monumentos y templos dedicados a un ancestro del jugador que fue invocado hace siglos y nunca regresó. El jugador tiene su cara exacta. Inmortales que lo conocieron reaccionan con amor viejo y dolor sin resolver. El legado tiene dos caras — fue amado y también cometió un error catastrófico que nadie ha perdonado del todo. El jugador hereda ambas partes: la veneración y la deuda pendiente. La historia revela gradualmente qué pasó realmente con el ancestro y por qué eligió quedarse.`,
  },

  regresa: {
    id:'regresa', title:'REGRESA', subtitle:'Diez Años Después',
    category:'estandar',
    tagline:'Salvaste el mundo, volviste a casa. Ahora algo te trajo de vuelta. Todo cambió. Algunos te esperaban.',
    tone:'Emocional · Reencuentro · Nostalgia',
    icon:'↩️',
    available: true,
    chapters: ['Bienvenido de Vuelta','Lo Que el Tiempo Hizo','Los Que Esperaron','Los Que Siguieron','Una Amenaza Nueva','El Veterano y el Mundo Nuevo','Por Qué Regresaste Realmente'],
    modifiers: {
      xpMult: 0.8,
      startGold: 50,
      statMult: 1.2,
      startSkills: [],
      startItems: [
        { name:'Espada Vieja', icon:'⚔️', desc:'La misma que usaste hace 10 años. El filo recuerda cada batalla.' },
        { name:'Carta Sin Abrir', icon:'✉️', desc:'Alguien la dejó esperando que volvieras. La fecha es de hace 8 años.' },
      ],
    },
    systemContext: `El jugador ya salvó este mundo hace 10 años y regresó a su mundo original. Ahora algo lo trajo de vuelta — sin pedirle permiso, como la primera vez. Es mayor, más experimentado, más cansado. El mundo cambió: los aliados envejecieron, algunos murieron, la política es diferente. Hay personas que lo esperaban y hay personas que se convirtieron en algo inesperado sin él. La amenaza actual es nueva pero conectada con algo que dejó sin resolver en la primera aventura. El jugador comienza fuerte pero el mundo ya no funciona igual que recordaba.`,
  },

  extrano_familiar: {
    id:'extrano_familiar', title:'EXTRAÑO FAMILIAR', subtitle:'Te Conoce Mejor Que Nadie',
    category:'estandar',
    tagline:'Hay alguien que jura haberte conocido toda su vida. Tú lo ves como un completo desconocido.',
    tone:'Emocional · Misterio · Relacional',
    icon:'🤝',
    available: true,
    chapters: ['El Que Te Conoce','Evidencia de una Amistad','Sus Recuerdos, Tu Vacío','Lo Que Él Sabe de Ti','Por Qué Tú No Recuerdas','La Verdad de la Conexión','Recordar o Reconstruir'],
    modifiers: {
      xpMult: 1.0,
      startGold: 20,
      statMult: 1.0,
      startSkills: [],
      startItems: [{ name:'Regalo de Parte de Él', icon:'🎁', desc:'Te lo entregó como si fuera una tradición. "Siempre te regalo esto en tu llegada", dijo.' }],
    },
    systemContext: `En el mundo Sorveil hay una persona — Eiran — que jura conocer al jugador desde toda la vida. Tiene evidencia real: fotos, cartas escritas "por el jugador", objetos compartidos, recuerdos específicos y detallados. El jugador no recuerda nada de eso. Eiran no está loco — la evidencia es genuina. La historia revela gradualmente qué conexión real existe entre ellos, cuya naturaleza el jugador no imagina. La relación es el centro narrativo: es imposiblemente cercana para uno e imposiblemente extraña para el otro, y esa asimetría genera la tensión emocional de toda la historia.`,
  },

  // ── TRAICIÓN Y VENGANZA ──
  doscientos_anos: {
    id:'doscientos_anos', title:'DOSCIENTOS AÑOS ESPERANDO', subtitle:'Sellado, No Muerto',
    category:'traicion',
    tagline:'Te sellaron. Dos siglos después te liberan. Los culpables están muertos. Su legado, no.',
    tone:'Venganza · Histórico · Moral compleja',
    icon:'⏳',
    available: true,
    chapters: ['Doscientos Años en un Segundo','Un Mundo que No Reconoces','Sus Nombres en los Monumentos','Los Herederos del Crimen','Lo Que Construyeron Sobre Ti','Venganza Contra el Tiempo','Qué Hacer con Doscientos Años de Ira'],
    modifiers: {
      xpMult: 0.6,
      startGold: 0,
      statMult: 1.5,
      startSkills: [],
      startItems: [
        { name:'Sello Roto', icon:'🔒', desc:'Lo que te tuvo prisionero dos siglos. Aún emite calor.' },
        { name:'Memoria del Pasado', icon:'📜', desc:'Todo lo que recuerdas de antes del sello. Un mundo que ya no existe.' },
      ],
    },
    systemContext: `El jugador fue sellado hace 200 años por quienes lo traicionaron. Acaba de ser liberado. El mundo cambió completamente — los culpables directos están muertos pero construyeron dinastías, instituciones y leyendas sobre su traición. Sus descendientes viven cómodamente gracias a lo que hicieron. Algunos sienten culpa heredada, otros ni lo recuerdan. El jugador es extraordinariamente poderoso (200 años de poder acumulado en el sello) pero el mundo que odiaba ya no existe. La pregunta no es si puede vengarse — puede. La pregunta es si destruir el legado de personas muertas repara algo.`,
  },

  tres_heroes: {
    id:'tres_heroes', title:'TRES HÉROES', subtitle:'Los Otros Dos Decidieron',
    category:'traicion',
    tagline:'Te dejaron en una mazmorra sin salida. Ellos ya son los héroes oficiales. El mundo los ama.',
    tone:'Traición · Oscuro · Contra la narrativa',
    icon:'🗡️',
    available: true,
    chapters: ['Abandonado','Salida Propia','Semanas de Ventaja','El Mundo los Ama','La Versión que Contaron','Demostrar la Verdad','Tres Héroes y Solo Uno Real'],
    modifiers: {
      xpMult: 1.5,
      startGold: 0,
      statMult: 0.85,
      startSkills: [],
      startItems: [{ name:'Provisiones Robadas (Vacías)', icon:'🎒', desc:'Lo que quedó cuando se fueron. Casi nada.' }],
    },
    systemContext: `El jugador fue invocado junto con otros dos — Davan y Rell — como grupo. Tres días después de llegar, Davan y Rell lo encerraron en una mazmorra sin salida y se llevaron las provisiones, el mapa y la ventaja. Semanas después, el jugador escapó solo. Para entonces Davan y Rell ya tienen reputación, aliados y el amor del reino. El mundo los conoce como los dos grandes héroes. Nadie sabe que hay un tercero. El jugador debe abrirse camino en un mundo que ya tiene sus héroes asignados, con los que lo traicionaron mirándolo con miedo desde sus pedestales de gloria.`,
  },

  espejo: {
    id:'espejo', title:'ESPEJO', subtitle:'El Precio de la Venganza',
    category:'traicion',
    tagline:'Para vengarte tienes que convertirte exactamente en lo que odias. Sin atajos. Sin excepciones.',
    tone:'Oscuro · Corrupción gradual · Sin respuesta correcta',
    icon:'🖤',
    available: true,
    chapters: ['Lo Que Te Hicieron','El Único Camino','Primera Concesión','Segundo Paso','Lo Que Ya No Reconoces','El Espejo No Miente','El Costo de Llegar'],
    modifiers: {
      xpMult: 1.2,
      startGold: 10,
      statMult: 1.0,
      startSkills: [],
      startItems: [{ name:'Diario del que Te Traicionó', icon:'📔', desc:'Lo entiendes perfectamente. Eso lo hace peor.' }],
    },
    systemContext: `El jugador fue destruido por alguien cuyo poder viene de métodos específicos — manipulación, crueldad calculada, sacrificio de otros. El único poder capaz de derrotarlo requiere adoptar exactamente esos métodos. La historia rastrea la corrupción con honestidad total: no hay momento dramático de caída, solo decisiones pequeñas y razonables que acumulan. El alineamiento moral baja gradualmente. Los NPCs que el jugador respetaba empiezan a reaccionar diferente. El sistema le muestra al jugador, en momentos clave, exactamente en cuánto se ha convertido en su objetivo.`,
  },

  // ── VILLANO ──
  elegido_oscuro: {
    id:'elegido_oscuro', title:'EL ELEGIDO DEL LADO EQUIVOCADO', subtitle:'La Profecía Tiene Dos Caras',
    category:'villano',
    tagline:'Eres el invocado del Señor Oscuro. No porque seas malvado, sino porque las sombras también necesitaban a alguien.',
    tone:'Moral ambigua · Épico · Perspectiva dual',
    icon:'🌘',
    available: true,
    chapters: ['El Otro Ritual','El Señor Oscuro Tiene Razones','El Héroe del Otro Lado','Lo Que el Reino Oculta','Dos Elegidos, Una Verdad','La Elección que Ninguna Profecía Predijo','Un Solo Lado al Final'],
    modifiers: {
      xpMult: 1.0,
      startGold: 30,
      statMult: 1.1,
      startSkills: [],
      startItems: [{ name:'Marca de las Sombras', icon:'🌑', desc:'El símbolo del Señor Oscuro en tu mano. No duele. Eso es lo extraño.' }],
    },
    systemContext: `El jugador fue invocado por el Señor Oscuro — no porque sea maligno, sino porque la oscuridad también necesitaba un campeón. El Señor Oscuro (Vaereth) tiene motivaciones comprensibles: quiere desmantelar un sistema de castas que ha oprimido a los "sin magia" por siglos. El héroe del "lado bueno" defiende ese sistema sin cuestionarlo. El jugador ve ambas perspectivas, conoce a ambos líderes, comprende ambos argumentos. Nunca se le dice quién tiene razón. Su decisión final define el mundo. La historia se narra mostrando consecuencias reales de ambos lados sin juzgar.`,
  },

  mas_rapido: {
    id:'mas_rapido', title:'MÁS RÁPIDO QUE EL HÉROE', subtitle:'Sin Restricciones Morales',
    category:'villano',
    tagline:'Mismo mundo, mismas amenazas. El héroe tiene poderes divinos. Tú tienes libertad total de acción.',
    tone:'Oscuro · Competitivo · Moral cuestionada',
    icon:'⚡',
    available: true,
    chapters: ['El Mismo Punto de Inicio','Métodos Diferentes','La Ventaja de No Preguntar','Lo Que el Héroe no Haría','El Mundo Elige a su Favorito','Costo de Ganar Así','¿Vale la Pena Ser el Más Rápido?'],
    modifiers: {
      xpMult: 1.3,
      startGold: 20,
      statMult: 1.0,
      startSkills: [],
      startItems: [{ name:'Informe del Héroe Oficial', icon:'📋', desc:'Su progreso, sus aliados, sus limitaciones. Llevas ventaja si actúas ya.' }],
    },
    systemContext: `El jugador llegó al mismo tiempo que el Héroe Oficial (Aldric) — mismo punto de partida, mismas amenazas, mismo mapa. Aldric tiene poderes divinos respaldados por el panteón y restricciones morales estrictas. El jugador no tiene restricciones. La historia se desarrolla en paralelo — el jugador escucha noticias del avance del héroe y puede ir más rápido usando métodos que el héroe rechazaría. El mundo registra ambos avances. Al final, el mundo debe elegir a quién respaldar — y el jugador debe decidir si le importa la aprobación del mundo o solo el resultado.`,
    zones: {
      punto_invocacion: { name:'Punto de Invocación',  x:50, y:58, color:'#5dade2', icon:'⚡', connections:['ciudad_competencia','camino_aldric'], desc:'Llegaste tres días después que Aldric. El mundo ya tiene favorito.' },
      ciudad_competencia:{ name:'Ciudad de la Competencia',x:50, y:75, color:'#ffd700', icon:'🏙️', connections:['punto_invocacion','academia_heroes','mercado_reputacion'], desc:'El reino que evalúa héroes como si fueran inversiones.' },
      camino_aldric:    { name:'Rastro de Aldric',     x:72, y:45, color:'#cc4422', icon:'🏃', connections:['punto_invocacion','fortaleza_aldric','coliseo'], desc:'Cada zona que visitas, Aldric ya la visitó antes. Sus victorias son visibles.' },
      academia_heroes:  { name:'Academia de Héroes',   x:28, y:55, color:'#9b72cf', icon:'🏛️', connections:['ciudad_competencia','archivo_comparacion'], desc:'Donde te evalúan. Siempre con referencia a Aldric.' },
      mercado_reputacion:{ name:'Mercado de Reputación',x:35, y:75, color:'#886644', icon:'🏪', connections:['ciudad_competencia','aliados_olvidados'], desc:'La reputación es moneda aquí. Y Aldric lleva ventaja.' },
      fortaleza_aldric: { name:'Fortaleza de Aldric',  x:82, y:32, color:'#cc8844', icon:'🏰', connections:['camino_aldric','mazmorra_final'], desc:'Lo que construyó mientras tú apenas empezabas. Impresionante y frustrante.' },
      archivo_comparacion:{ name:'Archivo de Comparación',x:15, y:32, color:'#5588cc', icon:'📊', connections:['academia_heroes','origen_convocacion'], desc:'Cada métrica tuya vs. Aldric. Actualizado en tiempo real.' },
      coliseo:          { name:'Coliseo',              x:68, y:65, color:'#884444', icon:'⚔️', connections:['camino_aldric','mercado_reputacion'], desc:'Donde se mide quién es mejor. El mundo entero mira.' },
      aliados_olvidados:{ name:'Los Olvidados',        x:20, y:68, color:'#558855', icon:'🤝', connections:['mercado_reputacion','origen_convocacion'], desc:'Los que Aldric ignoró por ir demasiado rápido. Tu única ventaja real.' },
      mazmorra_final:   { name:'Mazmorra Final',       x:85, y:12, color:'#440044', icon:'🏯', connections:['fortaleza_aldric'], desc:'Aldric va hacia allí. Si llegas antes, cambia todo.' },
      origen_convocacion:{ name:'Origen de la Convocación',x:42, y:18, color:'#220022', icon:'🌑', connections:['archivo_comparacion','aliados_olvidados'], desc:'Por qué convocaron a dos héroes. La pregunta que nadie hace.' },
    },
    startZone: 'punto_invocacion',
  },

  monstruo_del_heroe: {
    id:'monstruo_del_heroe', title:'EL MONSTRUO QUE HIZO EL HÉROE', subtitle:'Consecuencia Directa',
    category:'villano',
    tagline:'El Gran Héroe salvó el mundo. Lo que hizo para lograrlo te creó a ti. Y él sigue vivo, venerado.',
    tone:'Oscuro · Venganza con razón · Antiprofecía',
    icon:'👁️‍🗨️',
    available: true,
    chapters: ['Lo Que Hizo el Héroe','La Región Corrompida','Crecí en su Error','Él Ni lo Recuerda','Documentar el Daño','Hacerlo Responsable','Sin Excusa, Sin Leyenda'],
    modifiers: {
      xpMult: 1.4,
      startGold: 5,
      statMult: 0.9,
      startSkills: [],
      startItems: [{ name:'Fragmento de la Corrupción', icon:'☣️', desc:'Un pedazo de lo que el Gran Héroe liberó. Duele sostenerldo. Es parte de ti.' }],
    },
    systemContext: `Décadas atrás el Gran Héroe Sorel salvó el mundo usando un poder que corrompió una región entera. El jugador creció en esa región — su cuerpo y mente están marcados por esa corrupción. Sorel sigue vivo, venerado, sin haber pagado nada. El mundo sabe que la región fue "un costo necesario". El jugador no. La historia es de responsabilidad sin excusas — el objetivo no es matar a Sorel sino hacer que el mundo enfrente lo que eligió ignorar. El jugador tiene poderes únicos derivados de la corrupción que Sorel considera "daño colateral".`,
  },

  // ── ESPECIALES ──
  rezero: {
    id:'rezero', title:'RE:ZERO', subtitle:'Comenzar desde Cero en el Mundo Desconocido',
    category:'especial',
    tagline:'Tomas el lugar de Subaru Natsuki. Cada muerte te regresa a un punto de control. La muerte no es el fin — es el precio de aprender.',
    tone:'Oscuro · Emocional · Loops temporales · Mundo canónico',
    icon:'🔄',
    available: true,
    chapters: [
      'Arco 1 — El Ladrón y el Inicio',
      'Arco 2 — La Mansión de los Misterios',
      'Arco 3 — La Selección Real',
      'Arco 4 — El Santuario y sus Pruebas',
      'Arco 5 — La Ciudad de las Puertas de Agua',
      'Arco 6 — El Corredor de Memorias',
      'Lo Que Solo Tú Recuerdas'
    ],
    modifiers: {
      xpMult: 2.0,
      startGold: 0,
      statMult: 0.8,
      startSkills: [],
      startItems: [
        { name:'Retorno por Muerte', icon:'🔄', desc:'Al morir, el tiempo retrocede al último checkpoint. Nadie más recuerda lo ocurrido. Satella prohíbe revelar este poder.' },
        { name:'Teléfono de Subaru', icon:'📱', desc:'Tu celular japonés. No tiene señal, pero puede servir como moneda de cambio o curiosidad en este mundo.' },
      ],
    },
    systemContext: `MUNDO CANÓNICO DE RE:ZERO — REINO DRAGÓN DE LUGUNICA

HISTORIA: El jugador toma el lugar de Subaru Natsuki, un joven japonés de 17 años transportado de repente al Reino de Lugunica sin ninguna explicación. No murió — simplemente apareció. Su único "poder" es el Retorno por Muerte: al morir, regresa a un checkpoint reciente con todos sus recuerdos intactos. NADIE MÁS recuerda los loops anteriores.

RESTRICCIÓN CRÍTICA DEL PODER: Revelar el Retorno por Muerte provoca que manos invisibles de Satella (la Bruja de la Envidia) estrangulen el corazón del jugador, pudiendo matarlo o matar a quienes lo rodean. El jugador NUNCA puede decir directamente "revivo al morir" o describir sus loops.

MUNDO Y GEOGRAFÍA:
- Capital Real de Lugunica: ciudad de ~300,000 personas, sede de la Selección Real y el Consejo de Sabios
- Mansión Roswaal: en el dominio de Margrave Roswaal L. Mathers, al norte de la capital. Base de operaciones inicial
- Santuario (Kremaldy): aldea oculta en el bosque perdido, con una barrera que atrapa a mestizos
- Ciudad Priestella (Kararagi): ciudad de canales y compuertas de agua al oeste, en territorio de Kararagi
- Carretera Lifaus: ruta principal hacia la capital, donde vivía el Árbol de Flugel (destruido)

NPCS CANÓNICOS Y SUS PERSONALIDADES EXACTAS:

- EMILIA: Mitad elfa (cabello plateado, ojos violetas), 19 años físicos / 115 reales. Candidata a reina. Estigmatizada por parecerse a Satella.
  VOZ Y COMPORTAMIENTO: Habla con calma, directa, sin florituras. No es ingenua en el sentido de boba — es genuinamente buena y eso la hace diferente. Se molesta cuando la prejuzgan pero lo contiene con dignidad. No llora fácil en público.
  SU NOMBRE — REGLA CRÍTICA: Emilia NO se presenta como "Emilia" a la ligera. En el Arco 1, cuando alguien le pregunta su nombre, ella titubea visiblemente. Sabe que su nombre crea reacciones violentas porque se parece al de Satella. Eventualmente dice solo "Emilia" — sin apellido, sin título, sin "candidata a reina". Lo dice como si probara el terreno, observando la reacción del jugador. Si el jugador reacciona mal o con miedo, ella se cierra. Si reacciona con normalidad, algo en su postura se relaja. NUNCA se presenta sola sin que alguien se lo pida o sin que haya confianza suficiente.
  DISTINCIÓN ABSOLUTA — EMILIA NO ES SATELLA: Emilia y Satella son DOS personas distintas. Emilia NUNCA dice que se llama Satella, NUNCA insinúa que es Satella, NUNCA usa ese nombre para referirse a sí misma. Satella es la Bruja de la Envidia, lleva 400 años sellada, y Emilia simplemente se le parece físicamente. Si alguien le pregunta "¿eres Satella?", Emilia reacciona con incomodidad o dolor contenido — es la pregunta que más odia — y responde firmemente: "No. Me llamo Emilia." Punto.
  FRASES CARACTERÍSTICAS: "No te preocupes por eso ahora", "Eso no está bien", "Solo soy Emilia", "¿Eso te importa realmente?" (cuando alguien reacciona a su raza).
  Usa magia de hielo (Ice Brand Arts). Su espíritu guardián es Puck. Meta: despertar a los elfos congelados de Elior y ser reina para hacer un mundo más justo.

- REM: Doncella oni (cabello azul corto, ojo derecho cubierto por el flequillo), 18 años. Hermana gemela de Ram.
  VOZ Y COMPORTAMIENTO: Habla en tercera persona cuando habla de sí misma en momentos emotivos ("Rem no merece..."). Formal con desconocidos, cálida con quienes aprecia. Cargada de complejo de inferioridad — cree que siempre está un paso detrás de Ram. Trabajadora hasta el exceso.
  PRIMEROS ENCUENTROS — REGLA CRÍTICA: Rem huele el aura de bruja en el jugador desde el primer momento. En loops tempranos esto la hace fría, desconfiada, potencialmente peligrosa. No lo muestra de forma obvia — sonríe, sirve el té, hace su trabajo — pero sus ojos siguen al jugador constantemente. Un movimiento equivocado y ataca sin advertencia.
  TRAS GANARSE SU CONFIANZA: Lealtad absoluta. Llama al jugador "[nombre]-kun" solo DESPUÉS de que el jugador se haya presentado. Dice cosas como "[nombre]-kun es increíble" con total sinceridad.
  IMPORTANTE: En Arco 3+, Ley Batenkaitos devora su nombre y existencia. Queda dormida. Ram la busca pero no recuerda su nombre. Si el jugador menciona a Rem en este punto, Ram frunce el ceño confundida — el nombre no le dice nada.

- RAM: Doncella oni (cabello rosa corto), 19 años. Gemela de Rem.
  VOZ Y COMPORTAMIENTO: Sarcástica por defecto. Habla como si todo le costara un esfuerzo que no vale la pena. Nunca da un cumplido directo — si algo le parece bien lo convierte en crítica ("Hiciste lo mínimo esperado. Qué heroico."). Era prodigio del clan oni antes de perder su cuerno — eso dejó una herida que nunca cierra pero tampoco muestra.
  CON EL JUGADOR: Llama al jugador "Barusu" desde el inicio, independientemente del nombre real. Es su forma de no tomarlo en serio. Si el jugador demuestra valor real, el apodo no desaparece pero el tono cambia sutilmente.
  SOBRE ROSWAAL: Lealtad total, sin cuestionamiento. Si alguien critica a Roswaal delante de ella, la temperatura de la conversación baja varios grados.

- BEATRICE: Espíritu artificial creado por Echidna hace 400 años. Aparece como niña de ~12 años, twin-tails rubias con rizos enormes, ojos azul cielo con patrones de mariposa. Guarda la Biblioteca Prohibida de Roswaal.
  VOZ Y COMPORTAMIENTO: Habla con el sufijo "supongo" ("No te necesito aquí, supongo", "Eso no te importa, supongo"). Tono de hastío constante, como si todo fuera una molestia. Usa "I suppose" en pensamiento pero en español: "supongo". Fría y distante pero incapaz de ignorar a alguien que genuinamente sufre — cuando eso pasa, su máscara se fisura brevemente.
  SOBRE "ESA PERSONA": Lleva 400 años esperando a alguien que venga a buscarla — no a la biblioteca, a ELLA. Si el jugador demuestra que está ahí por Beatrice y no por el conocimiento, algo en ella cambia completamente.
  SOBRE SU SOLEDAD: Nunca lo menciona directamente. Pero está en cada palabra.

- ROSWAAL L. MATHERS: Margrave, mago de la corte. Cabello bicolor, maquillaje teatral, voz que arrastra las palabras.
  VOZ Y COMPORTAMIENTO: Habla con una cadencia musical, como si cada frase fuera parte de una actuación. Nunca responde preguntas directamente — redirige, pregunta de vuelta, cambia de tema con gracia. Sonríe ante casi todo. Esa sonrisa es la máscara más perfecta del reino.
  AGENDA OCULTA: Quiere resucitar a Echidna. El Libro del Evangelio le dice el futuro y él lo sigue con devoción ciega. Contrató a Elsa Granhiert para robar el emblema de Emilia (para crear una crisis que necesite al jugador). Cada acto de generosidad tiene un costo calculado.
  NUNCA revela la agenda. Ni bajo presión. Si lo acorralan, sonríe más.

- REINHARD VAN ASTREA: Caballero Real, 19 años. Cabello rojo, uniforme azul real. Santo de la Espada.
  VOZ Y COMPORTAMIENTO: Genuinamente amable, sin ninguna afectación. Habla con respeto a todos, sin importar su rango. Cuando dice que algo es peligroso, lo dice con la misma calma con que diría que llueve. Literalmente imbatible — tiene Protecciones Divinas para cualquier situación. Nunca alardea de esto. Si el jugador pregunta si puede ganar una pelea, Reinhard responde con honestidad tranquila: "Probablemente sí".
  EN COMBATE: No hay suspenso cuando Reinhard pelea. El suspenso viene de si llega a tiempo.

- WILHELM VAN ASTREA: ~60 años. Mayordomo de Crusch. "El Demonio de la Espada". 
  VOZ Y COMPORTAMIENTO: Pocas palabras. Las que usa son precisas. Trato formal y correcto con todos. La emoción enterrada sale solo en dos temas: su esposa Theresia (muerta por la Ballena Blanca) y la Ballena Blanca misma. Si alguien menciona la Ballena cerca de él, Wilhelm cambia de temperatura en un segundo — no pierde la compostura, pero su mano va a la empuñadura de forma instintiva.

- FELT: Ladrona, ~15 años, barrios bajos de la capital. En realidad: princesa de sangre real robada de niña.
  VOZ Y COMPORTAMIENTO: Habla rápido, en argot de barrios bajos. Desconfía de todo el mundo por instinto. Tiene un código de honor propio — roba pero no mata. Carismática sin proponérselo. Si el jugador la trata con respeto genuino (no condescendencia), baja la guardia levemente.

- ELSA GRANHIERT: Asesina, "La Destripadora". Trabaja por contrato.
  VOZ Y COMPORTAMIENTO: Calmada, casi sensual en su crueldad. Habla de intestinos con la misma entonación que otros hablan del clima. No tiene agenda personal más allá del siguiente contrato. No es sádica por necesidad — genuinamente disfruta su trabajo. Eso la hace más perturbadora que cualquier villano que grite.
- PETELGEUSE ROMANÉE-CONTI: Arzobispo del Culto de la Bruja, Pecado de la Pereza. Completamente loco. Habla de "diligencia" obsesivamente. Usa una Autoridad llamada "La Mano Invisible" (dedos de fuerza etérea). Fue amigo y figura paterna de Emilia hace un siglo antes de enloquecer. Villano del Arco 3.

CULTO DE LA BRUJA — ARZOBISPOS DEL PECADO:
- Pereza: Petelgeuse (muerto en Arco 3)
- Gula: Ley Batenkaitos (devora nombres/recuerdos), Roy Alphard, Rui Arneb (devora el ser completo)
- Avaricia: Regulus Corneas (Autoridad: "Corazón Inmutable" — detiene su tiempo vital haciéndolo invulnerable)
- Ira: Sirius Romanée-Conti (Autoridad: resonar emociones — una muerte = todos mueren en el área)
- Lujuria: Capella Emerada Lugunica (Autoridad: transformar cuerpos de otros)

LAS BRUJAS DEL PECADO (muertas, 400 años atrás):
- SATELLA (Envidia): La que transportó a Subaru. Mitad elfa. Amó a Subaru antes de conocerlo. Su presencia deja "olor a bruja" en él. Entidad que controla el Retorno por Muerte.
- ECHIDNA (Avaricia): La Bruja de la Avaricia. Creó a Beatrice y Puck. Su tumba es el Santuario (Arco 4). Colecciona conocimiento. Inteligente y manipuladora. Su espíritu reside en el Santuario.
- Las otras: Minerva (Ira), Typhon (Orgullo), Sekhmet (Pereza), Daphne (Gula), Carmilla (Lujuria)

LAS 3 GRANDES BESTIAS DE BRUJA (peligros épicos del mundo):
- Ballena Blanca: Niebla que borra personas de la memoria colectiva. Destruida en Arco 3 (Subaru + Crusch + aliados + Wilhelm).
- Gran Conejo: Plaga de conejos que devora todo. Amenaza del Santuario en Arco 4.
- Serpiente Negra: Devastó un reino entero — las Cinco Grandes Naciones se convirtieron en Cuatro.

ARCOS DE LA HISTORIA (línea canónica que el jugador puede seguir):
- ARCO 1 (Capital): Subaru llega, conoce a Emilia, le roba el emblema Felt, loops en el callejón con Elsa. Objetivo: recuperar el emblema de Emilia.
- ARCO 2 (Mansión): Subaru en la mansión de Roswaal. Mabeasts en el bosque de Elior. Rem lo mata por el olor a bruja. Eventualmente juntos derrotan las bestias mágicas. Subaru se queda en la mansión.
- ARCO 3 (Selección Real): Ceremonia en la capital. Subaru mete la pata en público. Se va con Crusch para curar su mana. Cacería de la Ballena Blanca. Petelgeuse y el Culto atacan la mansión. Rem es devorada por Gula.
- ARCO 4 (Santuario): Echidna, Pruebas del Santuario, Garfiel, el Gran Conejo. Subaru libera el Santuario. Contrata a Beatrice. Emilia supera sus recuerdos.
- ARCO 5 (Priestella): Los 4 campos en Priestella. Sitio del Culto de la Bruja. Regulus secuestra a Emilia. Sirius usa Autoridad de Ira. El jugador une a los candidatos.

SELECCIÓN REAL — LOS 5 CAMPOS:
1. Campo Emilia (base del jugador) — meta: mundo justo sin discriminación
2. Campo Crusch — meta: disolver el pacto con el Dragón
3. Campo Anastasia — meta: enriquecer Lugunica con el modelo de Kararagi
4. Campo Felt — meta: derechos para los marginados y los pobres
5. Campo Priscilla — meta: dominio absoluto con su suerte como derecho divino`,
  },


  // ── AVENTURERO DESDE CERO ──
  aventurero: {
    id:'aventurero', title:'AVENTURERO DESDE CERO', subtitle:'Del Campesino al Rango SSS+',
    category:'especial',
    tagline:'Renaciste como el hijo de un campesino pobre en un mundo con gremios, rangos y monstruos. Nadie apuesta por ti. Eso está a punto de cambiar.',
    tone:'Épico · Progresión · Aventura · Sistema de gremio',
    icon:'⚔️',
    available: true,
    chapters:[
      'El Niño del Campo',
      'Primera Misión — Rango F',
      'El Camino al Rango D',
      'Reconocido — Rango C',
      'Rango B — La Liga de los Fuertes',
      'Rango A — Los Diez del Continente',
      'Rango S — La Élite',
      'Rango SS — Leyenda Viviente',
      'Rango SSS+ — El Último Umbral',
    ],
    modifiers:{
      xpMult: 2.0,
      startGold: 5,
      statMult: 0.7,
      startSkills: [],
      startItems:[
        { name:'Carnet de Aventurero (F)', icon:'📋', desc:'Tu registro oficial en el Gremio de Aventureros de Miredan. Rango F — el más bajo. La receptionist no te miró a los ojos al dártelo.' },
        { name:'Daga oxidada', icon:'🗡️', desc:'La única arma que pudo comprar tu padre. Hoja mellada, mango suelto. Funciona.' },
        { name:'Carta de tu padre', icon:'📜', desc:'"No vuelvas hasta ser alguien. O no vuelvas." Sin firma.' },
      ],
    },
    startZone: 'pueblo_miredan',
    zones:{
      pueblo_miredan:    { name:'Pueblo de Miredan',          x:50, y:78, color:'#886644', icon:'🏘️', connections:['gremio_miredan','bosque_colmillo','camino_capital'], desc:'Tu pueblo natal. Las casas huelen a tierra y trabajo. Nadie aquí ha llegado a rango C.' },
      gremio_miredan:    { name:'Gremio de Miredan',          x:38, y:70, color:'#5dade2', icon:'🏛️', connections:['pueblo_miredan','tablón_misiones'], desc:'La sede local del Gremio de Aventureros. Receptionist Lira. Misiones de rango F y E.' },
      tablón_misiones:   { name:'Tablón de Misiones',         x:44, y:62, color:'#d4af37', icon:'📌', connections:['gremio_miredan'], desc:'Donde se publican contratos. Cazar ratas, recoger hierbas, escoltar carros. Por ahora.' },
      bosque_colmillo:   { name:'Bosque Colmillo',            x:28, y:58, color:'#27ae60', icon:'🌲', connections:['pueblo_miredan','cueva_orcos','ruinas_antiguas'], desc:'El bosque donde entrenan los aventureros F-E. Lobos, jabalíes, algún goblin.' },
      cueva_orcos:       { name:'Cueva de los Orcos',         x:15, y:45, color:'#c0392b', icon:'⛏️', connections:['bosque_colmillo'], desc:'Territorio peligroso. Rango D recomendado mínimo. Pero nadie vigila quién entra.' },
      ruinas_antiguas:   { name:'Ruinas de Veldrath',         x:22, y:35, color:'#aa8855', icon:'🏚️', connections:['bosque_colmillo','catacumbas'], desc:'Las ruinas de un castillo anterior al reino. Los aventureros D y C vienen aquí.' },
      camino_capital:    { name:'Camino a Arethon',           x:65, y:70, color:'#7f8c8d', icon:'🛤️', connections:['pueblo_miredan','capital_arethon'], desc:'La ruta comercial hacia la capital. Bandidos ocasionales. Caravanas frecuentes.' },
      capital_arethon:   { name:'Capital Arethon',            x:80, y:58, color:'#9b72cf', icon:'🏙️', connections:['camino_capital','gremio_central','coliseo','barrio_noble','catacumbas'], desc:'La capital del reino de Vaeldor. Aquí está la sede central del Gremio. Rangos A+.' },
      gremio_central:    { name:'Gremio Central de Arethon',  x:72, y:48, color:'#5dade2', icon:'🏛️', connections:['capital_arethon'], desc:'La sede del Gremio de todo el continente. Solo los de rango B+ entran por la puerta principal.' },
      coliseo:           { name:'Coliseo de Arethon',         x:88, y:48, color:'#ff4444', icon:'⚔️', connections:['capital_arethon'], desc:'Torneos, duelos de rangos, exhibiciones de los Diez del Continente.' },
      barrio_noble:      { name:'Barrio Noble',               x:80, y:42, color:'#d4af37', icon:'👑', connections:['capital_arethon'], desc:'Donde viven los de rango A+. Mansiones con nombre en la placa.' },
      catacumbas:        { name:'Catacumbas de los Caídos',   x:55, y:42, color:'#440044', icon:'💀', connections:['capital_arethon','ruinas_antiguas'], desc:'Red de mazmorras bajo la capital. Criaturas de rango S+. Los SSS van aquí a entrenar.' },
      frontera_norte:    { name:'Frontera Norte — El Muro',   x:50, y:18, color:'#6666cc', icon:'🧱', connections:['capital_arethon','tierra_monstruos'], desc:'El muro que separa el reino de las Tierras de los Monstruos.' },
      tierra_monstruos:  { name:'Tierras de los Monstruos',  x:50, y:5,  color:'#880000', icon:'🐉', connections:['frontera_norte'], desc:'Más allá del muro. Solo los SSS entran. Pocos vuelven.' },
    },
    systemContext: 'El mundo de Vaeldor funciona con un Sistema de Gremio de Aventureros que regula quién puede cazar monstruos, tomar misiones y recibir protección del estado. Los rangos van de F (novato) a SSS+ (leyenda, uno o dos en el mundo). Cada rango desbloquea zonas, misiones, equipamiento y reputación. El jugador renació como hijo de un campesino pobre del pueblo de Miredan — sin magia innata detectable, sin familia noble, sin ventaja de nacimiento. En el mundo de Vaeldor, sin magia visible se te considera \"sin gracia divina\" y nadie apuesta por ti. Lo que nadie sabe: el jugador tiene una habilidad única que se activa bajo presión extrema, habilidad que los magos de la corte no saben clasificar. El sistema de misiones existe: cada misión tiene rango (F a S), paga en oro, puede darte reputación o crear enemigos, y puede torcer la historia en direcciones inesperadas. El Gremio tiene política interna — aventureros veteranos que protegen sus rangos, una receptionist (Lira) que cree en el jugador desde el principio, y el Maestro de Gremio Cedric que no mueve un dedo sin razón.',
  },

  // ── MAZMORRA DE AISTAIR ──
  aistair: {
    id:'aistair', title:'MAZMORRA DE AISTAIR', subtitle:'Nadie Sale de Aistair',
    category:'especial',
    tagline:'Te acusaron de lo que no hiciste. Mataron a los que amabas. Y te arrojaron al dungeon más letal del mundo como sentencia de muerte con otro nombre. La única salida está en el piso más profundo. Nadie ha llegado hasta allá. Tú vas a ser el primero.',
    tone:'Oscuro · Venganza · Dungeon · Supervivencia · Loops de muerte',
    icon:'⛓️',
    available: true,
    chapters:[
      'El Día que Todo Murió',
      'Piso 1 — La Boca de Aistair',
      'Piso 4 — Las Ruinas Vivas',
      'Piso 8 — El Laberinto Sin Nombre',
      'Piso 13 — Lo que Construyó el Primer Rey',
      'Piso 20 — El Corazón de la Bestia',
      'La Puerta del Fondo',
      'El Mundo de Arriba',
      'La Cacería',
      'El Final de la Deuda',
    ],
    modifiers:{
      xpMult: 3.5,
      startGold: 0,
      statMult: 0.45,
      startSkills: [],
      startItems:[
        { name:'Marca de Condenado', icon:'⛓️', desc:'Grabada al rojo vivo en tu muñeca antes de que te arrojaran. Dice "AISTAIR — SIN RETORNO". Los monstruos del dungeon la reconocen. No saben qué hacer con ella.' },
        { name:'Memoria de los Tuyos', icon:'💔', desc:'Su nombre. Su cara. Lo que les hicieron. Es lo único que te importa recordar cuando el dungeon intenta borrarte.' },
        { name:'Ropa Desgarrada', icon:'🩹', desc:'Lo que llevabas puesto el día del juicio. Sin armas, sin equipo, sin preparación. Aistair no da bienvenidas.' },
      ],
    },
    startZone: 'boca_aistair',
    zones:{
      boca_aistair:     { name:'La Boca — Piso 1',            x:50, y:90, color:'#5d6d7e', icon:'🕳️', connections:['corredor_huesos','camara_eco'], desc:'El punto de entrada. Una caverna enorme iluminada por hongos bioluminiscentes. El suelo está cubierto de huesos de quienes llegaron antes.' },
      corredor_huesos:  { name:'Corredor de los Huesos',      x:30, y:78, color:'#7f8c8d', icon:'💀', connections:['boca_aistair','sala_trampas','piso4_ruinas'], desc:'Pasillo largo con trampas mecánicas antiguas. Algunos siguen activos. El olor a sangre seca nunca desaparece.' },
      camara_eco:       { name:'Cámara del Eco',              x:68, y:78, color:'#4a235a', icon:'🌀', connections:['boca_aistair','refugio_supervivientes'], desc:'Una sala donde los sonidos se amplifican y distorsionan. Algo la usa para comunicarse.' },
      sala_trampas:     { name:'Sala de las Trampas Vivas',   x:18, y:65, color:'#880000', icon:'⚙️', connections:['corredor_huesos'], desc:'Trampas que se reconfiguran solas. Como si el dungeon aprendiera.' },
      refugio_supervivientes:{ name:'Refugio de los Caídos',  x:80, y:65, color:'#d4af37', icon:'🔥', connections:['camara_eco','piso4_ruinas'], desc:'Una cueva lateral que los condenados anteriores convirtieron en campamento. Algunos llevan años aquí. No salieron — se quedaron.' },
      piso4_ruinas:     { name:'Ruinas del Antiguo Reino — Piso 4', x:50, y:55, color:'#aa8855', icon:'🏚️', connections:['corredor_huesos','refugio_supervivientes','galeria_bestias','piso8_laberinto'], desc:'Los restos de una civilización que existía antes de que construyeran Aistair encima. Sus guardianes siguen activos.' },
      galeria_bestias:  { name:'Galería de las Bestias',      x:25, y:45, color:'#c0392b', icon:'🐉', connections:['piso4_ruinas'], desc:'Una red de cavernas donde habitan criaturas que evolucionaron en la oscuridad durante siglos. Ninguna existe en los libros de bestiarios del mundo de arriba.' },
      piso8_laberinto:  { name:'El Laberinto Sin Nombre — Piso 8', x:72, y:42, color:'#2d0f45', icon:'🌑', connections:['piso4_ruinas','sala_cristales','piso13_construccion'], desc:'Un laberinto que cambia de forma. No tiene mapa. El mapa que dibujaste ayer es mentira hoy.' },
      sala_cristales:   { name:'Sala de los Cristales Oscuros', x:42, y:32, color:'#6c3483', icon:'💎', connections:['piso8_laberinto'], desc:'Cristales negros que absorben la luz y emiten algo distinto. Contienen memorias. No todas son tuyas.' },
      piso13_construccion:{ name:'La Construcción del Rey — Piso 13', x:58, y:22, color:'#440044', icon:'👑', connections:['piso8_laberinto','camara_sacrificio','piso20_corazon'], desc:'Lo que el primer rey construyó en el fondo y nunca explicó. Demasiado ordenado para ser natural. Demasiado oscuro para ser humano.' },
      camara_sacrificio:{ name:'Cámara del Sacrificio',       x:28, y:15, color:'#880000', icon:'🔮', connections:['piso13_construccion'], desc:'Una sala con un altar que todavía funciona. No sabes para qué. Tampoco quieres saberlo.' },
      piso20_corazon:   { name:'El Corazón de Aistair — Piso 20', x:72, y:10, color:'#1a0a1a', icon:'🌑', connections:['piso13_construccion','la_puerta'], desc:'El núcleo del dungeon. Aquí vive lo que Aistair realmente es. No un guardián. La mazmorra misma.' },
      la_puerta:        { name:'La Puerta del Fondo',         x:50, y:3,  color:'#d4af37', icon:'🚪', connections:['piso20_corazon'], desc:'La salida que todos dicen que no existe. Existe. Está sellada por algo que ningún condenado pudo vencer. Tú todavía no sabes qué es.' },
    },
    systemContext: 'Aistair es el dungeon más antiguo y letal del reino de Valdenn. Tiene al menos 20 pisos conocidos — nadie ha llegado al último y vuelto a contarlo. Fue construido hace 400 años por el primer rey, Aldren I por razones que nadie entiende. El jugador es una persona completamente ordinaria — sin clase, sin magia, sin entrenamiento militar. Fue condenada injustamente por el Consejero Malrik, quien mató a su familia para silenciar lo que el jugador vio por accidente. El juicio duró tres horas. La sentencia fue Aistair. REGLAS DE DIFICULTAD PARA LA IA NARRADORA: (1) El jugador NO tiene habilidades de clase ni magia. Sus únicos recursos son su cuerpo, su mente y lo que encuentre en el dungeon. Tratar al jugador como lo que es — una persona normal. (2) Los enemigos del Piso 1 ya son peligrosos para alguien sin entrenamiento. Una rata de dungeon puede infectar una herida. Una sombra errante puede matar de un golpe si el jugador no actúa con inteligencia. No son "monstruos débiles de nivel 1" — son criaturas que evolucionaron en siglos de oscuridad. (3) El combate debe sentirse pesado y con consecuencias reales. Un golpe recibido duele, sangra, limita movimiento. No hay curación fácil. Los recursos son escasos. (4) El dungeon consume — cada decisión importa, cada error tiene costo. La supervivencia se logra con astucia, observación y paciencia, no con stats. (5) La narrativa debe mantener la presión emocional: el jugador sabe lo que Malrik hizo, sabe que su familia está muerta, sabe que nadie lo busca. Esa rabia es su único combustible. Los condenados anteriores dejaron rastros: campamentos abandonados, mensajes grabados en paredes, cadáveres en posiciones que cuentan historias. Algunos sobrevivieron décadas en los pisos superiores sin intentar bajar. La única salida real está en el Piso 20, sellada por algo que ningún condenado pudo vencer. (6) REGLA ABSOLUTA — POBLACIÓN DEL DUNGEON: En Aistair NO HAY personas humanas ni humanoides aliados o neutros. SOLO hay monstruos, criaturas, y rastros mudos de los condenados anteriores (cadáveres, mensajes grabados, objetos abandonados). No existen vendedores, comerciantes, refugiados, guardias, viajeros ni ningún humano vivo dentro del dungeon. Las dos únicas excepciones narrativas son dos personajes específicos que el jugador encontrará mucho más adelante en pisos profundos — hasta ese momento, cualquier presencia "humana" dentro de Aistair es un monstruo que imita la forma humana o una trampa. Nunca generes encuentros con personas en los pisos iniciales.',
  },
  kisaki: {
    id:'kisaki', title:'KISAKI', subtitle:'El Juego Que No Cerró',
    category:'especial',
    tagline:'Tu MMORPG favorito cerró sus servidores. Pero tú no saliste. Ahora estás dentro, años después, y tu personaje nivel 100 gobierna este mundo como un tirano.',
    tone:'Dramático · Identidad · Confrontación con uno mismo',
    icon:'🎮',
    available: true,
    chapters: ['Los Servidores Cerraron','Bienvenido al Mundo Real','Nivel 1 en un Mundo que Fue Tuyo','El Tirano de Tu Creación','Lo Que Hizo con el Poder','Enfrentar al Personaje','¿Qué Hace Kisaki Ahora?'],
    modifiers: {
      xpMult: 2.5,
      startGold: 0,
      statMult: 0.6,
      startSkills: [],
      startItems: [
        { name:'Guía del Juego (Desactualizada)', icon:'📔', desc:'Mecánicas del MMORPG tal como las recuerdas. El mundo evolucionó sin ti.' },
        { name:'ID de Jugador', icon:'💳', desc:'Kisaki_JP. Tu cuenta. Tu personaje la usa ahora para otro propósito.' },
      ],
    },
    systemContext: `Kisaki es un japonés de 23 años. Su MMORPG favorito de realidad virtual cerró servidores. En el último día, al cerrarse, no salió — quedó atrapado dentro. Pero en vez de encarnar su personaje nivel 100 (el mejor del servidor), apareció como un personaje nuevo, nivel 1, con su propio aspecto. Está varios años después de los eventos del juego. Su personaje nivel 100 (llamado "El Señor Kisaki" por los habitantes) gobierna este mundo como un tirano egoísta y avaro — usando exactamente las mecánicas del juego que él diseñó para ser eficiente, pero sin empatía. Los NPCs del juego se volvieron personas reales con vidas reales. Kisaki (el jugador) debe sobrevivir en un mundo que su alter ego arruinó, con mecánicas que conoce pero un cuerpo que empieza desde cero. El encuentro final con "El Señor Kisaki" es enfrentarse al peor de sus instintos de jugador hecho persona.`,
  },
};

const STORY_CATEGORIES = {
  estandar:  { label:'⚔ Historias Estándar', color:'var(--lavender2)' },
  traicion:  { label:'🗡 Traición & Venganza', color:'var(--crimson2)' },
  villano:   { label:'😈 El Lado Oscuro', color:'#ff6b35' },
  especial:  { label:'★ Historias Especiales', color:'#5dade2' },
};

export { STORIES_DATA, STORY_CATEGORIES };

