// ═══════════════════════════════════════════════════════════
// EVENTOS DE GREMIO — Aventurero Desde Cero
// ═══════════════════════════════════════════════════════════
//
// Eventos narrativos y mecánicos que el director puede generar
// según rango, ubicación y flags de la historia.
// ═══════════════════════════════════════════════════════════

import { G } from '../state.js';
import { changeReputation } from '../controllers/economyController.js';
import { recordWorldEvent } from '../controllers/worldMemoryController.js';
import { addAventureroGuildPoints } from '../controllers/aventureroController.js';

/**
 * Eventos disponibles. Cada uno tiene un `condition` que devuelve boolean.
 */
export const AVENTURERO_EVENTS = [
  {
    id: 'sabotaje_examen_c',
    title: 'Sabotaje en el examen de rango C',
    desc: 'Un noble corrompió tu evaluación para favorecer a un aventurero de linaje. Debes superar una prueba extra o demostrar el fraude.',
    condition: () => G.storyId === 'aventurero' && G.guildRank === 'C' && !G.aventureroFlags.examSabotageRevealed,
    weight: 1,
    effects: () => {
      G.aventureroFlags.examSabotageRevealed = true;
      changeReputation('corona_aldenmoor', -10);
      addAventureroGuildPoints(30, 'sabotaje_superado');
      recordWorldEvent({ type: 'story', tag: 'aventurero_sabotaje_c', title: 'Sabotaje expuesto', desc: 'Se descubrió que un noble saboteó el examen de rango C.', storyId: 'aventurero' });
      return { ok: true, text: 'El fraude quedó expuesto. Tu nombre crece dentro y fuera del Gremio.' };
    },
  },
  {
    id: 'rival_coliseo',
    title: 'Desafío de Veyra',
    desc: 'Veyra te reta a un duelo en el Coliseo. Si ganas, silencias a quienes dudan de tu linaje.',
    condition: () => G.storyId === 'aventurero' && ['C','B'].includes(G.guildRank) && G.currentZone === 'coliseo',
    weight: 1,
    effects: () => {
      changeReputation('gremio_aventureros', 8);
      addAventureroGuildPoints(40, 'rival_derrotado');
      return { ok: true, text: 'Veyra no sonríe cuando cae. El respeto cuesta más que el odio.' };
    },
  },
  {
    id: 'orden_retirada_muro',
    title: 'Orden de retirada del Muro',
    desc: 'El Gremio Central ordena retirarse del Muro para proteger el sello. Desobedecer es arriesgar tu rango; obedecer es abandonar la verdad.',
    condition: () => G.storyId === 'aventurero' && ['SS','SSS'].includes(G.guildRank) && ['muro_norte','tierras_monstruos'].includes(G.currentZone),
    weight: 1,
    effects: (choice = 'disobey') => {
      if (choice === 'obey') {
        changeReputation('gremio_aventureros', 10);
        changeReputation('corona_aldenmoor', 5);
        return { ok: true, text: 'Obedeces. El sello sigue intacto, pero la pregunta del Muro sigue sin respuesta.' };
      }
      changeReputation('gremio_aventureros', -15);
      changeReputation('corona_aldenmoor', -10);
      addAventureroGuildPoints(60, 'desobediencia_muro');
      recordWorldEvent({ type: 'story', tag: 'aventurero_desobedece_muro', title: 'Desobediencia en el Muro', desc: `${G.playerName} desobedeció la orden de retirada del Muro.`, storyId: 'aventurero' });
      return { ok: true, text: 'Cruzas la línea. El Gremio no lo olvidará, pero tú tampoco olvidarás lo que ves.' };
    },
  },
  {
    id: 'oferta_noble_sello',
    title: 'Oferta del Barrio Noble',
    desc: 'Un noble te ofrece patrocinio a cambio de que ignores el deterioro del sello del Muro.',
    condition: () => G.storyId === 'aventurero' && ['A','S'].includes(G.guildRank) && G.currentZone === 'barrio_noble',
    weight: 1,
    effects: (choice = 'refuse') => {
      if (choice === 'accept') {
        changeReputation('corona_aldenmoor', 15);
        changeReputation('gremio_aventureros', -10);
        G.gold += 500;
        return { ok: true, text: 'Aceptas el oro. El sello puede esperar; tu deuda también.' };
      }
      changeReputation('corona_aldenmoor', -10);
      addAventureroGuildPoints(30, 'noble_rechazado');
      return { ok: true, text: 'Rechazas la oferta. El noble sonríe, pero sus ojos no.' };
    },
  },
];

/**
 * Devuelve los eventos activos según condiciones actuales.
 */
export function getActiveAventureroEvents() {
  if (G.storyId !== 'aventurero') return [];
  return AVENTURERO_EVENTS.filter(e => e.condition());
}

/**
 * Lanza un evento por id. Opcionalmente pasa una elección.
 */
export function triggerAventureroEvent(eventId, choice) {
  const event = AVENTURERO_EVENTS.find(e => e.id === eventId);
  if (!event) return { ok: false, reason: 'Evento no encontrado.' };
  if (!event.condition()) return { ok: false, reason: 'Este evento no está activo ahora.' };
  return event.effects(choice);
}
