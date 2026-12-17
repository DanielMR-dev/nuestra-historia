import type { Portrait } from "../game/assets.ts";
import { element, showPortrait } from "./interface.ts";

export function renderVideoCall(
  container: HTMLElement,
  portrait: Promise<Portrait>,
  signal: AbortSignal,
) {
  const panel = document.createElement("section");
  panel.className = "video-call";
  panel.setAttribute("aria-label", "Videollamada simulada");
  panel.innerHTML = `
    <p class="call-status"><span aria-hidden="true"></span> Conexión simulada</p>
    <div class="call-daniel">
      <div class="call-silhouette" aria-hidden="true"></div>
      <strong>Daniel</strong>
      <span>Representación provisional</span>
    </div>
    <div class="call-paulina">
      <div class="call-portrait"></div>
      <strong>Paulina</strong>
    </div>
  `;
  container.append(panel);
  void portrait
    .then((asset) => {
      if (!signal.aborted && container.contains(panel))
        showPortrait(element(panel, ".call-portrait"), asset, "Paulina");
    })
    .catch(() => undefined);
}
