// ═══════════════════════════════════════════════════════════
// CONFIGURACIÓN DEL MODELO DE LENGUAJE
// ═══════════════════════════════════════════════════════════
// Cambia provider y model para alternar entre proveedores.
//   provider: 'ollama' | 'anthropic'
//   model:    nombre del modelo en el proveedor elegido
// ═══════════════════════════════════════════════════════════

export const LLM_CONFIG = {
  // Proveedor activo. Opciones: 'ollama', 'anthropic'
  provider: 'ollama',

  // ── OLLAMA ──
  // Necesitas tener Ollama corriendo localmente en http://localhost:11434
  // y el modelo ya descargado (`ollama pull <modelo>`).
  ollama: {
    baseUrl: 'http://localhost:11434',
    // Modelo instalado y activo en tu sistema.
    // qwen2.5:7b es el punto dulce para una RTX 4050 6GB / 16GB RAM:
    // buen español, narrativa rica y cabe en GPU sin forzar CPU.
    model: 'qwen2.5:7b',
    options: {
      // Equivalente aproximado a max_tokens. Ajusta según tu VRAM/velocidad.
      num_predict: 3500,
      temperature: 0.75,
      top_p: 0.9,
    },
  },

  // ── ANTHROPIC (Claude) ──
  // La API key puede venir de una variable de entorno o de un proxy.
  // Si usas el navegador directamente, necesitas un backend/proxy que
  // inyecte la cabecera x-api-key, o exponerla aquí (NO recomendado).
  anthropic: {
    baseUrl: 'https://api.anthropic.com',
    model: 'claude-sonnet-4-20250514',
    maxTokens: 3500,
    apiKey: '', // deja vacío si tu proxy se encarga de la autenticación
  },
};

// Modelos recomendados para Ollama según hardware y calidad deseada.
export const OLLAMA_RECOMMENDATIONS = [
  {
    id: 'qwen2.5:14b',
    name: 'Qwen 2.5 14B',
    tags: ['recomendado', 'español', 'narrativa', 'equilibrado'],
    vramGb: 9,
    notes:
      'Excelente calidad en español, creatividad narrativa y sigue instrucciones complejas. Buen punto dulce para este juego.',
  },
  {
    id: 'llama3.1:8b',
    name: 'Llama 3.1 8B',
    tags: ['rápido', 'ligero', 'español'],
    vramGb: 6,
    notes:
      'Rápido y usable en GPUs modestas. Menos rico que Qwen 14B, pero perfecto para iterar y probar.',
  },
  {
    id: 'mistral-nemo:12b',
    name: 'Mistral Nemo 12B',
    tags: ['narrativa', 'contexto largo'],
    vramGb: 8,
    notes:
      'Muy bueno para texto creativo y contexto largo. Un buen intermedio entre velocidad y calidad.',
  },
  {
    id: 'phi4:14b',
    name: 'Phi-4 14B',
    tags: ['instrucciones', 'razonamiento'],
    vramGb: 9,
    notes:
      'Gran capacidad de seguimiento de instrucciones y formato JSON. Bueno si priorizas coherencia mecánica.',
  },
  {
    id: 'gemma3:12b',
    name: 'Gemma 3 12B',
    tags: ['nuevo', 'multilingüe'],
    vramGb: 8,
    notes:
      'Modelo reciente de Google, fuerte en múltiples idiomas incluido español.',
  },
  {
    id: 'qwen2.5:32b',
    name: 'Qwen 2.5 32B',
    tags: ['premium', 'calidad máxima'],
    vramGb: 20,
    notes:
      'La mejor calidad para español y narrativa si tu GPU lo permite.',
  },
];

// Sugerencia por defecto si no sabes cuál elegir.
export const DEFAULT_OLLAMA_MODEL = 'qwen2.5:7b';
