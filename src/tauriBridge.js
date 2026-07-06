// ═══════════════════════════════════════════════════════════
// PUENTE TAURI — control de Ollama desde la app
// ═══════════════════════════════════════════════════════════

function getTauriInvoke() {
  if (typeof window === 'undefined') return null;
  // Tauri inyecta __TAURI__ global en el WebView
  return window.__TAURI__?.core?.invoke || null;
}

export function isTauri() {
  return typeof window !== 'undefined' && !!window.__TAURI__;
}

export async function startOllamaFromApp() {
  const invoke = getTauriInvoke();
  if (!invoke) throw new Error('No se detectó el entorno de Tauri');
  return invoke('start_ollama');
}

export async function initOllamaStatusUI() {
  const panel = document.getElementById('ollama-status-panel');
  if (!panel) return;

  if (!isTauri()) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = 'flex';
  const statusText = document.getElementById('ollama-status-text');
  const startBtn = document.getElementById('ollama-start-btn');

  startBtn.addEventListener('click', async () => {
    statusText.textContent = 'Iniciando Ollama...';
    startBtn.disabled = true;
    try {
      const result = await startOllamaFromApp();
      statusText.textContent = result.message;
      statusText.style.color = result.model_available ? 'var(--heal)' : 'var(--gold)';
      if (result.model_available) {
        startBtn.textContent = 'IA activa';
      } else {
        startBtn.textContent = 'Modelo no disponible';
      }
    } catch (err) {
      statusText.textContent = 'Error: ' + (err.message || err);
      statusText.style.color = 'var(--danger)';
      startBtn.disabled = false;
      startBtn.textContent = 'Reintentar iniciar IA';
    }
  });

  statusText.textContent = 'Pulsa para iniciar Ollama y cargar qwen2.5:7b';
}
