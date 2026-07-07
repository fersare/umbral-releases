// ═══════════════════════════════════════════════════════════
// AvatarRenderer — Fase 7C
// ═══════════════════════════════════════════════════════════
//
// Genera retratos/avatars SVG sin depender de imágenes externas.
// Útil para NPCs y el jugador cuando no hay arte personalizado.
// ═══════════════════════════════════════════════════════════

const PALETTE = [
  ['#9b72cf', '#5e3f8a'],
  ['#c0392b', '#751f18'],
  ['#d4af37', '#8a7020'],
  ['#44ff88', '#228844'],
  ['#4488ff', '#224488'],
  ['#ff6b8a', '#a33b52'],
  ['#44bbff', '#226688'],
  ['#ff9f43', '#995515'],
];

const CLASS_COLORS = {
  guerrero:   ['#c0392b', '#751f18'],
  mago:       ['#4488ff', '#224488'],
  pícaro:     ['#44ff88', '#228844'],
  clérigo:    ['#ff9f43', '#995515'],
  berserker:  ['#8a1c1c', '#4a0b0b'],
  ranger:     ['#44bbff', '#226688'],
  default:    ['#9b72cf', '#5e3f8a'],
};

function hashString(str) {
  let h = 0;
  for (let i = 0; i < (str || '').length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return name.slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getColors(name, playerClass) {
  if (playerClass && CLASS_COLORS[playerClass]) return CLASS_COLORS[playerClass];
  const idx = hashString(name) % PALETTE.length;
  return PALETTE[idx];
}

/**
 * Devuelve un avatar SVG como string HTML.
 * @param {string} name
 * @param {object} [options]
 * @param {string} [options.icon] — si se provee, muestra el icono en lugar de iniciales
 * @param {string} [options.playerClass] — clase del jugador para colores temáticos
 * @param {number} [options.size]
 * @param {string} [options.className]
 * @returns {string}
 */
export function renderAvatar(name, options = {}) {
  const size = options.size || 36;
  const [c1, c2] = getColors(name, options.playerClass);
  const content = options.icon
    ? `<text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="${size * 0.5}px">${escapeXml(options.icon)}</text>`
    : `<text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-family="Cinzel, serif" font-weight="600" font-size="${size * 0.42}px" fill="#f0e6ff">${escapeXml(getInitials(name))}</text>`;

  return `
    <svg class="avatar-svg ${options.className || ''}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeXml(name)}">
      <defs>
        <linearGradient id="grad-${hashString(name)}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${c1}" />
          <stop offset="100%" stop-color="${c2}" />
        </linearGradient>
      </defs>
      <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 1}" fill="url(#grad-${hashString(name)})" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
      ${content}
    </svg>
  `;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
