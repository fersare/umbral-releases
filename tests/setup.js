// ═══════════════════════════════════════════════════════════
// STUBS DE DOM PARA TESTS EN NODE
// ═══════════════════════════════════════════════════════════
//
// Muchos módulos de UI y app.js asumen un entorno de navegador.
// Este archivo provee stubs mínimos para que los tests puedan cargar
// los controladores sin fallar en Node.
// ═══════════════════════════════════════════════════════════

function createElementStub(tag = 'div') {
  const listeners = {};
  return {
    tagName: tag,
    className: '',
    style: {},
    dataset: {},
    textContent: '',
    innerHTML: '',
    classList: {
      add: () => {},
      remove: () => {},
      toggle: () => {},
      contains: () => false,
    },
    setAttribute: () => {},
    getAttribute: () => null,
    appendChild: () => {},
    removeChild: () => {},
    remove: () => {},
    addEventListener: (ev, cb) => { listeners[ev] = cb; },
    removeEventListener: (ev) => { delete listeners[ev]; },
    dispatchEvent: (ev) => { if (listeners[ev.type]) listeners[ev.type](ev); },
    getBoundingClientRect: () => ({ width: 0, height: 0, top: 0, left: 0 }),
    querySelector: () => null,
    querySelectorAll: () => [],
    focus: () => {},
    blur: () => {},
    click: () => {},
  };
}

const documentStub = {
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {},
  getElementById: () => createElementStub(),
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: (tag) => createElementStub(tag),
  body: { appendChild: () => {}, removeChild: () => {} },
  documentElement: {
    requestFullscreen: () => Promise.resolve(),
    exitFullscreen: () => Promise.resolve(),
  },
  fullscreenElement: null,
  hidden: false,
};

globalThis.document = globalThis.document || documentStub;
globalThis.window = globalThis.window || {
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => {},
  getComputedStyle: () => ({}),
  innerWidth: 1024,
  innerHeight: 768,
  localStorage: globalThis.localStorage,
  location: globalThis.location,
  navigator: globalThis.navigator,
};
globalThis.localStorage = globalThis.localStorage || {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};
if (!globalThis.navigator) {
  try { globalThis.navigator = { userAgent: 'node' }; } catch {}
}
if (!globalThis.location) {
  try { globalThis.location = { href: '' }; } catch {}
}
