// ═══════════════════════════════════════════════════════════
// UPDATE CHECKER — consulta releases públicas en GitHub
// ═══════════════════════════════════════════════════════════
//
// El código fuente principal de UMBRAL puede estar en un repo privado,
// pero las releases (MSI + version.json) deben estar en un repo público
// para que la app pueda consultarlas sin autenticación.
//
// Reemplaza UPDATE_REPO_OWNER y UPDATE_REPO_NAME con tus datos.
// Ejemplo: owner = "fer06", repo = "umbral-releases"
//
// Estructura esperada en el repo público:
//   releases/UMBRAL_1.0.1_x64_en-US.msi
//   version.json (adjunto como asset del último release)
//
// Contenido de version.json:
// {
//   "version": "1.0.1",
//   "url": "https://github.com/OWNER/umbral-releases/releases/download/v1.0.1/UMBRAL_1.0.1_x64_en-US.msi",
//   "notes": "Correcciones y mejoras."
// }

const UPDATE_REPO_OWNER = 'fersare';
const UPDATE_REPO_NAME = 'umbral-releases';

function getVersionUrl() {
  // Siempre apunta al asset version.json del release más reciente.
  // Se añade un timestamp para evitar la caché de CDN de GitHub.
  return `https://github.com/${UPDATE_REPO_OWNER}/${UPDATE_REPO_NAME}/releases/latest/download/version.json?t=${Date.now()}`;
}

function parseVersion(v) {
  const parts = v.replace(/^v/, '').split('.').map(Number);
  return parts[0] * 1000000 + parts[1] * 1000 + (parts[2] || 0);
}

function getCurrentVersion() {
  // La versión se inyecta en build time desde Tauri,
  // pero como fallback usamos el valor del package o un default.
  if (typeof window !== 'undefined' && window.__TAURI__) {
    return window.__TAURI__.app?.getVersion?.() || Promise.resolve('1.0.0');
  }
  return Promise.resolve('1.0.0');
}

function showUpdateModal(remote) {
  const existing = document.getElementById('update-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'update-modal';
  modal.style.cssText = `
    position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:99999;
    display:flex;align-items:center;justify-content:center;
    font-family:'Crimson Text',serif;
  `;
  modal.innerHTML = `
    <div style="background:#1a1410;border:1px solid rgba(180,120,60,0.4);border-radius:10px;
                padding:28px 32px;max-width:420px;text-align:center;color:#c9b99a;">
      <div style="font-size:1.3rem;margin-bottom:8px;color:#e8d5b0;">✦ Actualización disponible</div>
      <div style="font-size:0.9rem;color:#b8a8c8;margin-bottom:6px;">
        Hay una nueva versión: <strong style="color:#d4af37">${remote.version}</strong>
      </div>
      <div style="font-size:0.8rem;color:#7a6a5a;margin-bottom:22px;line-height:1.5;">
        ${remote.notes || 'Nueva versión de UMBRAL disponible para descargar.'}
      </div>
      <div style="display:flex;gap:12px;justify-content:center;">
        <button id="update-later" style="padding:10px 20px;background:transparent;border:1px solid rgba(122,106,90,0.4);border-radius:4px;color:#7a6a5a;cursor:pointer;font-family:inherit;font-size:0.9rem;">
          Más tarde
        </button>
        <button id="update-download" style="padding:10px 20px;background:rgba(192,57,43,0.2);border:1px solid rgba(192,57,43,0.5);border-radius:4px;color:#e07060;cursor:pointer;font-family:inherit;font-size:0.9rem;">
          Descargar ahora
        </button>
      </div>
    </div>`;

  document.body.appendChild(modal);

  document.getElementById('update-later').onclick = () => modal.remove();
  document.getElementById('update-download').onclick = () => {
    if (remote.url) {
      window.open(remote.url, '_blank');
    } else {
      const fallback = `https://github.com/${UPDATE_REPO_OWNER}/${UPDATE_REPO_NAME}/releases`;
      window.open(fallback, '_blank');
    }
    modal.remove();
  };

  modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
}

export async function checkForUpdates() {
  // Solo consultamos actualizaciones dentro de la app Tauri
  if (typeof window === 'undefined' || !window.__TAURI__) return;

  try {
    const response = await fetch(getVersionUrl(), {
      method: 'GET',
      cache: 'no-store',
    });
    if (!response.ok) return;

    const remote = await response.json();
    if (!remote.version) return;

    const currentVersion = await getCurrentVersion();
    if (parseVersion(remote.version) > parseVersion(currentVersion)) {
      showUpdateModal(remote);
    }
  } catch (err) {
    // Silencioso: si no hay internet o el repo no existe, no molestamos.
    console.debug('[UpdateChecker] No se pudo verificar actualizaciones:', err.message);
  }
}
