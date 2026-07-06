// ═════════════════────────────────────────────────────────══
// ADAPTADOR UNIFICADO DE LLM
// Soporta: Ollama (local) y Anthropic Claude (API).
// Incluye modo completo y modo streaming con callback.
// ═══════════════════════════════════════════════════════════

import { LLM_CONFIG } from '../config/llm.js';

// ═══════════════════════════════════════════════════════════
// MODO COMPLETO (sin streaming)
// ═══════════════════════════════════════════════════════════

/**
 * Envía un chat al proveedor configurado y devuelve el texto de la respuesta.
 *
 * @param {Object} params
 * @param {string} params.systemPrompt   Prompt de sistema completo.
 * @param {Array<{role:string, content:string}>} params.messages Historial de mensajes.
 * @param {number} [params.maxTokens]    Máximo de tokens (opcional).
 * @returns {Promise<string>}            Texto devuelto por el modelo.
 */
export async function sendChat({ systemPrompt, messages, maxTokens }) {
  const provider = LLM_CONFIG.provider?.toLowerCase();

  if (provider === 'anthropic') {
    return sendAnthropic({ systemPrompt, messages, maxTokens });
  }

  if (provider === 'ollama') {
    return sendOllama({ systemPrompt, messages, maxTokens });
  }

  throw new Error(`Proveedor de LLM desconocido: "${LLM_CONFIG.provider}". Usa 'ollama' o 'anthropic'.`);
}

/**
 * Envía un prompt simple (sin historial) y devuelve el texto.
 * Útil para llamadas autónomas (Aldric, Ecos, etc.).
 *
 * @param {string} prompt
 * @param {number} [maxTokens]
 * @returns {Promise<string>}
 */
export async function sendPrompt(prompt, maxTokens) {
  return sendChat({
    systemPrompt: '',
    messages: [{ role: 'user', content: prompt }],
    maxTokens,
  });
}

// ═══════════════════════════════════════════════════════════
// MODO STREAMING
// ═══════════════════════════════════════════════════════════

/**
 * Envía un chat en modo streaming.
 *
 * @param {Object} params
 * @param {string} params.systemPrompt
 * @param {Array<{role:string, content:string}>} params.messages
 * @param {number} [params.maxTokens]
 * @param {(chunk:string, fullText:string) => void} params.onChunk  Llamado con cada fragmento.
 * @param {(fullText:string) => void} [params.onDone]               Llamado al finalizar.
 * @param {(err:Error) => void} [params.onError]                    Llamado si hay error.
 * @param {AbortSignal} [params.signal]                             Para cancelar la petición.
 * @returns {Promise<string>} Texto completo al finalizar.
 */
export async function sendChatStream({
  systemPrompt,
  messages,
  maxTokens,
  onChunk,
  onDone,
  onError,
  signal,
}) {
  const provider = LLM_CONFIG.provider?.toLowerCase();

  try {
    let fullText = '';

    if (provider === 'anthropic') {
      fullText = await streamAnthropic({ systemPrompt, messages, maxTokens, onChunk, signal });
    } else if (provider === 'ollama') {
      fullText = await streamOllama({ systemPrompt, messages, maxTokens, onChunk, signal });
    } else {
      throw new Error(`Proveedor de LLM desconocido: "${LLM_CONFIG.provider}". Usa 'ollama' o 'anthropic'.`);
    }

    onDone?.(fullText);
    return fullText;
  } catch (err) {
    onError?.(err);
    throw err;
  }
}

/**
 * Envía un prompt simple en modo streaming.
 */
export async function sendPromptStream(prompt, maxTokens, callbacks) {
  return sendChatStream({
    systemPrompt: '',
    messages: [{ role: 'user', content: prompt }],
    maxTokens,
    ...callbacks,
  });
}

// ═══════════════════════════════════════════════════════════
// ANTHROPIC / CLAUDE (modo completo)
// ═══════════════════════════════════════════════════════════
async function sendAnthropic({ systemPrompt, messages, maxTokens }) {
  const cfg = LLM_CONFIG.anthropic;
  const url = `${cfg.baseUrl.replace(/\/$/, '')}/v1/messages`;

  const headers = {
    'Content-Type': 'application/json',
  };
  if (cfg.apiKey) {
    headers['x-api-key'] = cfg.apiKey;
    headers['anthropic-version'] = '2023-06-01';
  }

  const body = {
    model: cfg.model,
    max_tokens: maxTokens || cfg.maxTokens || 3500,
    messages,
  };
  if (systemPrompt) {
    body.system = systemPrompt;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    const errMsg = data.error?.message || JSON.stringify(data).slice(0, 300);
    const enhanced = new Error(`Anthropic error ${response.status}: ${errMsg}`);
    enhanced.status = response.status;
    enhanced.resetsAt = data.resetsAt || data.error?.resetsAt;
    throw enhanced;
  }

  return data.content?.map((b) => b.text || '').join('') || '';
}

// ═════════════════─────────────────────────────────────────
// ANTHROPIC / CLAUDE (streaming SSE)
// ═════════════════─────────────────────────────────────────
async function streamAnthropic({ systemPrompt, messages, maxTokens, onChunk, signal }) {
  const cfg = LLM_CONFIG.anthropic;
  const url = `${cfg.baseUrl.replace(/\/$/, '')}/v1/messages`;

  const headers = {
    'Content-Type': 'application/json',
  };
  if (cfg.apiKey) {
    headers['x-api-key'] = cfg.apiKey;
    headers['anthropic-version'] = '2023-06-01';
  }

  const body = {
    model: cfg.model,
    max_tokens: maxTokens || cfg.maxTokens || 3500,
    messages,
    stream: true,
  };
  if (systemPrompt) {
    body.system = systemPrompt;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const errMsg = data.error?.message || JSON.stringify(data).slice(0, 300);
    const enhanced = new Error(`Anthropic error ${response.status}: ${errMsg}`);
    enhanced.status = response.status;
    throw enhanced;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  while (true) {
    if (signal?.aborted) {
      reader.cancel();
      throw new Error('Streaming cancelado por el usuario.');
    }

    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // guardar fragmento incompleto

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data: ')) continue;
      const dataStr = trimmed.slice(6);
      if (dataStr === '[DONE]') continue;

      try {
        const data = JSON.parse(dataStr);
        const delta = data.delta?.text || '';
        if (delta) {
          fullText += delta;
          onChunk?.(delta, fullText);
        }
      } catch (e) {
        // Ignorar líneas malformadas en el stream
      }
    }
  }

  return fullText;
}

// ═══════════════════════════════════════════════════════════
// OLLAMA (local) - modo completo
// ═══════════════════════════════════════════════════════════
async function sendOllama({ systemPrompt, messages, maxTokens }) {
  const cfg = LLM_CONFIG.ollama;
  const url = `${cfg.baseUrl.replace(/\/$/, '')}/api/chat`;

  const ollamaMessages = [];
  if (systemPrompt) {
    ollamaMessages.push({ role: 'system', content: systemPrompt });
  }
  for (const m of messages) {
    ollamaMessages.push({ role: m.role, content: m.content });
  }

  const options = { ...(cfg.options || {}) };
  if (maxTokens) {
    options.num_predict = maxTokens;
  }

  const body = {
    model: cfg.model,
    messages: ollamaMessages,
    stream: false,
    options,
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    const errMsg = data.error || JSON.stringify(data).slice(0, 300);
    const enhanced = new Error(`Ollama error ${response.status}: ${errMsg}`);
    enhanced.status = response.status;
    throw enhanced;
  }

  return data.message?.content || '';
}

// ═══════════════════════════════════════════════════════════
// OLLAMA (local) - streaming NDJSON
// ═══════════════════════════════════════════════════════════
async function streamOllama({ systemPrompt, messages, maxTokens, onChunk, signal }) {
  const cfg = LLM_CONFIG.ollama;
  const url = `${cfg.baseUrl.replace(/\/$/, '')}/api/chat`;

  const ollamaMessages = [];
  if (systemPrompt) {
    ollamaMessages.push({ role: 'system', content: systemPrompt });
  }
  for (const m of messages) {
    ollamaMessages.push({ role: m.role, content: m.content });
  }

  const options = { ...(cfg.options || {}) };
  if (maxTokens) {
    options.num_predict = maxTokens;
  }

  const body = {
    model: cfg.model,
    messages: ollamaMessages,
    stream: true,
    options,
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const errMsg = data.error || JSON.stringify(data).slice(0, 300);
    const enhanced = new Error(`Ollama error ${response.status}: ${errMsg}`);
    enhanced.status = response.status;
    throw enhanced;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullText = '';
  let buffer = '';

  while (true) {
    if (signal?.aborted) {
      reader.cancel();
      throw new Error('Streaming cancelado por el usuario.');
    }

    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      try {
        const data = JSON.parse(trimmed);
        if (data.done) continue;
        const delta = data.message?.content || '';
        if (delta) {
          fullText += delta;
          onChunk?.(delta, fullText);
        }
      } catch (e) {
        // Ignorar líneas malformadas en el stream
      }
    }
  }

  return fullText;
}

/**
 * Verifica si Ollama está disponible y el modelo configurado está descargado.
 * Devuelve { ok, available, modelExists, message }.
 */
export async function checkOllamaStatus() {
  const cfg = LLM_CONFIG.ollama;
  try {
    const res = await fetch(`${cfg.baseUrl.replace(/\/$/, '')}/api/tags`, { method: 'GET' });
    if (!res.ok) return { ok: false, available: false, modelExists: false, message: 'Ollama no responde.' };
    const data = await res.json();
    const models = (data.models || []).map((m) => m.name || m.model || '');
    const exists = models.some((name) => name === cfg.model || name.startsWith(cfg.model + ':'));
    return {
      ok: exists,
      available: true,
      modelExists: exists,
      message: exists
        ? `Ollama OK — modelo "${cfg.model}" disponible.`
        : `Ollama OK, pero el modelo "${cfg.model}" no está descargado. Ejecuta: ollama pull ${cfg.model}`,
    };
  } catch (e) {
    return {
      ok: false,
      available: false,
      modelExists: false,
      message: `No se pudo conectar con Ollama en ${cfg.baseUrl}. ¿Está corriendo?`,
    };
  }
}
