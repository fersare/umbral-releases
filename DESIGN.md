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

### 2.18 Mapa del mundo

El mapa de Umbral es **tipo 2: mapa de regiones con terreno**, funcional primero y visualmente pulido en fases posteriores. Es un sistema de juego real, no decoración.

#### Arquitectura del mapa

- **Mapa mundial unificado**: todas las historias de Umbral ocurren en el mismo mundo, compartiendo regiones y zonas.
- **Crossovers separados**: Re:Zero, Kisaki y El Sistema Está Roto son cápsulas que no aparecen en el mapa de Umbral ni alteran `WorldMemory`.
- **Instancias narrativas dentro de Umbral**: algunas historias tienen zonas cerradas con mapa propio (ej. Aistair como dungeon de 20 pisos, ruinas selladas, Zonas Rupturadas). Estas se representan como "puertas" en el mapa mundial que conducen a una instancia.

#### Regiones principales

| Región | Característica | Historias asociadas |
|---|---|---|
| **Vaeldor** | Corazón del mundo, gremios, bosques | Aventurero Desde Cero, Más Rápido Que el Héroe |
| **Vaelith** | Ritualista, inestable, tierra de los Ecos | ECO |
| **Aldenmoor** | Reinos, maldiciones ancestrales | Maldición Heredada |
| **Velcarn** | Costas, cicatrices, coleccionistas | Cicatriz |
| **Dravenn** | Identidad fracturada, réplicas | Réplica, Paralelo |
| **Vaelmoor** | Mundos paralelos, sacrificio | El Precio del Reino |
| **Valdenn** | Dungeon Aistair, sentencia | Aistair |
| **Aeturnis** | Dioses, templos, política divina | Dios Roto |
| **Mireth** | Plano espejo, versiones alternativas | Paralelo |
| **Aeldryn** | Monumentos, ancestros invocados | El Mundo Que Te Recuerda |
| **Zonas Rupturadas** | Tiempo roto, ecos del pasado/futuro | Eventos de escala, El Recipiente |

#### Interactividad obligatoria

- **Viajar**: click en zona descubierta consume tiempo. El coste depende de la distancia, el terreno y el estado de la zona.
- **Explorar**: click en zona adyacente no descubierta inicia exploración con riesgo/recompensa.
- **Información al hover**: nombre, región, estado, facción dominante, quest activa, peligro estimado, recursos disponibles.
- **Filtros**: quests, facciones, recursos, eventos de escala.
- **Marcadores de historia**: indican dónde debe ir el jugador para continuar el capítulo actual.
- **Eventos visibles**: alertas de escala, zonas corruptas, facciones en guerra.
- **Fast travel**: desde el campamento/casa activa si está desbloqueado.

#### Archivos del mapa

| Archivo | Responsabilidad |
|---|---|
| `src/data/worldMap.js` | Datos maestros: `REGIONS`, `ZONES`, `RESOURCES` y helpers de consulta. Fuente única de verdad del mundo. |
| `src/controllers/mapController.js` | Lógica de viaje, descubrimiento, costes temporales y `worldState.zoneStatus`. Sin dependencias de UI. |
| `src/ui/mapRenderer.js` | Renderizado SVG del mapa y panel de detalle de zona. Sin lógica de estado. |
| `src/systems/world.js` | Capa de compatibilidad y coordenación. Delega en `MapController` y `MapRenderer`. |

#### Estados de zona

Cada zona puede tener estados que afectan narrativa, combate, comercio y viaje:

- `safe`: normal, comercio estable, viaje seguro.
- `tense`: facciones en conflicto, precios alterados, encuentros peligrosos.
- `dangerous`: enemigos activos, viaje arriesgado, mejores botines.
- `corrupted`: corrupción mágica, enemigos alterados, recursos especiales.
- `destroyed`: destruida por evento de escala o jugador; consecuencia persistente en `WorldMemory`.
- `prosperous`: economía fuerte, mejores precios, más misiones.
- `ruins`: ruinas explorables, secretos, peligros antiguos.

---

### 2.19 Hogar, propiedades y economía

El sistema de **hogar** transforma el campamento en una propiedad del jugador dentro del mundo. Aplica a todas las historias de Umbral; los crossovers no tienen este sistema.

#### Niveles de hogar

| Tipo | Cómo se obtiene | Funciones |
|---|---|---|
| **Campamento provisional** | Por defecto al inicio | Descanso básico, almacenamiento limitado, curación lenta. |
| **Cuarto alquilado** | Pagar en posada de ciudad | Mejor descanso, almacenamiento medio, acceso a tablón de misiones. |
| **Casa comprada** | Comprar en pueblo/ciudad | Almacén grande, taller básico, espacio para aliados, decoración. |
| **Propiedad rural** | Comprar fuera de ciudad | Huerto de hierbas, caza cercana, privacidad, expansiones baratas. |
| **Fortaleza/base** | Evento de historia o gran inversión | Forja completa, múltiples aliados, defensa, eventos especiales. |

#### Propiedades comprables

- Cada zona del mapa puede tener propiedades disponibles con precio y tipo.
- El jugador puede **comprar, vender, mejorar y alquilar** propiedades.
- Las propiedades generan ingresos pasivos si se alquilan.
- Cada propiedad tiene **upgrades**: forja, huerto, estudio, barracones, sala de trofeos, etc.
- El hogar **activo** es la base actual del jugador. Puede cambiarse entre propiedades poseídas.

#### Rol narrativo

- El hogar es principalmente **comodidad y progresión opcional**.
- En algunas historias, tener familia o pareja puede requerir una casa como condición narrativa.
- Aliados pueden vivir en el hogar, dando bonuses o desbloqueando diálogos.
- El hogar puede ser atacado o amenazado por eventos de escala.

#### Fuentes de ingreso

- **Misiones**: recompensas del gremio, nobles, facciones.
- **Materiales**: venta de pieles, minerales, hierbas, objetos comunes.
- **Forja**: crear y vender equipo.
- **Alquileres**: ingreso pasivo de propiedades poseídas.
- **Inversiones**: comprar negocios o tierras que generan ganancias periódicas.
- **Botín de combate**: oro y objetos vendibles.

#### Archivos del sistema de hogar

| Archivo | Responsabilidad |
|---|---|
| `src/data/properties.js` | Definición de tipos de propiedad, mejoras y propiedades del mundo. |
| `src/controllers/housingController.js` | Compra, venta, alquiler, mejoras, cobro de rentas y cálculo de bonus. |
| `src/state.js` | Estado `housing` con propiedades, mejoras y estadísticas económicas. |

---

### 2.20 Modo libre y actividades de zona

El modo libre no puede ser "escribir cazar y ya". Cada actividad debe tener un **sistema propio o minijuego** que sea significativo y conecte con el resto del juego.

#### Actividades por zona

| Actividad | Sistema / minijuego | Produce |
|---|---|---|
| **Cazar** | Sistema de pistas, seguimiento, emboscada y combate contra bestias específicas. | Pieles, huesos, carne, colmillos, esencias. |
| **Farmear / Recolectar** | Minijuego de timing o búsqueda en zonas con recursos limitados por día. | Hierbas, minerales, madera, bayas. |
| **Explorar ruinas** | Progresión por capas, decisiones de ruta, trampas, encuentros, cofres. | Objetos antiguos, materiales raros, lore, peligro. |
| **Hacer guardia** | Sistema de turnos donde ocurren eventos aleatorios con riesgo/beneficio. | Oro, reputación, encuentros con NPCs. |
| **Entrenar** | Sistema de ejercicios repetibles con coste de tiempo y energía. | XP, stats temporales, desbloqueo de técnicas. |
| **Conversar** | Diálogos estructurados con NPCs de la zona; sube afinidad/lealtad. | Información, misiones, técnicas de combate, romance. |
| **Comerciar** | Comprar/vender con precios dinámicos por facción y estado de zona. | Equipo, consumibles, materiales, propiedades. |
| **Investigar** | Sistema de pistas acumuladas sobre misterios de la zona/historia. | Revelaciones, misiones secundarias, objetos de historia. |
| **Descansar** | Elección de tipo de descanso (ligero, profundo, vigilado) con eventos. | Recuperación HP/MP, posibles encuentros o sueños. |
| **Meditar** | Minijuego de concentración para recuperar MP o limpiar estados. | MP, claridad, resistencia a estados negativos. |

#### Archivos del sistema de actividades

| Archivo | Responsabilidad |
|---|---|
| `src/data/activities.js` | Definición de actividades, tablas de caza, recolección, eventos de ruinas/guardia. |
| `src/controllers/activitiesController.js` | Resolución de actividades con sistemas reales, límites diarios y resultados estructurados. |
| `src/systems/time.js` | Avance del tiempo del mundo: sincroniza `G.time` y `G.timeOfDay`. |
| `src/data/forge.js` | Recetas de forja, niveles de calidad y tipos de equipo. |
| `src/controllers/forgeController.js` | Creación, mejora y reparación de equipo a partir de materiales. |
| `src/data/quests.js` | Plantillas de misiones por tipo (caza, recolección, exploración, etc.). |
| `src/controllers/questController.js` | Aceptar, progresar, completar y entregar misiones con recompensas. |
| `src/data/factions.js` | Facciones del mundo, territorios y relaciones. |
| `src/controllers/economyController.js` | Precios dinámicos, reputación y poder de facciones. |
| `src/app.js` | Integra las actividades en el modo libre y muestra tarjetas según el tipo de zona. |

#### Economía y facciones

- **Facciones**: Gremio de Aventureros, Corona de Aldenmoor, Templos de Aeturnis, Cazadores de Cicatriz, Secta del Umbral, Eruditos de Vaelith, Comerciantes Libres.
- **Reputación**: sube al completar misiones; afecta precios y recompensas.
- **Precios dinámicos**: dependen del estado de zona, reputación con la facción local y facciones aliadas/enemigas.
- **Poder de facción**: varía según eventos de mundo; afecta quién controla una región.
- **UI**: overlay de facciones con reputación y poder. |

#### Sistema de misiones

Las misiones conectan actividades con recompensas:

- **Tipos**: caza, recolección, exploración, investigación, recompensa, escolta.
- **Progreso automático**: matar enemigos, recolectar objetos, explorar ruinas e investigar avanzan las misiones activas.
- **Recompensas**: oro, XP y reputación.
- **UI**: overlay de misiones con activas y disponibles en la zona.

#### Estados de zona implementados

Cada zona tiene un estado (`worldState.zoneStatus[*].state`) que afecta viaje, combate, comercio y recolección:

| Estado | Efectos |
|---|---|
| `safe` | Normal. |
| `tense` | Viaje +15%, precios +20%, peligro +1, encuentros +15%. |
| `dangerous` | Viaje +30%, peligro +2, botín +35%, recursos +1, encuentros +35%. |
| `corrupted` | Viaje +40%, peligro +2, botín +50%, recursos +2, encuentros +45%. |
| `prosperous` | Viaje -10%, precios -15%, peligro -1, recursos +1. |
| `destroyed` | Viaje ×2, precios ×2, peligro +3, botín -50%. |
| `ruins` | Botín +25%, peligro +1, encuentros +25%. |

Los estados se visualizan en el mapa con color e icono, y se aplican automáticamente en viajes, caza, recolección, comercio y exploración. |

#### Diseño de cada actividad

##### Cazar

1. El jugador elige una zona con fauna.
2. Se generan pistas (huellas, sonidos, restos) que revelan la presa.
3. Elige táctica: emboscar, perseguir, usar cebo, esperar.
4. La táctica afecta probabilidad de éxito y calidad de la presa.
5. Si tiene éxito, entra en combate contra la bestia.
6. Tras el combate, obtiene materiales según tabla de botín y si dañó o no la piel.
7. Presas legendarias requieren investigación, preparación y quizás aliados.

##### Farmear / Recolectar

1. La zona tiene nodos de recursos con abundancia diaria.
2. El jugador recorre el área; algunos recursos requieren herramientas (pico, hacha, guantes).
3. Minijuego de timing para recolectar sin dañar el recurso.
4. Recursos comunes se renuevan cada día; raros tienen temporizadores más largos.
5. Zonas peligrosas tienen mejores recursos pero riesgo de encuentros.

##### Explorar ruinas

1. Entrada a una ruina o dungeon menor.
2. Progresión por salas con decisiones de ruta (izquierda/derecha/centro).
3. Cada sala puede tener: combate, trampa, cofre, lore, punto seguro.
4. Sistema de "profundidad": cuanto más profundo, mejor botín pero más peligro.
5. El jugador puede retirarse con lo recolectado o arriesgarse a seguir.
6. Morir o quedar atrapado tiene consecuencias narrativas o de estado.

##### Hacer guardia

1. El jugador pasa un turno patrullando una zona.
2. Ocurren 1-3 eventos aleatorios ponderados por el estado de la zona.
3. Eventos posibles: comerciante necesita ayuda, emboscada, avistamiento de bestia, mensajero, noche tranquila.
4. Las decisiones en los eventos afectan reputación, oro y facciones.

##### Entrenar

1. Elige enfoque: fuerza, magia, agilidad, vitalidad, técnica.
2. Cada sesión consume tiempo y energía.
3. Progresión con riesgo de lesión si se entrena demasiado.
4. Entrenar con un aliado desbloquea técnicas combinadas.

##### Conversar

1. Lista de NPCs presentes en la zona.
2. Diálogos estructurados por temas + chat libre para aliados de alta lealtad.
3. Cada conversación consume tiempo y puede revelar información, misiones o cambiar relaciones.
4. NPCs tienen horarios y ubicaciones; no siempre están disponibles.

##### Comerciar

1. Cada zona tiene comerciantes con inventario propio.
2. Precios dinámicos según: facción dominante, prosperidad de la zona, reputación del jugador, eventos activos.
3. El jugador puede vender materiales, equipo y objetos de historia.
4. Comerciantes especiales aparecen en ciertas condiciones.

##### Investigar

1. La zona tiene pistas dispersas (NPCs, objetos, lugares).
2. Al acumular pistas se desbloquean conclusiones.
3. Las conclusiones pueden abrir misiones secundarias, revelar secretos o desbloquear zonas.

##### Descansar

1. Elige duración y tipo de descanso.
2. Eventos nocturnos pueden ocurrir: sueños, emboscadas, visitas, revelaciones.
3. Descansar en casa/campamento seguro recupera más; descansar en zona peligrosa es arriesgado.

##### Meditar

1. Minijuego de respiración/concentración (puede ser visual o basado en timing).
2. Recupera MP y reduce estados negativos.
3. En historias específicas, la meditación puede tener efectos narrativos (contactar ecos, estabilizar divinidad).

---

> **Nota sobre lore**: el lore detallado del mundo de Umbral (cronología completa, evento SSS+, mitología, facciones, etc.) se documenta en `LORE.md`. `DESIGN.md` se centra en mecánicas, sistemas y estructura de implementación.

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
| Mapa | Tipo 2: mapa de regiones con terreno, funcional primero. Híbrido: mundo abierto unificado + instancias narrativas. |
| Hogar/propiedades | Sí, en todas las historias de Umbral. Comodidad principal, requisito narrativo opcional. |
| Economía | Múltiples fuentes: misiones, materiales, forja, alquileres, inversiones, botín. |
| Crossovers en mapa | No. Son cápsulas separadas que no aparecen en el mapa de Umbral. |
| Modo libre | Cada actividad tiene sistema propio o minijuego (cazar, farmear, explorar, etc.). |
| Recursos por zona | Sí. Cada zona tiene recursos específicos según su bioma y estado. |
| Viaje por mapa | Libre pero con coste de tiempo; restricciones dependen de la historia. |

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

  // Campamento / Hogar
  camp: {
    level: 1,
    unlocked: ['forge_basic', 'rest', 'storage'],
    alliesPresent: [],
    upgrades: []
  },

  // Hogar y propiedades
  housing: {
    activeProperty: null,      // id de la propiedad usada como base actual
    ownedProperties: [],       // [{ id, zone, type, upgrades, assignedAllies, storedItems }]
    rentIncome: 0,             // oro por día de alquileres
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
    zoneStatus: {},      // { [zoneId]: { status, faction, prosperity, event } }
    regionStatus: {},    // { [regionId]: { stability, season, controlledBy } }
    pendingEvents: [],
    discoveredZones: [],
    currentZone: null,
  },

  // Mapa
  map: {
    mode: 'world',         // 'world' | 'instance'
    instanceId: null,      // id de instancia activa (Aistair, etc.)
    filters: [],           // filtros visuales activos
    zoom: 1,
    pan: { x: 0, y: 0 },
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

> **Estado actual del rediseño (v2.0.0):**
> - ✅ **Fase 1** — Fundamentos completos: estado global v7, migraciones, controladores especializados (`NarrativeController`, `CombatController`, `PartyController`, `World*` controllers), validación de esquemas JSON para IA y sistema de skill checks con dados.
> - ✅ **Fase 2** — Combate reinventado: completada (posturas, Ventana de Enfoque, combos, drama, Momento Heroico, fases de jefe, partes destructibles, entorno interactivo, aliados tácticos, preparación pre-combate y ranking S/A/B/C).
> - ✅ **Fase 3** — Narrativa interactiva: cerrada.
> - ✅ **Fase 4** — Mundo vivo: facciones, reputación, poder dinámico, estados de zona, calendario y eventos emergentes.
> - ✅ **Fase 5** — Inventario, forja, campamento y party: completados, incluyendo sinergia de party, compatibilidad entre aliados y descanso en campamento.
> - ✅ **Fase 6** — Eventos de escala y Shared World State: `WorldMemory` persistente, comandos validados por esquema para registrar hitos, generador de eventos mundiales, adaptación de prompts con filtro estricto por historia, y panel de memoria en UI implementados.
> - ✅ **Fase 7** — UI/UX: design tokens, toasts, avatares, overlays ambientales, diario visual, modo cinematográfico y accesibilidad.
> - 🔄 **Fase 8** — Rediseño de historias: plantilla aplicada; Aventurero Desde Cero, El Recipiente, ECO, Dios Roto, Cicatriz y La Maldición Heredada rediseñados con sistemas propios; quedan historias especiales/crossovers.
> - 🔄 **Fase 9** — Pulido iniciado: balance centralizado en `balance.js`, tablas de botín ampliadas y prompts refinados con referencia a SAO.
> - 🔄 **Deuda técnica**: versiones alineadas a 2.0.0, esquema de guardado documentado y validado en `saveSchema.js`, `catch {}` vacíos eliminados.
> - ⏳ **Fase 9** — Pulido: continúa de forma incremental.

### Fase 1 — Fundamentos (2-3 semanas)

- Reducir y modular `app.js` en controladores especializados:
  - `NarrativeController`: prompts (`buildSystemPrompt`) y parseo.
  - `CombatController`: fachada de coordinación del sistema de combate.
  - `WorldController`: tiempo, zonas, facciones, eventos (cubierto por `mapController`, `economyController`, `worldEventsController`, `worldMemoryController`).
  - `PartyController`: NPCs, romance, familia y aliados activos.
  - `UIController`: actualización de vistas (parcial — paneles específicos siguen en `app.js` y se completarán en Fase 7).
  - `InventoryController`: gestión de objetos (parcial — helpers de equipo en `systems/equipment.js`; UI de inventario en `app.js` hasta Fase 7).
- Implementar validación de esquema JSON para comandos de la IA.
- Sistema de skill checks visibles con dados (`systems/skillChecks.js`).
- Definir nuevas estructuras de estado (`inventory`, `party`, `camp`, `quests`, `time`, `worldState`).

> **Implementado:** Los controladores obligatorios para narrativa, combate, mundo y party están extraídos. `app.js` sigue coordinando UI general e interacciones con el DOM; los paneles específicos de inventario y UI general se refactorizarán en Fase 7.

### Fase 2 — Combate reinventado (2 semanas)

- Posturas cambiables en Ventana de Enfoque.
- Sistema de combos y reacciones.
- Jefes por fases y enemigos con partes destructibles.
- Aliados tácticos con órdenes precisas.
- Entorno interactivo en combate.
- Barra de Drama y Momentos Heroicos.
- Ranking post-combate (S/A/B/C).

> **Entrega 2A — Posturas y Ventana de Enfoque (implementada):
> - `combatState` almacena postura, combos, drama, ranking y estado de jefe.
> - Seis posturas (`balanced`, `iron`, `swift`, `lethal`, `arcane`, `shadow`) con multiplicadores de daño recibido/infligido, velocidad de ataque, coste de MP, poder de habilidad y ventana de enfoque.
> - La Ventana de Enfoque reemplaza el antiguo sistema de parry/esquiva por timestamps: parry/esquiva/bloqueo dentro del timing óptimo anula o reduce el daño.
> - La UI de combate incluye barra de posturas actualizada dinámicamente.
> - Los multiplicadores de postura se aplican al daño del jugador, daño recibido, velocidad de ataque y costes de MP.
> - **Entrega 2B — Combo, Drama y Momento Heroico:**
>   - Combo que aumenta con golpes, parries/esquivas perfectas y aliados; se resetea al recibir daño (salvo durante Momento Heroico).
>   - Bonus de daño por combo hasta un máximo, con decaimiento por inactividad.
>   - Secuencias de combo (`Rompehierros`, `Hoja Arcana`, `Danza de Sombras`, `Flujo Táctico`) que otorgan stun, daño extra, robo de vida o devolución de MP.
>   - Barra de Drama que se llena con acciones ofensivas, defensivas perfectas y daño recibido.
>   - Momento Heroico activable al llenar el Drama: aumenta daño, velocidad de ataque y reduce daño recibido temporalmente.
>   - HUD de combo/drama/heroico integrado en el panel de combate.
> - **Entrega 2C — Fases de jefe, partes destructibles y entorno interactivo:**
>   - Jefes detectados por HP, patrón `boss` o flag `isBoss`; cambian de fase al cruzar umbrales de HP (75%, 50%, 25%).
>   - Cada fase aumenta el ATK del jefe y se notifica visualmente con barra de fases.
>   - Partes destructibles generadas por patrón; al destruirlas se debilita, expone o aturde al enemigo.
>   - Objetos de entorno interactivos (daño, curación, aturdimiento, MP) con usos limitados.
>   - El daño al enemigo se amplifica por el estado `exposed` acumulado al destruir partes.
>   - Uso de entorno contabilizado para el ranking post-combate.
> - **Entrega 2D — Aliados tácticos, preparación y ranking:**
>   - Órdenes de aliado (`balanced`, `aggressive`, `defensive`, `support`) configurables antes y durante el combate.
>   - Aliados defensivos pueden proteger al jugador; aliados de apoyo priorizan curación.
>   - Pantalla de preparación pre-combate con info del enemigo, selección de postura y órdenes de aliados.
>   - Tracking de rendimiento: daño infligido/recibido, parries, esquivas, combo máximo, objetos de entorno, turnos y aliados vivos.
>   - Ranking post-combate S/A/B/C con multiplicadores de recompensa (S×1.5, A×1.25, B×1.0, C×0.75).
>   - Overlay de resultado con estadísticas y recompensas finales.

### Fase 3 — Narrativa interactiva (2-3 semanas)

- Momentos de Tensión con choices estructuradas y costes.
- Memoria por capas en prompts.
- Citas narrativas y romance por momentos desbloqueables.
- Ventana de diálogo íntimo con temas estructurados + chat libre.
- IA directora generando misiones secundarias y consecuencias.

> **Entrega 3A — Memoria por capas, reasoning y predicción:**
> - Campo `reasoning` añadido al esquema de respuesta de la IA; el narrador razona en secreto antes de generar la narración.
> - `buildMemoryContext()` centraliza la memoria narrativa en 6 capas: estado vital, mundo, NPCs/relaciones, flags, anclas emocionales, arco narrativo y world memory.
> - El prompt de sistema ahora inyecta estas capas de forma ordenada, evitando duplicaciones y facilitando el control de contexto.
> - Comando `/prediccion [acción]` que consulta a la IA como director: devuelve un análisis de consecuencias probables sin mutar el estado del juego.
> - El razonamiento de cada predicción se registra en consola para depuración.
>
> **Entrega 3B — Momentos de Tensión:**
> - Nuevo esquema `tensionMoment` con título, descripción y 2-4 opciones.
> - Cada opción puede tener coste (HP, MP, oro, moralidad, tiempo, ítem) y/o tirada de habilidad.
> - Overlay modal pausa la narrativa hasta que el jugador elige.
> - Los costes se validan y aplican automáticamente; las opciones no asequibles aparecen deshabilitadas.
> - Tras la elección se envía el resultado a la IA para que continúe la escena respetando la tirada y los costes.
> - Integrado en `processResponse` sin romper el flujo normal de turnos.
>
> **Entrega 3C — IA directora: misiones secundarias y motor de consecuencias:**
> - Nuevo `src/systems/directorEngine.js` con funciones para ofrecer, aceptar y rechazar misiones dinámicas, y para aplicar consecuencias mecánicas.
> - Esquemas `directorQuest` y `consequences` en `AI_RESPONSE_SCHEMA`.
> - Prompt del narrador enseñado a cuándo ofrecer misiones y cuándo devolver consecuencias.
> - Overlay de propuesta de misión con hook, urgencia, zona/NPC objetivo, pasos sugeridos y recompensa.
> - Motor de consecuencias soporta: reputación, estado de zona, NPCs (disposición/estado de vida), flags, economía, relaciones, eventos mundiales y custom.
> - Las consecuencias se aplican automáticamente y se resumen en una notificación del sistema.
> - `package.json` actualizado para incluir `directorEngine.js` y `combatState.js` en `npm run check`.
>
> **Entrega 3D — Romance estructurado y diálogo íntimo:**
> - Esquema `romanceMilestone` en `AI_RESPONSE_SCHEMA` para hitos románticos con NPC, etapa, título, cambio de afinidad, narración y temas desbloqueados.
> - Prompt del narrador instruido para no forzar hitos y respetar la progresión lenta del romance.
> - Overlay de hito romántico que aplica el cambio de afinidad, registra el milestone y muestra temas desbloqueados.
> - Ventana de diálogo íntimo (`#intimate-dialogue-overlay`) con botones de temas estructurados + input de chat libre.
> - Comando `/hablar [nombre]` para abrir el diálogo íntimo manualmente.
> - Durante el diálogo íntimo la IA interpreta solo al NPC; las respuestas pueden usar `romanceUpdate` y `consequences`.
> - Estado `G.intimacyMode` para saber cuándo se está en conversación privada.
>
> **Fase 3 completada.**

### Fase 4 — Mundo vivo (2 semanas)

- Facciones, reputación y poder dinámico.
- Eventos dinámicos por zona.
- Zonas que cambian visualmente según decisiones.
- Calendario del mundo con consecuencias temporales.
- Noticias, mensajeros y encuentros emergentes.

> **Entrega 4A — Encuentros emergentes y mensajeros:**
> - Nuevo `src/systems/encounterEngine.js` con sistema determinista de encuentros.
> - Los encuentros se disparan al viajar a una zona y dependen de:
>   - `encounterChance` del estado de zona.
>   - Peligro base de la zona.
>   - Hora del día y clima.
> - Tipos de encuentro implementados: emboscada, patrulla, comerciante ambulante, refugiado, hallazgo de recursos, erudito errante.
> - La emboscada inicia combate con un enemigo generado dinámicamente según nivel y peligro de la zona.
> - Los demás encuentros aplican efectos mecánicos: oro, HP, XP, materiales, reputación o un NPC temporal.
> - Solo un encuentro por día en la misma zona para no saturar.
> - Integrado en `gameTravelTo()` con notificaciones y entradas de diario.
> - Estado `lastEncounterDay` / `lastEncounterZone` migrado a v7.
>
> **Entrega 4B — Eventos dinámicos por zona con resolución:**
> - `worldEventsController.js` refactorizado con plantillas de eventos interactivos.
> - Cinco plantillas base: asalto de bandidos, aumento de bestias, propagación de corrupción, auge comercial, ruinas descubiertas.
> - Cada evento tiene 3 opciones de resolución con costes (HP/MP/oro) y efectos (estado de zona, reputación, oro, HP, XP, poder de facción).
> - Los eventos persisten en `G.worldState.pendingEvents`, expiran tras un plazo y pueden ser resueltos desde un overlay modal.
> - `advanceWorld()` ahora expira eventos caducados antes de generar nuevos.
> - El campo `worldEvent` en `AI_RESPONSE_SCHEMA` permite a la IA directora lanzar eventos narrativos; si el `id` coincide con plantilla se usa esa, si no se genera un evento genérico.
> - Overlay `#zone-event-overlay` renderizado en `index.html` con estilos en `main.css`.
>
> **Entrega 4C — Poder territorial de facciones:**
> - `economyController.js` ahora gestiona influencia de facciones por zona (`factionControl` en `worldState.zoneStatus`).
> - `initFactionInfluence()` asigna el control inicial de cada zona a la facción predominante de su región.
> - `recalcFactionPower()` recalcula el poder de cada facción en base a:
>   - Ratio de zonas controladas dentro de sus territorios.
>   - Reputación del jugador con esa facción.
> - `setZoneControl()` permite cambiar el control de una zona; `getFactionTerritorySummary()` expone territorios controlados/disputados.
> - Eventos de zona (4B) ahora pueden incluir `zoneControl` en sus efectos para transferir zonas al resolverlos.
> - `tickFactionPower()` del `WorldEventsController` ahora puede producir pequeños cambios de influencia territorial automáticos (20% de probabilidad por tick).
> - UI de facciones mejorada: muestra zonas controladas/disputadas y una barra de poder territorial por facción.
>
> **Entrega 4D — Calendario y consecuencias temporales:**
> - Nuevo `src/systems/worldCalendar.js` con estaciones de 90 días (primavera/verano/otoño/invierno), año de 360 días.
> - `getCalendar()`, `getCurrentSeason()`, `getCalendarSummary()`.
> - Eventos programados con `scheduleEvent()` y `processScheduledEvents()`; se disparan cuando llega su `triggerDay`.
> - Deadlines de misiones: `setQuestDeadline()` y `checkQuestDeadlines()`; misiones vencidas fallan, aplican penalización de reputación y se registran en `WorldMemory`.
> - `questController.js` asigna plazos automáticos al aceptar según tipo de misión.
> - HUD actualizado: muestra icono de estación, nombre de estación y día absoluto junto a hora/clima.
> - Prompt de narrativa actualizado con capa de calendario/estación y notas sobre cómo la estación afecta el tono y dificultad.
>
> **Fase 4 completada.**

### Fase 5 — Inventario, forja, campamento y party (2-3 semanas)

> **Estado actual:**
> - ✅ `inventory2` ya existe en el estado con categorías: weapons, armors, accessories, materials, consumables, questItems, misc.
> - ✅ `forgeController.js` y `data/forge.js` proveen crafteo, mejora, reparación y calidades.
> - ✅ `housingController.js` y `data/properties.js` proveen compra/alquiler de propiedades y mejoras (forja, huerto, estudio, barracones, etc.).
> - ✅ Sistema de aliados básico: `partyController.js`, órdenes tácticas en combate, romance y NPCs.
> - ✅ Inventario categorizado con `inventoryManager.js`, pestañas, búsqueda, comparador y modal de acciones.
> - ✅ Tablas de botín formales (`lootTables.js`, `lootEngine.js`) y cofres en viajes.
> - ✅ Sets de equipo guardables (`equipmentSetManager.js`) y preparación pre-combate con preview.
> - ✅ Reclutamiento por etapas y gestión de party con capacidad ligada a propiedades.
>
> **Fase 5 completada.**
>
> **Entrega 5A — Inventario categorizado con filtros y comparador (cerrada):**
> - Nuevo `src/systems/inventoryManager.js` centraliza inventario categorizado.
> - Migrado el panel de inventario a `inventory2` con pestañas: Armas, Armaduras, Accesorios, Consumibles, Materiales, Objetos de historia, Misc.
> - Barra de búsqueda por nombre en tiempo real.
> - Modal de item unificado con acciones contextuales: equipar, usar (consumibles), soltar.
> - Comparador visual en el modal: muestra diferencia de bonus contra el equipo actual.
> - `equipItem()` ahora guarda el objeto en `inventory2`, devuelve el equipo previo al inventario y equipa el nuevo.
> - `addItem()` apila consumibles y materiales por nombre+efecto/icono.
> - Migración v7 mueve todos los items legacy de `G.inventory` a `inventory2` clasificados por slot/tipo.
> - Los consumibles del sidebar y las recompensas `newItem`/`newConsumable` sincronizan con `inventory2`.
>
> **Entrega 5B — Tablas de botín y cofres (cerrada):**
> - Nuevo `src/data/lootTables.js` con tablas por zona, por enemigo y de cofre.
>   - Rarezas: common, uncommon, rare con pesos y modificadores de suerte.
> - Nuevo `src/systems/lootEngine.js` para aplicar loot al estado y formatear resúmenes.
> - Integración de drops:
>   - Victoria de combate (`finishCombatVictory`): roll combinado de zona + enemigo, cantidad extra para jefes.
>   - Encuentros de recursos (`encounterEngine.js`): ahora usan tabla de zona.
>   - Recolección y exploración de ruinas (`activitiesController.js`): usan tablas de zona.
> - Nuevo encuentro `chest` en `encounterEngine.js`:
>   - Estados: locked, cursed, sealed.
>   - Recompensa desde `CHEST_LOOT`.
>   - Overlay `#chest-overlay` con animación y resumen de contenido.
> - Panel de ranking post-combate ahora muestra el botín obtenido.
>
> **Entrega 5C — Sets de equipo y preparación pre-combate (cerrada):**
> - Nuevo `src/systems/equipmentSetManager.js` para gestionar hasta 3 sets (`G.equipmentSets`).
>   - `saveEquipmentSet(index)`: guarda instantánea de arma, armadura y accesorio.
>   - `loadEquipmentSet(index)`: mueve equipo actual al inventario, retira items del set y los equipa.
>   - `clearEquipmentSet(index)` y `getSetStatsPreview(set)` para preview sin mutar estado.
> - Panel de equipo (`tab-equip`) ahora muestra los 3 sets con resumen de bonus y botones de guardar/cargar/borrar.
> - Pantalla de preparación pre-combate (`#combat-prep-overlay`) extendida:
>   - Lista de sets con diferencia de stats respecto al equipo actual.
>   - Botón para equipar un set directamente desde la preparación.
>   - Preview de stats totales (base + equipo actual).
> - `migrations.js` normaliza `equipmentSets` a 3 entradas en v7.
>
> **Entrega 5D — Reclutamiento por etapas y gestión de party (cerrada):**
> - `partyController.js` ahora define etapas de reclutamiento:
>   `unknown → known → interested → tested → provisional → permanent`.
> - `recruitStageAdvance(npcName, event)` avanza aliados según eventos (`met`, `dialogue`, `gift`, `quest`, `battle`, `intimate`).
>   - Requiere afinidad mínima para la siguiente etapa y suma lealtad.
>   - Al alcanzar `permanent`, el aliado entra en party activa si hay capacidad; si no, espera en el campamento.
> - Panel de party en la pestaña NPCs:
>   - Lista de aliados permanentes activos con selector de orden por defecto y botón para dejar en campamento.
>   - Sección de reserva con aliados en el campamento y botón para llamarlos.
>   - Capacidad mostrada como `activos/capacidad`.
> - Capacidad de party calculada en `housingController.js` por mejoras `allyCapacity` (barracones).
> - Integración con sistemas existentes:
>   - Completar misión con `npcName` avanza reclutamiento.
>   - Hitos románticos y conversaciones íntimas avanzan reclutamiento.
>   - `getActiveAllies()` ahora filtra por etapa `permanent` + ubicación `active` + vivo.
> - `migrations.js` inicializa campos `recruitStage`, `loyalty`, `defaultOrder` y `partyLocation` en NPCs legacy.

> **Entrega 5E — Sinergia y gestión avanzada de party (cerrada):**
> - Creado `src/systems/partySynergy.js`: calcula bonificaciones de party según diversidad de roles, complementariedad de órdenes, lealtad y afinidad.
> - Bonificaciones aplicadas en combate (daño y curación de aliados) y recompensas de victoria (XP y oro).
> - Matriz de compatibilidad entre aliados permanentes (`G.party.compatibility`).
> - Campo `G.party.synergy` añadido al estado y migración v7.
> - Añadido `restPartyAtCamp()` en `partyController.js`: aumenta lealtad de aliados permanentes al descansar.
> - Corregido bug en `ensureRecruitFields` que forzaba etapa `interested` en aliados con etapa avanzada.
> - Tests en `tests/partySynergy.test.js` (8 tests) y `tests/party.test.js` (2 tests).

### Fase 6 — Eventos de escala y Shared World State (2-3 semanas)

- Implementar `WorldMemory` persistente.
- Sistema de sincronización automática al finalizar historias o hitos clave.
- Generador de eventos de escala narrativos y emergentes.
- Consecuencias persistentes en zonas, facciones y NPCs.
- Adaptación de historias nuevas según `WorldMemory`.
- Panel de evento de escala en UI.

> **Implementado:**
> - `WorldMemoryController` registra eventos, muertes de NPC, zonas destruidas, ascensos/caídas de facciones, historias completadas y decisiones clave.
> - **Validación de esquema simple (sin dependencias externas)** en `WorldMemoryController` y `WorldEventsController`: `recordWorldEvent()` y las funciones derivadas validan campos obligatorios y tipos; `generateWorldEvent()`, `instantiateEvent()` y `pushPendingEvent()` validan la estructura mínima de eventos pendientes. Los errores lanzan `WorldMemoryValidationError` / `WorldEventValidationError` en lugar de silenciarse.
> - `AI_RESPONSE_SCHEMA` incluye el campo `worldMemory` para que la IA anuncie hitos mundiales de forma validada.
> - `WorldEventsController` genera eventos emergentes diarios que mutan estados de zona y poder de facciones.
> - **Registro `GLOBAL_WORLD_EVENTS`**: eventos cross-historia (`eco_awakened`, `god_redeemed`, `curse_sealed`, `scar_war`, `tyrant_rejected`, `umbral_broken`) con id, nombre, descripción, condición de activación (`storyId` + `ending` o `tag`) y efectos opcionales sobre reputación, poder de facción, estado de zona y control de zona.
> - `triggerGlobalEvent(eventId, context)` activa un evento global previniendo duplicados, validando su condición y aplicando sus efectos mecánicos mediante `economyController` y `mapController`.
> - Helpers globales: `getGlobalMemory()`, `summarizeGlobalMemory(limit)` y `getCrossStoryImpact(storyId)` para inyectar ecos cross-historia en prompts de IA.
> - El prompt de historia inyecta automáticamente un resumen de `WorldMemory` filtrado estrictamente: solo eventos del `storyId` actual o eventos marcados como globales. Nunca se cruza contenido de otra historia sin autorización explícita.
> - Panel de memoria del mundo accesible desde el HUD lateral (`🌍 Mundo`).
> - Cada historia mantiene su propio `WorldMemory`: los eventos de sistema se etiquetan con `storyId` y los eventos globales requieren el flag explícito `global: true`.
> - `recordWorldEvent()` ahora asigna `storyId` por defecto y soporta `global`.
> - Las muertes mecánicas de NPCs se registran en WorldMemory desde `partyController.js`.
> - Las decisiones clave manuales (`data.keyChoice`) se sincronizan con `worldState.memory.keyChoices`.
> - El estado inicial incluye `worldState.memory` con `globalEventsTriggered`.
> - Nuevo comando `/completar [final]` y función `completeStory(ending)` para finalizar una historia; la IA también puede dispararlo con el comando `story_completed` de `worldMemory`.
> - Overlay de historia completada con título, final y día.
> - Panel de memoria del mundo con filtro por tipo de evento.
> - Tests en `tests/worldMemory.test.js` cubriendo registro, filtros, marcadores, resúmenes, validación de esquema, eventos globales, duplicados y `getCrossStoryImpact`.
>
> **Fase 6 completada y robustecida.**

### Fase 7 — UI/UX rediseñada (2-3 semanas)

> **Entrega 7A — Design tokens y utilidades CSS (cerrada):**
> - Tokens de diseño añadidos a `:root`: escala de espaciado, radios, sombras, transiciones, tipografía y z-index.
> - Utilidades atómicas globales: flex, grid, gap, padding/margin, texto, bordes, radios y sombras.
> - Mejoras de accesibilidad: `:focus-visible`, `.sr-only`, y `prefers-reduced-motion`.
>
> **Entrega 7B — HUD dinámico: toasts y temporizadores (cerrada):**
> - Contenedor de toasts `#toast-container` y función `showToast()` en `notifications.js`.
> - Toasts para eventos mundiales, eventos de zona, eventos programados, plazos de misiones y reclutamiento de aliados.
> - Aviso de plazo cercano (`warnQuestDeadlines()`) cuando una misión vence en 1-2 días.
> - Panel de temporizadores `#hud-timers` en el sidebar con eventos pendientes y misiones con deadline, marcando urgentes (≤1 día).
>
> **Entrega 7C — Retratos de NPCs y avatar del jugador (cerrada):**
> - Nuevo `src/ui/avatarRenderer.js`: genera avatares SVG sin imágenes externas.
>   - Colores temáticos por clase para el jugador.
>   - Paleta determinista por nombre para NPCs.
>   - Soporta iniciales o icono emoji.
> - Avatar del jugador en el panel de stats (`#player-avatar-wrap`).
> - Retratos en lista de NPCs, panel de party y tarjetas de romance.
> - Estilos CSS para `.avatar-svg` y `.player-avatar`.
>
> **Entrega 7D — Transiciones temáticas y efectos ambientales (cerrada):**
> - Overlay `#environment-overlay` con clases para hora (`night`, `dawn`, `dusk`) y clima (`rain`, `snow`, `fog`).
> - `updateEnvironmentEffects()` sincroniza el overlay con `G.timeOfDay` y `G.weather`.
> - Overlay `#scene-transition-overlay` para fundidos a negro.
> - `playSceneTransition()` con punto medio configurable para ejecutar lógica en la oscuridad.
> - Integrado en `gameTravelTo()`: fundido a negro al cambiar de zona.
>
> **Entrega 7E — Diario visual y mapa interactivo mejorado (cerrada):**
> - Rediseño del diario:
>   - Filtros con clases `.journal-filter` y estado activo.
>   - Barra de estadísticas con conteo de entradas, momentos y consecuencias.
>   - Línea de tiempo visual con conectores entre entradas.
>   - Estilos diferenciados para entradas normales, momentos ancla y consecuencias.
> - Mapa mejorado:
>   - Tooltips nativos SVG (`<title>`) en cada nodo de zona con nombre, peligro, estado y eventos activos.
>
> **Entrega 7F — Modo cinematográfico y accesibilidad avanzada (cerrada):**
> - Modo cinematográfico (`#app.cinematic`):
>   - Oculta sidebar, controles de header, acciones rápidas y barra inferior móvil.
>   - Maximiza el área de historia.
>   - Botón flotante para salir y atajo de teclado `C`.
> - Mejoras de accesibilidad:
>   - `aria-label` en botones de guardado, volumen, pantalla completa, nuevo y modo cine.
>   - `aria-label` en el textarea de acción y botón de enviar.
>   - `aria-live="polite"` en `#story-content` para lectores de pantalla.
>   - Overlays abiertos reciben `role="dialog"`, `aria-modal="true"` y foco inicial.
>   - Restauración del foco al cerrar overlay.
>
> **Fase 7 completada.**

- Rediseño visual global coherente.
- Transiciones temáticas y efectos ambientales.
- Retratos de NPCs y avatar del jugador.
- HUD dinámico con eventos emergentes y temporizadores.
- Diario visual y mapa interactivo mejorado.
- Modo cinematográfico.
- Responsive y accesibilidad.

### Fase 8 — Rediseño de historias (2-3 semanas)

#### 8A — Plantilla y metodología (completada)

- Creada `src/data/storyTemplate.js` con:
  - `STORY_CYCLE_TEMPLATE`: contrato de ciclo narrativo (duración, pilares, mecánicas, actos, finales, facciones, hooks de `WorldMemory`).
  - `STORY_DURATIONS`: metadatos de duración objetivo (`short`, `medium`, `epic`).
  - `applyTemplateDefaults()`, `validateStoryCycle()`, `checkPillarViolations()`.
- Toda historia en `STORIES_DATA` recibe un objeto `cycle` base al cargar el módulo.
- Aventurero Desde Cero rediseñado como referencia completa:
  - 5 pilares inamovibles.
  - 4 mecánicas propias vinculadas a controladores existentes.
  - 4 actos con objetivo, zonas clave, NPCs, giros, hitos y misión principal.
  - 4 finales con etiquetas de `WorldMemory`.
- Añadido `tests/storyCycles.test.js` y script `npm run test:storyCycles`.

#### 8B — Aventurero Desde Cero (completada)

- Zonas de la historia alineadas con `worldMap.js` y ampliadas: Miredan, Gremio de Miredan, Tablón de Misiones, Bosque de Vaeldor, Colina de los Lobos, Cueva de los Orcos, Camino a Arethon, Ciudad/Mercado de Arethon, Gremio Central de Arethon, Coliseo, Barrio Noble, Catacumbas, Frontera Norte, Paso de Montaña, Ruinas Antiguas, El Muro y Tierras de los Monstruos.
- Creado `src/data/aventureroNpcs.js` con 10 NPCs clave (Lira, Cedric, Elara, Veyra, Lord Aldric, Seren, Kira, Guardián del Muro, Gorvan, Padre de Miredan).
- Creado `src/systems/guildRankSystem.js`: rangos F → SSS+, puntos de gremio, promoción automática y por examen/torneo, desbloqueos de zona y recompensas.
- Creado `src/systems/coliseumSystem.js`: generación de oponentes por rango, duelos, torneos de ascenso y récord de victorias/derrotas.
- Creado `src/data/aventureroEvents.js`: eventos de gremio (sabotaje del examen, desafío de Veyra, orden de retirada del Muro, oferta del Barrio Noble).
- Creado `src/controllers/aventureroController.js`: inicializa rango F, NPCs, flags de historia y primera misión principal al comenzar la historia.
- Añadidas misiones por rango en `src/data/quests.js` (F a S).
- Integración con `questController.js`: completar misiones otorga puntos de gremio en Aventurero.
- Añadido panel `#aventurero-panel` en `index.html` con función `updateAventureroUI()` en `app.js`.
- Añadido `tests/aventurero.test.js` (27 tests) y script `npm run test:aventurero`.

#### 8C — El Recipiente (completada)

- Añadida historia `recipiente` en `src/data/stories.js` con ciclo narrativo completo: 5 pilares, 4 mecánicas (`umbralCharge`, `memoryEcho`, `convergence`, `finalOracle`), 4 actos, 5 finales con etiquetas de `WorldMemory` y hooks de memoria mundial.
- Añadidas zonas rupturadas en `src/data/worldMap.js`: `eco_convergencia`, `umbral_forja`, `puerta_umbral`, `mas_alla` (además de `grieta_tiempo`).
- Creado `src/data/recipienteNpcs.js` con 9 NPCs clave (Eco del Superviviente, Mensajero de la Resistencia, Eco del Primero, La Escriba del Umbral, Sacerdote del Umbral, Herrero de Almas, Eco del Héroe Tirano, El Umbral Personificado, Eco del Tejedor).
- Creado `src/systems/recipienteChargeSystem.js`: cálculo de `umbralCharge` desde `WorldMemory`, umbrales de finales, decisiones de ecos/forja y resolución de finales globales.
- Creado `src/controllers/recipienteController.js`: inicializa estado, NPCs, zona inicial y sincroniza la carga al comenzar la historia.
- Añadidas facciones `resistencia_umbral`, `ley_heroe`, `supervivientes`, `umbral` e `invocados` en `src/data/factions.js`.
- Añadido estado `umbralCharge` y `recipienteFlags` en `src/state.js` y migración v7 en `src/systems/migrations.js`.
- Añadido panel `#recipiente-panel` en `index.html` con función `updateRecipienteUI()` en `src/app.js`.
- Añadido `tests/recipiente.test.js` (41 tests) y script `npm run test:recipiente`.
- Actualizado `LORE.md` con *La Grieta* y *La Reencarnación del Tejedor*, incluyendo la línea temporal y el punto de inflexión donde los invocados dejan de ser vistos como salvación.

#### 8D — ECO (completada)

- Añadido ciclo narrativo completo a `eco` en `src/data/stories.js`: 5 pilares, 4 mecánicas (`ecoAwakening`, `traumaResonance`, `interferenceSchedule`, `seventhChoice`), 4 actos, 5 finales y hooks de `WorldMemory`.
- Eliminado objeto `zones` embebido de `stories.js` (las zonas ya existen en `src/data/worldMap.js`).
- Creado `src/data/ecoNpcs.js` con 9 NPCs (Sacerdote Thalos, Archivista Miren, Mercader de Memorias y los seis Ecos).
- Creado `src/systems/ecoEchoSystem.js`: definición de los 6 Ecos, despertar, interferencia programada, prompts de interferencia y resolución de finales.
- Creado `src/controllers/ecoController.js`: inicializa la historia, inyecta NPCs, despierta a Kael, programa primera interferencia y asigna la misión `investigar_ecos`.
- Refactorizado `src/app.js` para usar `awakenEco()`, `scheduleEcoInterference()` y `buildInterferencePrompt()` desde `ecoEchoSystem`.
- Añadido `ecoFlags` en `src/state.js` y migración v7.
- Corregido texto del panel `#eco-panel` en `index.html`.
- Añadido `tests/eco.test.js` (39 tests) y script `npm run test:eco`.

#### 8E — Dios Roto (completada)

- Añadido ciclo narrativo completo a `dios_roto` en `src/data/stories.js`: 5 pilares, 4 mecánicas (`divineFragment`, `divinityStability`, `factionReactions`, `divineBurst`), 4 actos, 5 finales y hooks de `WorldMemory`.
- Eliminado objeto `zones` embebido de `stories.js` (las zonas ya existen en `src/data/worldMap.js`).
- Creado `src/data/diosRotoNpcs.js` con 8 NPCs (Hermana Cael, Inquisidor Veyne, Sacerdote Aldric, Archivista Thalos, Custodio de la Raíz, Eco de Sorvael, Eco del Dios Caído, Voz del Abismo).
- Creado `src/systems/divineFragmentSystem.js`: fragmentos divinos, estabilidad, explosiones, influencia de facciones y resolución de finales.
- Creado `src/controllers/diosRotoController.js`: inicializa la historia, inyecta NPCs, reinicia fragmentos/estabilidad y asigna la misión `investigar_dios`.
- Añadidas facciones `justicieros_dios`, `temerosos_dios` y `exterminadores_dios` en `src/data/factions.js`.
- Añadida misión `investigar_dios` en `src/data/quests.js`.
- Añadido `diosRotoFlags` en `src/state.js` y migración v7.
- Refactorizado `src/app.js` para usar `collectFragment()` y `triggerDivineBurst()` desde `divineFragmentSystem`.
- Añadido `tests/diosRoto.test.js` (40 tests) y script `npm run test:diosRoto`.

#### 8F — Cicatriz (completada)

- Añadido ciclo narrativo completo a `cicatriz` en `src/data/stories.js`: 5 pilares, 4 mecánicas (`scarAccumulation`, `scarPower`, `scarReading`, `hunterThreat`), 4 actos, 5 finales y hooks de `WorldMemory`.
- Eliminado objeto `zones` embebido de `stories.js`; `startZone` actualizado a `aldea_velcarn` y keyZones a los ids de `src/data/worldMap.js`.
- Añadidas zonas faltantes en `src/data/worldMap.js`: `templo_lectores_velcarn`, `guarida_marcados_velcarn`, `archivo_muertes_velcarn`, `pico_resistencia_velcarn`, `fortaleza_coleccionista_velcarn`.
- Creado `src/data/cicatrizNpcs.js` con 7 NPCs (Anciano Lector, Primer Cazador, Comerciante de Marcas, Sacerdote Lector, Líder de la Guarida, Capitán de Cazadores, El Coleccionista).
- Creado `src/systems/scarSystem.js`: acumulación de cicatrices, poder, amenaza de cazadores, elección de facción y resolución de finales.
- Creado `src/controllers/cicatrizController.js`: inicializa la historia, inyecta NPCs, asigna la Primera Marca y la misión `investigar_cicatrices`.
- Añadida facción `marcados_velcarn` en `src/data/factions.js`.
- Añadida misión `investigar_cicatrices` en `src/data/quests.js`.
- Añadido `cicatrizFlags` en `src/state.js` y migración v7.
- Refactorizado `src/app.js` para usar `addScar()` y `getHunterThreatLevel()` desde `scarSystem`.
- Añadido `tests/cicatriz.test.js` (35 tests) y script `npm run test:cicatriz`.

#### 8G — La Maldición Heredada (completada)

- Añadida historia `maldicion` en `src/data/stories.js` con ciclo completo, 4 actos, 4 finales y zona inicial `palacio_aldenmoor`.
- Añadidas zonas de Aldenmoor (`palacio_aldenmoor`, `slums_aldenmoor`, `biblioteca_real`, `cripta_reyes`, `abismo_origen`, `raiz_maldicion`, etc.) en `src/data/worldMap.js`.
- Creado `src/data/maldicionNpcs.js` con NPCs clave: Rey Aldric, Sirviente Traicionado, Espíritu del Primer Rey, Voz del Abismo, etc.
- Creado `src/systems/curseSystem.js`: cuenta regresiva de 21 días, progreso de corrupción, alivios, confrontación al rey, sacrificios y resolución de finales.
- Creado `src/controllers/maldicionController.js`: inicializa la historia, inyecta NPCs, asigna la misión principal `romper_maldicion` y registra el inicio en `WorldMemory`.
- Añadida facción `aliados_sombra` en `src/data/factions.js`.
- Añadida misión `romper_maldicion` en `src/data/quests.js`.
- Añadidos `curseDaysLeft`, `curseProgress` y `maldicionFlags` en `src/state.js` y migración v7.
- Refactorizado `src/app.js` para usar `advanceCurse()`, `useRelief()` y `getCurseProgress()` desde `curseSystem`; integrado `initMaldicionStory()`.
- Corregida codificación del panel `#curse-panel` en `index.html`.
- Corregida codificación del panel `#divine-panel` en `index.html`.
- Añadido `tests/maldicion.test.js` (35 tests) y script `npm run test:maldicion`.

#### 8H-I — Rediseño por historias (pendiente)

- **8H**: Historias especiales/crossover (Aistair, Kisaki, Re:Zero, etc.).
- **8I**: Integración, balance y validación cruzada de zonas, facciones y memoria mundial.

### Fase 9 — Pulido (continuo)

- Mejorar prompts.
- Testear balance de combate, economía y progresión.
- Añadir contenido: más historias, enemigos, aliados, objetos.
- Optimizar prompts para reducir latencia.
- Refinar integración de todos los sistemas.

#### 9A — Balance y economía

- Creado `src/systems/balance.js` con curvas centralizadas:
  - `computeCombatRewards()`: XP y oro según HP del enemigo, HP del jugador, jefe y suerte.
  - `xpToNextLevel()`: curva de progresión por nivel.
  - `scaleRewardByLevel()` y `scaleReputationByTension()`: escalado de recompensas de misión.
- Refactorizado `src/combat/combat.js` para usar `computeCombatRewards()` en los tres caminos de victoria.
- Actualizado `src/controllers/economyController.js`: `scaleQuestRewards()` ahora aplica escala por nivel y tensión del arco narrativo.
- Añadido `tests/balance.test.js` (6 tests) y script `npm run test:balance`.

#### 9B — Contenido

- Añadidas tablas de botín para zonas de Aldenmoor (`palacio_aldenmoor`, `slums_aldenmoor`) y Velcarn (`aldea_velcarn`, `fortaleza_coleccionista_velcarn`) en `src/data/lootTables.js`.
- Añadidos drops para nuevos enemigos: `Cazador de Cicatrices` y `Sombra Maldita`.
- Añadidos nuevos materiales y equipos regionales (tela real, runa oscura, cicatriz viva, manto de cicatriz, sable de cazador, etc.).

#### 9C — Prompts

- Añadida sección "M. Tensión de supervivencia" en `src/controllers/narrativeController.js` con referencia a *Sword Art Online*: muerte con peso real, economía y equipo importantes, NPCs de una sola vida, pero sin muertes injustas por una sola tirada.

---

## 6. Deuda técnica atacada

- **Versionado coherente**: `package.json`, `tauri.conf.json`, `Cargo.toml` y `version.json` ahora indican `2.0.0`.
- **Esquema de guardado**: creado `src/systems/saveSchema.js` con validador formal de la estructura de `G`. Incluye tests en `tests/saveSchema.test.js`.
- **Sin `catch {}` silenciosos**: reemplazados los 5 `catch` vacíos de `src/systems/audio.js`, `src/combat/combat.js` y `src/app.js` por logs estructurados (`console.warn`/`console.error`).
- **Seguridad Tauri**: CSP y capabilities ya estaban configurados; se mantiene el alcance mínimo (`http://localhost:11434`, GitHub para actualizaciones).

## 7. Flujo de ejemplo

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

## 8. Principios de desarrollo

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

## 8. Preguntas pendientes

1. **¿Por cuál fase quieres empezar?**
   - A) Fase 1: Fundamentos + modularización.
   - B) Fase 2: Combate reinventado.
   - C) Fase 5: Inventario + Forja + Campamento + Mapa.
   - D) Fase 3: Narrativa interactiva + conversaciones.
   - E) Fase 6: Eventos de escala + Shared World State.
   - F) Fase 7: UI/UX rediseñada.
   - G) Nuevo: Mapa + Hogar + Economía + Modo libre detallado.

2. **¿Qué historias de Umbral deben tener instancias con mapa propio?**
   - Aistair (dungeon) ya está confirmado.
   - ¿Alguna otra?

3. **¿El chat libre en conversaciones estará siempre disponible o solo con aliados de alta lealtad?**

4. **¿Los temporizadores deben mostrarse en días exactos o con lenguaje narrativo?**

5. **¿Prefieres implementar features rápidas para probar o construir sistemas robustos desde el inicio?**

6. **¿Hay juegos de referencia específicos que quieras que use como norte para algún sistema?**

7. **¿El rediseño de UI debe hacerse al principio como base visual, o al final como capa de pulido?**

8. **¿Quieres que empiece a preparar la estructura del documento de lore separado, o espero tu versión de la Era de la Ruptura?**
