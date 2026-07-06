# AGENTS.md — Directrices de desarrollo para UMBRAL

> Este archivo contiene las reglas de calidad y metodología acordadas para el desarrollo de UMBRAL 2.0. Todo agente o colaborador que trabaje en este proyecto debe leerlo antes de modificar código.

---

## 1. La visión primero, el código después

UMBRAL no es un chatbot con botones. Es un **RPG narrativo donde la IA es directora**, no solo escritora.

Cada sistema debe sentirse como parte de un mismo tejido:

```
cazar → materiales → forja → equipo → zonas → aliados → tácticas → narrativa
```

Si un nuevo sistema no conecta con el resto, no se construye hasta que esa conexión esté definida.

---

## 2. Arquitectura antes de features

No se amontona lógica en `app.js` ni en ningún archivo monolítico. Antes de implementar una feature se define:

- Qué entradas recibe el sistema.
- Qué salidas produce.
- Qué partes del estado muta.
- Cómo se valida su comportamiento.

Solo después se escribe la implementación.

---

## 3. Calidad sobre velocidad

No importa si una fase lleva más tiempo. Se prefiere entregar menos funcionalidades bien hechas que muchas a medias.

### Mínimos de calidad obligatorios

- Código modular con responsabilidad única.
- Manejo de errores real; prohibidos los `catch(() => {})` silenciosos que ocultan fallos.
- Validación estricta de JSON generado por la IA mediante esquemas.
- Estados inmutables donde sea posible.
- Sin parches temporales que luego se olvidan. Si algo es provisional, se marca con `TODO(PROVISIONAL)` y se explica por qué.

---

## 4. El juego actual debe seguir funcionando

Cualquier refactorización debe mantener el juego jugable. Si una historia, un combate o un sistema de guardado funciona hoy, debe seguir funcionando mañana.

Los cambios son incrementales y reversibles. No se reescribe todo de golpe.

---

## 5. Documentar lo que se construye

Si se modifica o crea un sistema, se actualiza la documentación correspondiente:

- `DESIGN.md` para mecánicas, sistemas y estructura.
- `LORE.md` para lore, mitología y narrativa.
- `AGENTS.md` para convenciones de desarrollo.

El código debe explicarse solo, pero los **porqués** deben quedar escritos.

---

## 6. Decisiones importantes, siempre con el usuario

No se decide solo sobre cuestiones que afecten la visión del juego:

- Lore, mitología, nombres y finales.
- Orden de historias y estructura de ciclos.
- Mecánicas centrales y tono narrativo.
- Cambios en la arquitectura global.

Se presentan opciones con argumentos y se espera una decisión antes de avanzar.

---

## 7. Profesionalismo en el repositorio

- Commits claros, atómicos y con mensajes descriptivos.
- Versionado semántico coherente.
- Builds verificables antes de considerar una tarea terminada.
- Releases bien empaquetadas con notas de cambio.
- Git como herramienta de calidad, no solo de copia de seguridad.

---

## 8. Enfoque a largo plazo

Las 9 fases del rediseño no se completan de un día para otro. Cada fase se entrega, se prueba y se ajusta.

El objetivo no es "terminar rápido", sino **construir una base sólida** sobre la que UMBRAL pueda crecer durante años.

---

## 9. Orden de trabajo priorizado

Antes de tocar código se siguen estos pasos:

1. **Auditoría técnica profunda** — identificar deuda técnica, acoplamiento y riesgos.
2. **Diseño de arquitectura objetivo** — controladores, flujos de datos, estado y comunicación entre sistemas.
3. **Plan de refactorización incremental** — migrar sistema por sistema manteniendo el juego jugable.
4. **Implementación con verificación** — código + validación + pruebas manuales.
5. **Documentación y commit** — actualizar archivos correspondientes y dejar el repo limpio.

---

## Referencias

- Visión y mecánicas: `DESIGN.md`
- Lore del mundo: `LORE.md`
