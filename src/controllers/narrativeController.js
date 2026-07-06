// ═══════════════════════════════════════════════════════════
// NARRATIVE CONTROLLER — UMBRAL 2.0
// ═══════════════════════════════════════════════════════════
//
// Responsabilidad: orquestar la comunicación con el modelo de lenguaje
// para la narrativa, incluyendo llamadas en modo completo y streaming,
// reparación de JSON y extracción de fallback.
//
// Este controlador NO muta el estado global G directamente. Recibe
// mensajes y devuelve resultados; el llamador (app.js o un futuro
// GameDirector) decide cómo aplicarlos.
// ═══════════════════════════════════════════════════════════

import { sendChat, sendChatStream } from '../ai/llmAdapter.js';
import { repairJSON, extractNarrationFallback, extractPartialResponse } from '../systems/narrative.js';

const DEFAULT_MAX_TOKENS = 3500;

/**
 * Envía un mensaje al LLM y devuelve la respuesta completa.
 *
 * @param {Object} params
 * @param {string} params.userMsg — mensaje del jugador
 * @param {string} params.systemPrompt — prompt de sistema
 * @param {Array<{role:string, content:string}>} params.history — historial previo
 * @param {number} [params.maxTokens]
 * @param {(fullText:string) => void} [params.onStream] — callback de streaming
 * @returns {Promise<{ok:boolean, text?:string, userMessage?:object, assistantMessage?:object, error?:Error}>}
 */
export async function callNarrative({ userMsg, systemPrompt, history, maxTokens = DEFAULT_MAX_TOKENS, onStream }) {
  const messages = [...(history || []), { role: 'user', content: userMsg }];

  try {
    let text = '';

    if (typeof onStream === 'function') {
      text = await sendChatStream({
        systemPrompt,
        messages,
        maxTokens,
        onChunk: (delta, full) => onStream(full),
      });
    } else {
      text = await sendChat({ systemPrompt, messages, maxTokens });
    }

    return {
      ok: true,
      text,
      userMessage: { role: 'user', content: userMsg },
      assistantMessage: { role: 'assistant', content: text },
    };
  } catch (err) {
    console.error('[NarrativeController] LLM error:', err.status, err.message);
    return { ok: false, error: err };
  }
}

/**
 * Extrae un objeto JSON estructurado de la respuesta cruda de la IA.
 * Si el JSON está roto, intenta repararlo. Si no se puede reparar,
 * extrae al menos el campo "narration" como fallback.
 *
 * @param {string} raw — texto crudo devuelto por el LLM
 * @returns {{ok:boolean, data?:object, fallbackNarration?:string, error?:string}}
 */
export function parseNarrativeResponse(raw) {
  if (!raw || typeof raw !== 'string') {
    return { ok: false, error: 'Respuesta vacía o no es texto' };
  }

  const trimmed = raw.trim();

  // 1. Intentar parseo directo
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === 'object') {
      return { ok: true, data: parsed };
    }
  } catch (e) {
    // continuar con reparación
  }

  // 2. Reparación heurística
  const repaired = repairJSON(trimmed);
  if (repaired && typeof repaired === 'object') {
    return { ok: true, data: repaired };
  }

  // 3. Fallback: extraer narración aunque el JSON esté roto
  const fallbackNarration = extractNarrationFallback(trimmed);
  if (fallbackNarration) {
    return {
      ok: false,
      fallbackNarration,
      error: 'JSON irreparable; se recuperó solo la narración',
    };
  }

  return { ok: false, error: 'No se pudo parsear ni reparar la respuesta de la IA' };
}

/**
 * Versión de parseo para streaming: extrae campos conocidos de un
 * texto parcialmente generado. Útil para previsualizar opciones o
 * estado mientras el modelo escribe.
 *
 * @param {string} partialText
 * @returns {object}
 */
export function parsePartialNarrativeResponse(partialText) {
  return extractPartialResponse(partialText);
}

/**
 * Genera un mensaje de error amigable para mostrar al jugador según
 * el error devuelto por callNarrative.
 *
 * @param {Error} err
 * @returns {string}
 */
export function getNarrativeErrorMessage(err) {
  if (err?.status === 429) {
    const resetAt = err.resetsAt;
    let resetMsg = '';
    if (resetAt) {
      const resetDate = new Date(resetAt * 1000);
      const now = new Date();
      const diffMin = Math.ceil((resetDate - now) / 60000);
      resetMsg = diffMin > 0
        ? ` El límite se reinicia en ~${diffMin} minuto${diffMin !== 1 ? 's' : ''}.`
        : ` El límite se reinicia pronto.`;
    }
    return `⏳ Límite de uso alcanzado.\n\nHas enviado demasiadas solicitudes en las últimas horas.${resetMsg}\n\nEspera unos minutos antes de continuar. Tu progreso está guardado — puedes cargar tu partida cuando el límite se reinicie.`;
  }

  return `⚠ Error de IA: ${err?.message || 'desconocido'}`;
}
