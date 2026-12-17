import { expressions, outfits } from "../game/catalog.ts";
import type { Portrait } from "../game/assets.ts";

export function element<T extends HTMLElement>(
  root: ParentNode,
  selector: string,
): T {
  const result = root.querySelector<T>(selector);
  if (!result) throw new Error(`No existe el control ${selector}`);
  return result;
}

export const expressionLabels = {
  neutral: "Neutral",
  happy: "Feliz",
  curious: "Curiosa",
  thoughtful: "Pensativa",
  surprised: "Sorprendida",
};
const outfitLabels = {
  "casual-green": "Verde casual",
  sport: "Deportivo",
  "casual-brown": "Marrón casual",
  "home-denim": "Vaquero de casa",
  travel: "Viaje",
  garden: "Jardín",
};

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <div class="shell">
      <section class="menu" id="menu" aria-labelledby="title">
        <div class="leaf-decoration" aria-hidden="true">✦</div>
        <h1 id="title">Nuestra Historia</h1>
        <h2 class="subtitle" id="menu-mode" hidden>Prototipo técnico</h2>
        <div class="menu-buttons">
          <button id="new-game">Nueva partida</button>
          <button id="continue" disabled>Continuar</button>
          <button id="open-prototype" class="secondary">Prototipo técnico</button>
          <button id="close-prototype" class="secondary" hidden>Volver</button>
          <button id="menu-settings" class="secondary">Ajustes</button>
        </div>
        <p id="save-note" role="status"></p>
        <aside id="fullscreen-hint" class="fullscreen-hint" aria-label="Sugerencia de presentación" hidden>
          <p></p>
          <button id="dismiss-fullscreen-hint" type="button" class="secondary" aria-label="Cerrar sugerencia" title="Cerrar sugerencia">×</button>
        </aside>
      </section>
      <section id="play" class="play" aria-label="Área de juego" hidden>
        <header class="hud">
          <span class="hud-title">Nuestra Historia</span>
          <div class="hud-location">
            <span id="chapter" hidden></span>
            <span id="area"></span>
          </div>
          <div class="hud-progress">
            <span id="fragments"></span>
            <span id="checkpoint-status" hidden></span>
            <span id="phone-status" role="status" hidden>Mensaje pendiente</span>
          </div>
          <div class="hud-controls">
            <button id="open-pause" class="secondary">Pausa</button>
            <button id="toggle-fullscreen" class="secondary" type="button" aria-label="Pantalla completa" title="Pantalla completa" hidden>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path class="expand" d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>
                <path class="contract" d="M4 9h5V4m11 5h-5V4M9 20v-5H4m11 5v-5h5"/>
              </svg>
              <span>Pantalla completa</span>
            </button>
            ${import.meta.env.DEV ? '<button id="open-debug" class="secondary" aria-expanded="false" aria-controls="debug">Depuración</button>' : ""}
          </div>
        </header>
        <div class="viewport" tabindex="0" aria-label="Escenario. Muévete con WASD o flechas. Interactúa con E.">
          <div id="canvas"></div>
          <p id="loading" role="status" hidden>Cargando vestuario y escenario…</p>
        </div>
        <div class="prompt"><span id="interaction-prompt">Explora el escenario</span> <button id="phone-history" class="secondary" hidden>Historial</button></div>
        <div id="touch" class="touch" hidden>
          <div class="dpad" aria-label="Direcciones">
            <button class="up" data-move="up" aria-label="Mover arriba">↑</button>
            <button class="left" data-move="left" aria-label="Mover a la izquierda">←</button>
            <button class="down" data-move="down" aria-label="Mover abajo">↓</button>
            <button class="right" data-move="right" aria-label="Mover a la derecha">→</button>
          </div>
          <button id="interact">Interactuar</button>
        </div>
        ${
          import.meta.env.DEV
            ? `
          <aside id="debug" aria-label="Depuración" hidden>
            <div class="debug-actions">
              <label>Vestuario <select id="outfit">${outfits.map((id) => `<option value="${id}">${outfitLabels[id]}</option>`).join("")}</select></label>
              <label>Expresión <select id="expression">${expressions.map((id) => `<option value="${id}">${expressionLabels[id]}</option>`).join("")}</select></label>
              <button id="test-dialogue">Probar diálogo</button>
              <button id="test-cinematic">Probar cinemática</button>
              <button id="test-checkpoint">Guardar en este checkpoint</button>
              <label><input id="test-storage" type="checkbox"> Simular fallo de guardado</label>
              <button id="test-reset">Reiniciar partida</button>
            </div>
            <div id="debug-portrait"></div>
            <pre id="inspect"></pre>
            <pre id="viewport-inspect"></pre>
            <details><summary>Estado persistente</summary><pre id="state"></pre></details>
          </aside>`
            : ""
        }
      </section>
      <div id="notice" role="status" aria-live="polite" hidden></div>
      <dialog id="settings" aria-labelledby="settings-title">
        <h2 id="settings-title">Ajustes</h2>
        <label>Volumen general <input id="master" type="range" min="0" max="1" step="0.05"></label>
        <label>Música <input id="music" type="range" min="0" max="1" step="0.05"></label>
        <label>Efectos de sonido <input id="effects" type="range" min="0" max="1" step="0.05"></label>
        <label>Velocidad del texto <input id="text-speed" type="range" min="0.5" max="2" step="0.25"></label>
        <label><input type="checkbox" id="reduced-motion"> Reducir movimiento</label>
        <label><input type="checkbox" id="ambient-effects"> Efectos ambientales</label>
        <label>Controles táctiles
          <select id="touch-setting"><option value="auto">Automático</option><option value="on">Mostrar</option><option value="off">Ocultar</option></select>
        </label>
        <p id="settings-status" role="status"></p>
        <button id="close-settings">Volver</button>
      </dialog>
      <dialog id="pause" aria-labelledby="pause-title">
        <h2 id="pause-title">Partida en pausa</h2>
        <button id="resume">Volver al juego</button>
        <button id="pause-settings" class="secondary">Ajustes</button>
        <button id="back-menu" class="secondary">Menú principal</button>
      </dialog>
      <dialog id="confirm" aria-labelledby="confirm-title">
        <h2 id="confirm-title">Comenzar desde el principio</h2>
        <p id="confirm-text"></p>
        <div class="dialogue-actions">
          <button id="cancel-new" class="secondary" autofocus>Cancelar</button>
          <button id="confirm-new">Nueva partida</button>
        </div>
      </dialog>
      <dialog id="cinematic" class="cinematic" aria-labelledby="cinematic-title">
        <div class="cinematic-stage">
          <div class="cinematic-art" aria-hidden="true"></div>
          <h2 id="cinematic-title"></h2>
          <p id="cinematic-text"></p>
          <figure id="cinematic-picture" hidden></figure>
        </div>
        <div class="dialogue-actions">
          <button id="cinematic-advance">Continuar</button>
          <button id="cinematic-motion" class="secondary">Omitir animaciones</button>
          <button id="cinematic-skip" class="secondary" hidden>Omitir introducción</button>
          <button id="cinematic-pause" class="secondary" hidden>Pausa</button>
          <button type="button" class="secondary compact-action" data-fullscreen hidden><span>Pantalla completa</span></button>
        </div>
      </dialog>
      <dialog id="dialogue" aria-labelledby="speaker" class="dialogue">
        <header id="chat-header" hidden>
          <strong>Daniel</strong><span id="chat-platform"></span>
        </header>
        <p id="provisional" hidden>Texto provisional</p>
        <p id="chat-separator" hidden></p>
        <ol id="chat-history" aria-label="Mensajes anteriores" hidden></ol>
        <div class="dialogue-layout">
          <div id="portrait"></div>
          <div><h2 id="speaker"></h2><p id="line"></p></div>
        </div>
        <div id="choices" class="dialogue-actions"></div>
        <div class="dialogue-actions">
          <button id="advance">Continuar <span aria-hidden="true">▾</span></button>
          <button id="dismiss-notification" class="secondary" hidden>Ahora no</button>
          <button type="button" class="secondary compact-action" data-fullscreen hidden><span>Pantalla completa</span></button>
        </div>
      </dialog>
    </div>
  `;
}

export function showPortrait(
  container: HTMLElement,
  portrait: Portrait,
  label: string,
) {
  const image = portrait.image.cloneNode() as HTMLImageElement;
  image.width = portrait.width;
  image.height = portrait.height;
  image.alt = label;
  container.replaceChildren(image);
}
