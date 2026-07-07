# Auditoría Técnica de UMBRAL 2.0

> Fecha: 2026-07-05  
> Alcance: código fuente en `src/`, app Tauri en `src-tauri/`, scripts de build/release, y comparación con `DESIGN.md`.

---

## 1. Resumen ejecutivo

UMBRAL tiene un **prototipo jugable y funcional** con una gran cantidad de contenido narrativo, mecánicas de combate básicas, integración con IA local (Ollama) y distribución como app de escritorio mediante Tauri. Sin embargo, la arquitectura actual no soporta la visión de UMBRAL 2.0 tal como está definida en `DESIGN.md`.

El problema principal es la **concentración de responsabilidades en `src/app.js` (5.483 líneas)**, que actúa como monolito central, combinando UI, narrativa, combate, progresión, prompts de IA, guardado y lógica específica de cada historia. Esto genera acoplamiento circular, mutación incontrolada del estado global, manejo de errores débil y una superficie de regresiones muy alta.

**Conclusión:** antes de implementar cualquiera de las 9 fases de `DESIGN.md`, es necesario una **refactorización arquitectónica profunda** pero incremental, manteniendo el juego jugable en cada paso.

---

## 2. Hallazgos críticos

### 2.1 `app.js` es un monolito de 5.483 líneas

- Contiene **~130 funciones** mezclando responsabilidades de al menos 12 áreas distintas.
- Funciones excesivamente largas:
  - `_doActivityCore`: ~451 líneas (modo libre + UI + efectos + audio).
  - `processResponse`: ~412 líneas (parseo de JSON de IA + aplicación de estado + UI + combate + muerte).
  - `buildSystemPrompt`: ~735 líneas (prompt gigante hardcodeado con lore de todas las historias).
- Exposición masiva de funciones a `window` (líneas 5441-5483) para soportar `onclick` inline.

**Impacto:** cualquier cambio en narrativa, combate o UI puede romper otras áreas. No cumple la Fase 1 de `DESIGN.md` (controladores especializados).

### 2.2 Dependencia circular `app.js` ↔ `combat.js`

- `app.js` importa funciones de `combat.js`.
- `combat.js` importa funciones de `app.js` (`streamCombatTransition`, `gainXP`, `updateUI`, etc.).

**Impacto:** imposible testear `combat.js` de forma aislada, difícil dividir en módulos, riesgo de carga indeterminista.

### 2.3 Mutación global incontrolada de `G`

- `G` se muta directamente desde `app.js`, `combat.js`, `equipment.js`, `party.js`, `world.js`, etc.
- No existe una capa de acciones, reducers o mutadores centralizados.
- Campos de combate como `buffStrTurns`, `buffDragon`, `barrierActive` no están declarados en `state.js`.

**Impacto:** difícil razonar sobre el estado, depurar invariantes o implementar guardado consistente.

### 2.4 Sin validación de esquema JSON para respuestas de IA

- `src/systems/narrative.js` tiene `repairJSON` (reparación heurística) y `extractNarrationFallback`, pero **no hay validación de esquema**.
- `llmAdapter.js` devuelve texto crudo; el parseo se hace en `app.js`.
- La confiabilidad del juego depende de que la IA respete un contrato verbal.

**Impacto:** incumple directamente la Fase 1 de `DESIGN.md`. Respuestas malformadas pueden corromper el estado o mostrar fallos al jugador.

### 2.5 Manejo de errores débil

- Varios `catch(e) {}` vacíos en `combat.js` y `app.js` (violación de `AGENTS.md`).
- Sin reintentos estructurados, timeouts ni circuit breakers en llamadas a IA.
- Errores de parseo de JSON de la IA a menudo se degradan silenciosamente.

**Impacto:** fallos de red, errores de la IA o estados inconsistentes no se recuperan adecuadamente.

### 2.6 Guardado acoplado a representación HTML

- `saveLoad.js` guarda `document.getElementById('story-content').innerHTML`.
- No hay versionado del esquema de guardado (`SAVE_KEY = 'umbral_save_v1'` es una constante sin campo `version` interno).
- Retrocompatibilidad manejada con parches ad-hoc en `continueGame`.

**Impacto:** cambiar la UI puede romper partidas guardadas. Migraciones futuras serán difíciles.

### 2.7 Estado global desalineado con `DESIGN.md`

| Sistema | Estado actual | Objetivo `DESIGN.md` |
|---|---|---|
| Inventario | `inventory: []` plano | Categorizado (`weapons`, `armors`, `materials`, etc.) |
| Party | Solo `npcs: []` | `party: { active, reserve, compatibility }` |
| Campamento | No existe | `camp: { level, unlocked, upgrades }` |
| Tiempo | `timeOfDay`, `weather` cadenas | `time: { day, hour, totalHours }` |
| Misiones | No existe | `quests: { main, secondary, completed, failed }` |
| WorldMemory | No existe | Persistencia entre partidas |
| Equipamiento | `equipment: { weapon, armor, accessory }` | Con sets guardables y rareza |

**Impacto:** las nuevas estructuras de `DESIGN.md` no existen. Migrar el estado será trabajo significativo.

### 2.8 Inconsistencias en datos

- `state.js` tiene `currentZone: 'altar_invocacion'`, pero `STORIES_DATA['eco'].startZone` es `'altar_septimo'`.
- `resetGameState()` en `state.js` es incorrecto: `G = { ...G }` no reinicia nada.
- `npcs`, `romance` y `family` representan la misma entidad en estructuras separadas.
- Consumibles duplicados conceptualmente: `inventory` plano + `consumables` separado.
- Muchas historias en `stories.js` no tienen zonas propias y caen en `FALLBACK_ZONES` genérico.

### 2.9 Seguridad en Tauri

- **`"csp": null`** en `tauri.conf.json`: desactiva la Content Security Policy.
- **Capabilities `default`** sin scopes restringidos.
- Ejecución de `ollama.exe` sin validar firma/hash.
- Actualizaciones descargan `.msi` desde GitHub sin verificación de firma ni hash.
- API key de Anthropic puede quedar en el bundle frontend.

**Impacto:** riesgos de seguridad reales antes de distribuir ampliamente.

### 2.10 Sistema de combate lejos de la Fase 2

| Feature Fase 2 | Estado |
|---|---|
| Posturas (Férrea, Veloz, Letal, Arcana, Sombría) | No existe |
| Combos y reacciones | No existe |
| Jefes por fases | Solo "enrage" aleatorio a 30% HP |
| Aliados tácticos con órdenes | Aliados automáticos sin HP propio |
| Entorno interactivo | No existe |
| Barra de Drama / Momentos Heroicos | No existe |
| Ranking S/A/B/C | No existe |
| Ventanas de Enfoque | No existe |

El combate es funcional pero requiere refactorización profunda antes de añadir estas mecánicas.

---

## 3. Análisis por fases de `DESIGN.md`

| Fase | Estado | Observación |
|---|---|---|
| **Fase 1 — Fundamentos** | ✅ Cerrada | Estado global v7, migraciones, controladores especializados (`NarrativeController`, `CombatController`, `PartyController`, `World*`), validación de esquemas JSON para IA, skill checks. |
| **Fase 2 — Combate reinventado** | ✅ Cerrada | Posturas, Ventana de Enfoque, combos, drama, Momento Heroico, fases de jefe, partes destructibles, entorno interactivo, aliados tácticos, preparación pre-combate y ranking S/A/B/C. |
| **Fase 3 — Narrativa interactiva** | ✅ Cerrada | Momentos de Tensión, memoria por capas, chain-of-thought (`reasoning`), predicción (`/prediccion`), motor de consecuencias, misiones de IA directora, romance estructurado y diálogo íntimo. |
| **Fase 4 — Mundo vivo** | ✅ Cerrada | Facciones con reputación y poder territorial, estados de zona con efectos mecánicos, eventos de zona con resolución, encuentros emergentes, calendario con estaciones, deadlines y eventos programados. |
 | **Fase 5 — Inventario, forja, campamento, party** | ✅ Cerrada | Inventario categorizado (`inventoryManager.js`), tablas de botín/cofres (`lootTables.js`, `lootEngine.js`), sets de equipo (`equipmentSetManager.js`), reclutamiento por etapas (`partyController.js`), sinergia de party (`partySynergy.js`) y descanso en campamento completados. |
| **Fase 6 — Eventos de escala y Shared World State** | ✅ Cerrada y robustecida | `WorldMemory` persistente por historia (no compartido entre historias salvo eventos marcados `global`). Validación de esquema simple sin dependencias externas en `WorldMemoryController` y `WorldEventsController`. Registro `GLOBAL_WORLD_EVENTS` con eventos cross-historia (`eco_awakened`, `god_redeemed`, `curse_sealed`, `scar_war`, `tyrant_rejected`, `umbral_broken`), condiciones de activación y efectos mecánicos. `triggerGlobalEvent()` previene duplicados y aplica efectos sobre facciones/zonas. Helpers `getGlobalMemory()`, `summarizeGlobalMemory()` y `getCrossStoryImpact()` listos para prompts. Tests extendidos en `tests/worldMemory.test.js`.
| **Fase 7 — UI/UX rediseñada** | ✅ Cerrada | Design tokens, utilidades, HUD dinámico con toasts/timers, avatares SVG, efectos ambientales, transiciones de escena, diario visual con timeline, mapa con tooltips y modo cinematográfico con mejoras de accesibilidad implementados. |
| **Fase 8 — Rediseño de historias** | 🔄 En progreso | **8A, 8B, 8C, 8D-ECO, 8E-Dios Roto, 8F-Cicatriz y 8G-La Maldición Heredada completadas:** plantilla de ciclo narrativo (`storyTemplate.js`), Aventurero Desde Cero, El Recipiente, ECO, Dios Roto, Cicatriz y La Maldición Heredada con sistemas propios. Quedan 18 historias por rediseñar (especiales/crossovers). |
| **Fase 9 — Pulido** | 🔄 En progreso | Balance centralizado (`balance.js`), tablas de botín ampliadas, prompts refinados con referencia a SAO. |
| **Deuda técnica** | 🔄 En progreso | Versionado alineado a 2.0.0, esquema de guardado validado (`saveSchema.js`), `catch {}` vacíos eliminados. |

---

## 4. Riesgos principales

1. **Regresiones impredecibles** por el monolito `app.js`.
2. **Imposibilidad de testing unitario** por acoplamiento DOM + estado global + IA.
3. **Estado inconsistente** por mutaciones dispersas y sin esquema.
4. **Dependencia circular** que bloquea la modularización.
5. **Guardados frágiles** por acoplamiento a HTML y falta de versionado.
6. **Riesgos de seguridad** en Tauri antes de distribuir.
7. **IA no controlada** por falta de validación de esquema.

---

## 5. Recomendaciones de refactorización

### 5.1 Prioridad inmediata (antes de nuevas features)

1. **Establecer versionado coherente**: `package.json`, `tauri.conf.json`, `Cargo.toml` y `version.json` deben alinearse.
2. **Inicializar git profesionalmente**: primer commit, `.gitignore` adecuado, remoto para código fuente separado de `umbral-releases`.
3. **Corregir seguridad básica de Tauri**: CSP restrictivo, capabilities propias, validación de `ollama.exe`.
4. **Documentar el esquema de `G`** y unificar la fuente de verdad del estado inicial.
5. **Eliminar `catch(e) {}` vacíos** y añadir logging estructurado.

### 5.2 Fase 1 de refactorización: arquitectura base

Extraer controladores especializados de `app.js`:

| Controlador | Responsabilidad |
|---|---|
| `NarrativeController` | Prompts, parseo, streaming, system prompts por historia. |
| `CombatController` | Orquestación de combate (romper ciclo con `combat.js`). |
| `WorldController` | Zonas, tiempo, clima, facciones, eventos. |
| `UIController` | Renderizado de barras, paneles, modales. |
| `InventoryController` | Objetos, consumibles, equipo, forja. |
| `PartyController` | Aliados, lealtad, conversaciones, romance. |
| `ProgressionController` | XP, nivel, habilidades, especializaciones, transformaciones. |
| `SaveController` | Guardado/carga, migraciones versionadas. |
| `GameDirector` | Orquestador central que coordina controladores sin acoplamiento circular. |

### 5.3 Modelo de estado objetivo

Migrar progresivamente `G` hacia la estructura de `DESIGN.md` sección 4:

```javascript
G = {
  meta: { version: 2, createdAt, updatedAt },
  player: { name, class, level, stats, skills, ... },
  combat: { enemy, buffs, parryWindow, skillCooldowns, ... },
  inventory: { weapons, armors, accessories, materials, consumables, questItems, misc },
  equipment: { weapon, armor, accessory, sets: [...] },
  party: { active: [...], reserve: [...], compatibility: {} },
  camp: { level, unlocked, upgrades, alliesPresent },
  time: { day, hour, totalHours },
  quests: { main, secondary, completed, failed },
  worldState: { factionPower, zoneStatus, pendingEvents },
  narrative: { history, anchors, flags, journal, ... },
};
```

### 5.4 Validación de esquema JSON de la IA

- Definir el esquema de respuesta de la IA en `DESIGN.md`.
- Implementar validación con Zod o JSON Schema antes de aplicar cualquier campo.
- Flujo: recibir → reparar → validar → convertir a acciones de estado → aplicar.

### 5.5 Guardado versionado

- Añadir `version` al JSON de guardado.
- Crear `migrations.js` con funciones `migrateV1ToV2`, etc.
- Dejar de guardar HTML; reconstruir narrativa desde `G.history` o log estructurado.

---

## 6. Plan incremental sugerido

| Etapa | Duración estimada | Entregable |
|---|---|---|
| **0. Fundación del repo** | 1-2 días | Git limpio, versionado coherente, seguridad Tauri básica, .gitignore. |
| **1. Estado y guardado** | 1-2 semanas | Nuevo esquema de `G`, migraciones versionadas, guardado robusto. |
| **2. Controladores base** | 2-3 semanas | Extraer `NarrativeController`, `UIController`, `CombatController`, romper ciclos. |
| **3. Validación de IA** | 1 semana | Esquema JSON, validación, manejo de errores robusto. |
| **4. Sistemas nuevos** | Progresivo | Inventario categorizado, party, campamento, tiempo, misiones. |
| **5. Combate reinventado** | 2-3 semanas | Posturas, combos, jefes por fases, aliados tácticos, Drama, ranking. |
| **6. Narrativa interactiva** | 2-3 semanas | Momentos de tensión, memoria por capas, chain-of-thought, diálogos íntimos. |
| **7. Mundo vivo + WorldMemory** | 2-3 semanas | Facciones, eventos, consecuencias persistentes. |
| **8. UI/UX e historias** | Progresivo | Rediseño visual, mecánicas propias por historia. |

> Nota: las duraciones son estimaciones orientativas para trabajo profesional sin apresurarse. La prioridad real dependerá de las decisiones del usuario.

---

## 7. Conclusión

UMBRAL 2.0 es un proyecto ambicioso con una base jugable y mucho contenido narrativo ya creado. El desafío principal no es añadir más contenido, sino **reorganizar la arquitectura existente** para que soporte la visión del rediseño sin romper lo que ya funciona.

La auditoría recomienda comenzar por:

1. **Preparar el repositorio y la seguridad básica.**
2. **Redefinir el estado global `G` con migraciones versionadas.**
3. **Extraer controladores especializados de `app.js`.**
4. **Implementar validación de esquema JSON para la IA.**

Solo sobre esa base será viable construir profesionalmente las 9 fases de UMBRAL 2.0.

---

*Documento generado durante la auditoría técnica inicial de UMBRAL 2.0.*
