# UMBRAL 2.0 — Documento de Diseño

> Concepto central: UMBRAL es una novela isekai interactiva narrada por IA. En esta versión 2.0, el objetivo es transformarla de "lector de respuestas de IA" a un RPG narrativo con agencia real, combate profundo, sistemas de progresión interconectados y un mundo que vive con o sin el jugador.

---

## 1. Filosofía del rediseño

- **La narrativa debe ser interactiva**, no una pared de texto.
- **El combate debe tener ritmo**: acción en tiempo real → respiro táctico → acción.
- **Cada sistema debe conectarse con los demás**: cazar da materiales, materiales mejoran equipo, equipo abre zonas, zonas tienen aliados, aliados desbloquean tácticas.
- **La IA es directora**, no solo escritora: administra tiempo, consecuencias, encuentros y misiones secundarias.
- **El jugador siente que sus decisiones pesan**: flags, anclas, muertes de NPCs, facciones y temporizadores visibles.
- **El mundo de Umbral es un tejido de historias**: cada partida puede alterar el mundo compartido para futuras historias.
- **Eventos de escala transforman el mundo**: amenazas y climax que dejan huella permanente.
- **La UI debe sentirse viva**: dinámica, profesional, inmersiva y reactiva al estado del mundo.

---

## 2. Pilares de mejora

### 2.1 Narrativa interactiva

- **Momentos de Tensión**: escenas donde la IA devuelve opciones estructuradas con costes reales, skill checks visibles y timers opcionales.
- **Memoria por capas**: el prompt no envía todo el historial, solo lo relevante (estado vital, anclas relacionadas, flags pendientes, NPCs presentes).
- **Chain-of-thought oculto**: la IA razona primero (`reasoning`) y luego genera la respuesta.
- **Predicción de consecuencias**: el jugador puede preguntar "¿qué pasaría si...?" antes de actuar.
- **Citas narrativas**: encuentros íntimos con aliados/NPCs donde las elecciones importan más que los números.
- **Romance por momentos clave**: no sube por acumulación, sino por eventos desbloqueables de confianza.

### 2.2 Combate reinventado

- **Ritmo de latido**: acción en tiempo real alternada con **Ventanas de Enfoque** donde el tiempo se ralentiza.
- **Posturas cambiables**: Férrea, Veloz, Letal, Arcana, Sombría. Cada una altera reglas, botones y ventanas de parry/esquiva.
- **Combos y reacciones**: secuencias como Atacar → Esquivar → Atacar desbloquean movimientos especiales.
- **Parry/Bloqueo/Esquiva con timing real**: mantener el sistema actual pero enriquecido por posturas.
- **Enemigos con identidad**: nombres, lore, fases de vida, partes destructibles y estados emocionales.
- **Jefes por fases**: cambian de patrón cada 25% de HP.
- **Aliados tácticos**: órdenes precisas, ataques combinados, roles y lealtad.
- **Entorno interactivo**: objetos, altura, trampas naturales.
- **Drama/Epicidad**: barra de Drama que activa Momentos Heroicos con cámara lenta y música.
- **Ranking post-combate**: S/A/B/C según estilo, daño recibido, combos y uso de entorno.

### 2.3 Progresión y especialización

- **Árbol de especialización funcional**: al nivel 5 y 10 se eligen caminos que cambian reglas de juego, no solo stats.
- **Transformaciones**: se mantienen pero con costes narrativos y combate más profundo.
- **Títulos por nivel**: ya existen, se conservan.

### 2.4 Romance y vínculos

- **Máscara pública / herida central / lenguaje de amor** por personaje.
- **Diálogos íntimos** en ventana aparte con temas estructurados + chat libre (para aliados de alta lealtad).
- **Ventajas por conversar**: técnicas de combate, debilidades de enemigos, objetos personales, ataques combinados.
- **Lealtad separada de afinidad**: los aliados pueden quererte pero no confiar en tus órdenes.

### 2.5 Inventario y equipo

- **Inventario infinito pero organizado** por categorías: armas, armaduras, accesorios, materiales, consumibles, objetos de historia, miscelánea.
- **Filtros, búsqueda y comparador de equipo**.
- **Objetos con identidad**: nombre, apodo, origen, rareza, calidad, efectos pasivos e historia vinculada.
- **Tablas de botín** por zona/enemigo con probabilidades (común/raro/épico/legendario).
- **Cofres con niveles de bloqueo**: cerrado, maldito, sellado.
- **Sets de equipo guardables**: hasta 3 configuraciones para cambiar según situación.
- **Pantalla de preparación pre-combate**: ajustar equipo, consumibles rápidos, postura inicial y órdenes de aliados.

### 2.6 Forja y mejora

- **Materiales** de enemigos y zonas: pieles, huesos, esencias, minerales, hierbas.
- **Tipos de mejora**:
  - Afilar/Reparar: recupera calidad y daño base.
  - Encantar: añade efectos elementales o pasivos.
  - Infundir: añade alma/memoria/ancla, otorga poder y lore.
  - Renombrar: nombre único según kills o historia.
  - Evolucionar: arma épica que cumple condiciones se vuelve legendaria.
- **Ubicaciones de forja**: herrero del pueblo, forja élfica, altar olvidado, campamento propio si se desbloquea.

### 2.7 Party y reclutamiento

- **Reclutamiento por etapas**: Desconocido → Conocido → Interés → Prueba de confianza → Aliado provisional → Aliado permanente.
- **Límite de party**: máximo 4 en campo (jugador + 3 aliados). Más aliados en reserva en el campamento.
- **Compatibilidad**: algunos aliados no pueden estar juntos.
- **Lealtad**: sube cumpliendo promesas y protegiendo; baja sacrificando o ignorando.
- **Consecuencias**: aliados pueden desobedecer, abandonar o traicionar.

### 2.8 Mundo abierto y tiempo

- **Calendario del mundo**: acciones consumen tiempo (días/horas).
- **Actividades por zona**: cazar, farmear, explorar ruinas, hacer guardia, entrenar, conversar, comerciar, investigar, descansar, meditar.
- **Temporizadores visibles de misión**:
  - Crítica: horas/días.
  - Alta: días.
  - Media: semanas.
  - Baja: meses/años.
  - Sin presión: infinito.
- **El mundo avanza sin ti**: facciones, NPCs y zonas cambian si ignoras amenazas.

### 2.9 Campamento

- **Base central** accesible desde zonas seguras (o como una zona física en el mapa, pendiente de decisión).
- **Funciones**:
  - Gestionar aliados activos y reserva.
  - Forja básica.
  - Descansar y recuperarse.
  - Acceder al inventario completo.
  - Planificar viajes y ver temporizadores.
  - Mejorar el campamento para desbloquear más funciones.

### 2.10 Eventos de escala

- **Eventos que transforman el mundo**: amenazas, invasiones, despertares de dioses, guerras, cataclismos.
- **Escalas**: local, regional, global y temporal.
- **Fases**: semilla → escalada → punto de inflexión → clímax → resolución.
- **Consecuencias persistentes**: zonas destruidas, facciones cambiadas, NPCs muertos, nuevas zonas desbloqueadas.
- **Notificación especial**: alerta de escala con temporizador visible y opciones de respuesta global.
- **Origen mixto**: algunos eventos son narrativos/programados, otros emergen de flags y decisiones del jugador.

### 2.11 Coexistencia de historias y Shared World State

- **WorldMemory**: estado global persistente que guarda las grandes consecuencias de cada partida.
- **Sincronización automática**: al terminar una historia o alcanzar ciertos hitos, el mundo se sincroniza automáticamente con `WorldMemory`.
- **Solo grandes consecuencias se sincronizan**: destrucción de zonas, muerte de NPCs importantes, ascenso/caída de dioses, eventos de escala completados.
- **Historias crossover cerradas**: Re:Zero y crossovers son cápsulas que no alteran `WorldMemory`.
- **Orden libre**: el jugador puede iniciar cualquier historia en cualquier orden. El juego sugiere un orden saga, pero no lo impone.
- **Líneas temporales**: cada partida es un hilo. `WorldMemory` registra el resultado de los hilos completados. Las historias nuevas se adaptan a ese registro.
- **Adaptación narrativa**: si una zona fue destruida, las historias que la usan comienzan en ruinas, como preludio o con una variante.

### 2.12 Fin de historia y Modo Epílogo infinito

- **Condiciones de finalización**:
  - Final narrativo canónico (`storyComplete: true`).
  - Muerte permanente.
  - Abandono manual.
  - Tiempo agotado.
- **Modo Epílogo**: tras terminar, el jugador sigue en el mundo con su personaje final.
  - Contenido procedural infinito.
  - Misiones secundarias, caza, farmeo, forja, conversaciones, eventos de escala.
  - Encuentros con NPCs que recuerdan la historia.
  - Posibilidad de desbloquear finales alternativos.
- **Canonización automática**: los eventos principales se guardan en `WorldMemory` sin intervención del jugador.

### 2.13 UI/UX dinámica e inmersiva

- **Transiciones temáticas** entre actos y zonas.
- **Efectos ambientales** en la UI: lluvia, nieve, polvo, sangre según clima y estado.
- **Latido de pantalla** según tensión narrativa.
- **Paleta de colores adaptable** según alineamiento moral.
- **Retratos de NPCs** en conversaciones y combate.
- **Avatar del jugador** con expresiones según estado.
- **HUD dinámico** con eventos emergentes y temporizadores visibles.
- **Diario visual**: timeline interactivo con ramas de decisiones.
- **Modo cinematográfico**: ocultar UI durante momentos clave.
- **Panel de evento de escala**: toda la UI cambia temporalmente cuando ocurre algo grande.

### 2.14 Estructura de historias (implementación)

- **Reducción de 23 a 17 historias**, organizadas en ciclos narrativos.
- **Cada historia tiene duración objetivo**:
  - Épica: 10-12 capítulos (~8-15 horas).
  - Media: 7-8 capítulos (~4-7 horas).
  - Corta: 5-6 capítulos (~2-4 horas).
- **Aventurero Desde Cero es el buque insignia**: mayor profundidad, contenido y calidad como referencia para las demás.
- **Historias con mecánicas propias**: rangos de gremio, sistema de cicatrices, estabilidad divina, dungeon progresivo, competencia contra héroe, etc.
- **Crossovers cerrados**: Re:Zero, Kisaki y Sistema Roto son cápsulas que no alteran `WorldMemory`.
- **Pilares inamovibles por historia**: eventos clave que la IA directora respeta para evitar desviaciones drásticas del lore.
- **Orden libre**: el jugador puede iniciar cualquier historia sin requisitos previos.

#### Ciclos de historias

| Ciclo | Historias | Tipo |
|---|---|---|
| Llegadas | ECO, Maldición Heredada, Excavación, Aventurero Desde Cero | Estándar |
| Identidad | Réplica, El Mundo Que Te Recuerda, Paralelo | Introspectivas |
| Caída | Dios Roto, Cicatriz, Espejo, Aistair | Oscuras |
| Consecuencia | El Precio del Reino, Más Rápido Que el Héroe, El Monstruo Que Hizo el Héroe | Morales |
| Culminación | El Recipiente | Épica final |
| Especiales | Re:Zero, Kisaki, El Sistema Está Roto | Crossovers/cápsulas |

#### Historia culminante: El Recipiente

- Historia épica que ocurre después de la Era de la Ruptura.
- El jugador es invocado a un Umbral gobernado por el Héroe Tirano.
- Objetivo: derrocar al Héroe Tirano.
- Plot twist: el jugador es un recipiente creado por el Héroe para transferir su conciencia.
- Múltiples finales: aceptar la fusión, destruir al Héroe, reemplazarlo sin corromperse, romper el ciclo, sacrificio.
- El Héroe Tirano es el protagonista de la primera historia del orden saga.

### 2.15 Mejoras específicas de historias

- **Aventurero Desde Cero**: sistema de rangos con peso social, rivalidades progresivas, base del gremio como campamento, arco final en la Frontera Norte.
- **ECO**: despertar de ecos en orden no lineal, interferencias de ecos en narrativa y combate, decisión final sobre el sistema de invocación.
- **Maldición Heredada**: temporizador de 21 días visible, corrupción progresiva que afecta diálogos y opciones, múltiples caminos para romper la maldición.
- **Excavación**: sistema de capas con reglas cambiantes, supervivencia en profundidad, cultura propia de los habitantes del subsuelo.
- **Réplica**: facciones del Primero y del Segundo activas, tercera facción que busca romper el ciclo.
- **El Mundo Que Te Recuerda**: mapa propio de Aeldryn, objetos vinculados a la sangre, deuda pendiente del ancestro.
- **Paralelo**: amenaza externa que obliga a cooperar con el otro tú, resolución con múltiples finales.
- **Dios Roto**: facciones Justicieros/Temerosos/Exterminadores con misiones propias, sistema de estabilidad divina.
- **Cicatriz**: cicatrices específicas con nombres y efectos, reacción del mundo según cantidad de cicatrices.
- **Espejo**: corrupción mecánica que mide cuánto te pareces al enemigo.
- **Aistair**: dungeon que aprende, notas de condenados, sistema de supervivencia.
- **El Precio del Reino**: mundo paralelo tangible con familia concreta, cada uso de magia tiene costo visible.
- **Más Rápido Que el Héroe**: Aldric es genuinamente bueno, comparaciones constantes, mundo elige bando.
- **El Monstruo Que Hizo el Héroe**: mecánica de revelación pública, juicio/confrontación social como clímax.

### 2.16 Evento de escala SSS+ (mecánica)

- **Evento de escala global**: la Era de la Ruptura, donde pasado, presente y futuro se rompen.
- **Efectos implementables**:
  - Cambia el estado de zonas en `WorldMemory`.
  - Desbloquea nuevas zonas y sella otras.
  - Activa eventos menores derivados (apariciones de dioses del pasado, héroes antiguos, invocados, corrupciones, cultos).
  - Afecta el tono y las opciones de todas las historias del presente.
  - Desbloquea la historia culminante **El Recipiente**.
- **Origen mixto**: evento narrativo principal + eventos emergentes generados por la IA directora.
- **Lore detallado**: ver `LORE.md`.

### 2.17 IA como directora narrativa

- **Genera misiones secundarias** a partir de anclas, flags, aliados y objetos.
- **Administra el tiempo del mundo**: actualiza facciones, NPCs y zonas cuando pasa el tiempo.
- **Crea encuentros dinámicos**: noticias, mensajeros, emboscadas, oportunidades.
- **Equilibra recompensas**: rige tablas de botín y dificultad.
- **Narra consecuencias temporales**: qué encontraste al volver de farmear.
- **Validación de esquema JSON** para comandos de la IA.
- **Respeta pilares inamovibles** de cada historia para mantener coherencia narrativa.

---

> **Nota sobre lore**: el lore detallado del mundo de Umbral (cronología completa, evento SSS+, mitología, facciones, etc.) se documentará en un archivo separado. `DESIGN.md` se centra en mecánicas, sistemas y estructura de implementación.

## 3. Decisiones de diseño confirmadas

| Pregunta | Respuesta |
|---|---|
| Inventario | Infinito pero organizado por categorías. |
| Campamento | Sí, base central. |
| Conversaciones | Híbrido: estructuradas por temas + chat libre (preferiblemente para aliados de alta lealtad). |
| Forja | Completa: reparar, encantar, infundir, renombrar, evolucionar. |
| Temporizadores | Visibles y estrictos según urgencia. |
| Party | Máximo 4 en campo (jugador + 3), con reclutamiento por etapas y compatibilidad. |
| Shared World State | Automático. Las grandes consecuencias se sincronizan solas. |
| Crossovers | Cerrados (cápsulas). No afectan `WorldMemory`. |
| Orden de historias | Libre. El juego sugiere saga pero no impone orden. |
| Eventos de escala | Mixtos: narrativos/programados + emergentes de decisiones. |
| Epílogo | Infinito y procedural tras terminar una historia. |
| Canonización | Automática al finalizar. |
| Historia buque insignia | Aventurero Desde Cero. |
| Número de historias | 18 historias de Umbral (incluyendo El Recipiente) + 3 crossovers/cápsulas. |
| Orden de historias | Libre, sin requisitos previos. |
| Estructura de historias | Ciclos narrativos con pilares inamovibles. |
| Evento SSS+ | Mecánica implementable; lore detallado en documento separado. |
| UI/UX | Rediseño dinámico e inmersivo por fases. |

---

## 4. Arquitectura de datos propuesta

```javascript
G = {
  // Estado actual se mantiene
  playerName, playerClass, level, hp, mp, str, mag, agi, vit,
  storyId, chapter, scene, morality, worldFlags, anchors, /* etc. */

  // Inventario organizado
  inventory: {
    weapons: [],
    armors: [],
    accessories: [],
    materials: [],
    consumables: [],
    questItems: [],
    misc: []
  },

  // Equipamiento
  equipment: { weapon: null, armor: null, accessory: null },
  equipmentSets: [
    { name: 'Cazador', weaponId, armorId, accessoryId, skills: [], stance: 'veloz' },
    { name: 'Tanque', weaponId, armorId, accessoryId, skills: [], stance: 'ferrea' },
    { name: 'Asesino', weaponId, armorId, accessoryId, skills: [], stance: 'letal' }
  ],

  // Party
  party: {
    active: [allyId1, allyId2, allyId3], // máximo 3
    reserve: [],
    compatibility: {} // mapa de tensiones entre aliados
  },

  // Campamento
  camp: {
    level: 1,
    unlocked: ['forge_basic', 'rest', 'storage'],
    alliesPresent: [],
    upgrades: []
  },

  // Tiempo y misiones
  time: { day: 1, hour: 8, totalHours: 8 },
  quests: {
    main: { id, title, urgency: 'critical', deadlineDays: 5, currentDay: 0 },
    secondary: [],
    completed: [],
    failed: []
  },

  // Mundo vivo
  worldState: {
    factionPower: {},
    zoneStatus: {},
    pendingEvents: []
  }
}

// WorldMemory — estado global persistente entre partidas
WorldMemory = {
  version: 1,
  lastSynced: 'timestamp',
  zones: {
    vaelmoor: { status: 'ruins', destroyedBy: 'player_name', turn: 145, story: 'eco' }
  },
  npcs: {
    lyra: { status: 'dead', killedIn: 'eco', by: 'player_name', turn: 89 }
  },
  gods: {
    sorvael: { status: 'imprisoned', story: 'dios_roto' }
  },
  globalFlags: [
    'caida_de_vaelmoor',
    'dios_roto_recordado'
  ],
  completedStories: ['eco'],
  activeScaleEvents: [],
  worldEra: 'Post-Caída'
}
```

---

## 5. Roadmap de desarrollo

### Fase 1 — Fundamentos (2-3 semanas)

- Reducir y modular `app.js` en controladores especializados:
  - `NarrativeController`: prompts y parseo.
  - `CombatController`: lógica de combate.
  - `WorldController`: tiempo, zonas, facciones, eventos.
  - `UIController`: actualización de vistas.
  - `InventoryController`: gestión de objetos.
  - `PartyController`: aliados, lealtad, conversaciones.
- Implementar validación de esquema JSON para comandos de la IA.
- Sistema de skill checks visibles con dados.
- Definir nuevas estructuras de estado (`inventory`, `party`, `camp`, `quests`, `time`, `worldState`).

### Fase 2 — Combate reinventado (2 semanas)

- Posturas cambiables en Ventana de Enfoque.
- Sistema de combos y reacciones.
- Jefes por fases y enemigos con partes destructibles.
- Aliados tácticos con órdenes precisas.
- Entorno interactivo en combate.
- Barra de Drama y Momentos Heroicos.
- Ranking post-combate (S/A/B/C).

### Fase 3 — Narrativa interactiva (2-3 semanas)

- Momentos de Tensión con choices estructuradas y costes.
- Memoria por capas en prompts.
- Citas narrativas y romance por momentos desbloqueables.
- Ventana de diálogo íntimo con temas estructurados + chat libre.
- IA directora generando misiones secundarias y consecuencias.

### Fase 4 — Mundo vivo (2 semanas)

- Facciones, reputación y poder dinámico.
- Eventos dinámicos por zona.
- Zonas que cambian visualmente según decisiones.
- Calendario del mundo con consecuencias temporales.
- Noticias, mensajeros y encuentros emergentes.

### Fase 5 — Inventario, forja, campamento y party (2-3 semanas)

- Inventario organizado con filtros y comparador.
- Tablas de botín por zona/enemigo.
- Cofres con bloqueos.
- Sets de equipo y pantalla de preparación pre-combate.
- Sistema de forja completo.
- Campamento funcional con mejoras.
- Reclutamiento por etapas y gestión de party.

### Fase 6 — Eventos de escala y Shared World State (2-3 semanas)

- Implementar `WorldMemory` persistente.
- Sistema de sincronización automática al finalizar historias o hitos clave.
- Generador de eventos de escala narrativos y emergentes.
- Consecuencias persistentes en zonas, facciones y NPCs.
- Adaptación de historias nuevas según `WorldMemory`.
- Panel de evento de escala en UI.

### Fase 7 — UI/UX rediseñada (2-3 semanas)

- Rediseño visual global coherente.
- Transiciones temáticas y efectos ambientales.
- Retratos de NPCs y avatar del jugador.
- HUD dinámico con eventos emergentes y temporizadores.
- Diario visual y mapa interactivo mejorado.
- Modo cinematográfico.
- Responsive y accesibilidad.

### Fase 8 — Rediseño de historias (2-3 semanas)

- Reescribir las 17 historias de Umbral con estructura de ciclos.
- Definir pilares inamovibles por historia.
- Asignar duración objetivo (corta/media/épica) a cada historia.
- Implementar mecánicas propias de cada historia (rangos, cicatrices, estabilidad divina, etc.).
- Refinar `STORIES_DATA` con zonas, NPCs, misiones y contextos coherentes.
- Desarrollar Aventurero Desde Cero como buque insignia con contenido expandido.
- Desarrollar la historia culminante **El Recipiente** con sus múltiples finales.

### Fase 9 — Pulido (continuo)

- Mejorar prompts.
- Testear balance de combate, economía y progresión.
- Añadir contenido: más historias, enemigos, aliados, objetos.
- Optimizar prompts para reducir latencia.
- Refinar integración de todos los sistemas.

---

## 6. Flujo de ejemplo

1. El jugador acepta una misión secundaria para ayudar a un aldeano.
2. En lugar de avanzar la historia principal, viaja al bosque a **cazar**.
3. Derrota a **Vientogris**, un lobo alfa con 3 fases.
4. Obtiene **Piel de Alfa**, **Colmillo Afilado** y un **Objeto de historia**.
5. Vuelve al **campamento**, habla con su aliada arquera y desbloquea la técnica **Flecha Envenenada**.
6. Lleva el colmillo al herrero del pueblo y forja una **Daga Muerdelobo**.
7. La daga evoluciona tras matar 10 bestias más.
8. El temporizador de la misión principal indica: **Quedan 2 días**.
9. La IA directora genera un evento: un mensajero llega al campamento con noticias de que la aldea objetivo está siendo atacada.
10. El jugador decide si apresura el viaje o termina de mejorar su equipo.

---

## 7. Principios de desarrollo

El desarrollo de UMBRAL 2.0 se rige por los principios detallados en `AGENTS.md`. Los puntos esenciales son:

1. **La visión primero, el código después.** Cada sistema debe conectar con el tejido general del juego.
2. **Arquitectura antes de features.** Se define el contrato, las entradas, las salidas y las mutaciones de estado antes de implementar.
3. **Calidad sobre velocidad.** Se prioriza entregar menos funcionalidades bien hechas antes que muchas a medias.
4. **El juego actual debe seguir funcionando.** Las refactorizaciones son incrementales y reversibles.
5. **Documentar lo que se construye.** Cada cambio se acompaña de la actualización de `DESIGN.md`, `LORE.md` o `AGENTS.md` según corresponda.
6. **Decisiones importantes, siempre con el usuario.** Lore, orden de historias, mecánicas centrales y arquitectura global requieren aprobación explícita.
7. **Profesionalismo en el repositorio.** Commits atómicos, versionado semántico, builds verificables y releases con notas de cambio.
8. **Enfoque a largo plazo.** Las 9 fases se entregan, se prueban y se ajustan; no se apresuran.

Para la metodología completa y los mínimos de calidad, consultar `AGENTS.md`.

---

## 8. Preguntas pendientes para cerrar el primer sprint

1. **¿Por cuál fase quieres empezar?**
   - A) Fase 1: Fundamentos + modularización.
   - B) Fase 2: Combate reinventado.
   - C) Fase 5: Inventario + Forja + Campamento.
   - D) Fase 3: Narrativa interactiva + conversaciones.
   - E) Fase 6: Eventos de escala + Shared World State.
   - F) Fase 7: UI/UX rediseñada.

2. **¿El campamento debe ser una zona física en el mapa o un overlay accesible desde zonas seguras?**

3. **¿El chat libre en conversaciones estará siempre disponible o solo con aliados de alta lealtad?**

4. **¿Los temporizadores deben mostrarse en días exactos o con lenguaje narrativo?**

5. **¿Prefieres implementar features rápidas para probar o construir sistemas robustos desde el inicio?**

6. **¿Hay juegos de referencia específicos que quieras que use como norte para algún sistema?**

7. **¿El rediseño de UI debe hacerse al principio como base visual, o al final como capa de pulido?**

8. **¿Quieres que empiece a preparar la estructura del documento de lore separado, o espero tu versión de la Era de la Ruptura?**
