// ═══════════════════════════════════════════════════════════
// PUNTO DE ENTRADA DE UMBRAL
// ═══════════════════════════════════════════════════════════
//
// app.js contiene el motor completo del juego. Al importarlo como
// módulo ES6 se ejecuta, registra los listeners del DOM y expone en
// window las funciones que el HTML llama vía onclick/onkeydown.
// ═══════════════════════════════════════════════════════════

import './app.js';
import { initOllamaStatusUI } from './tauriBridge.js';
import { checkForUpdates } from './updateChecker.js';

// Inicializa el panel de control de Ollama si estamos dentro de Tauri.
initOllamaStatusUI().catch(() => {
  // Si falla (por ejemplo, en navegador normal), se oculta el panel.
});

// Verifica si hay una nueva versión disponible (solo dentro de la app Tauri).
checkForUpdates();

// Verificación opcional de Ollama en consola para facilitar debugging.
if (location.hostname === 'localhost' || location.protocol === 'file:') {
  import('./ai/llmAdapter.js')
    .then((m) => m.checkOllamaStatus?.())
    .then((status) => {
      if (status) {
        console.debug(`[UMBRAL LLM] ${status.message}`);
      }
    })
    .catch(() => {
      // Silencioso: el juego funciona igual y reportará errores al usar IA.
    });
}
