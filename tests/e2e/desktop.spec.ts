import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { saveKeys, storySaveKeys } from "../../src/game/save.ts";
import {
  atCheckpoint,
  initialProgress,
  applyActions,
} from "../../src/game/progress.ts";
import { story } from "../../src/game/story.ts";
import { expectRoomToFit, roomLayout } from "./viewport-assertions.ts";

const newGame = (page: Page) =>
  page.getByRole("button", { name: "Nueva partida de prueba", exact: true });
const continueGame = (page: Page) =>
  page.getByRole("button", { name: "Continuar", exact: true });

const openPrototype = (page: Page) =>
  page.getByRole("button", { name: "Prototipo técnico", exact: true }).click();

async function start(page: Page) {
  await page.goto("/");
  await openPrototype(page);
  await newGame(page).click();
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Depuración" })).toBeVisible();
}

async function enableDebug(page: Page) {
  await expect(page.locator("#loading")).toBeHidden();
  await page.locator(".viewport").focus();
  await page.keyboard.press("F2");
  await expect(
    page.getByRole("complementary", { name: "Depuración" }),
  ).toBeVisible();
}

async function coordinate(page: Page, axis: "x" | "y") {
  const text = await page.locator("#inspect").textContent();
  return Number(
    new RegExp(`\\b${axis} (\\d+(?:\\.\\d+)?)`).exec(text ?? "")?.[1],
  );
}

async function walkTo(
  page: Page,
  key: string,
  axis: "x" | "y",
  target: number,
  reverse = false,
) {
  await page.locator(".viewport").focus();
  await page.keyboard.down(key);
  try {
    const position = expect.poll(() => coordinate(page, axis), {
      timeout: 7000,
      intervals: [25, 25, 40, 50],
    });
    if (reverse) await position.toBeLessThanOrEqual(target);
    else await position.toBeGreaterThanOrEqual(target);
  } finally {
    await page.keyboard.up(key);
  }
}

test("amplía el escenario en escritorio y conserva la partida y la instancia al redimensionar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  await expect(page.locator("#checkpoint-status")).toHaveText("Guardado");
  await expectRoomToFit(page);
  const at720p = await roomLayout(page);
  expect(at720p.visibleArea).toBeGreaterThan(961.33 * 576.8 * 1.15);
  await expect(
    page.getByRole("button", { name: "Pantalla completa" }),
  ).toBeInViewport();

  await enableDebug(page);
  await page
    .getByRole("combobox", { name: "Vestuario" })
    .selectOption("travel");
  await expect(page.locator("#inspect")).toContainText("Vestuario travel");
  await walkTo(page, "ArrowRight", "x", 340);
  await expect(page.locator("#inspect")).toContainText("Reposo");
  const before = {
    x: await coordinate(page, "x"),
    y: await coordinate(page, "y"),
    report: await page.locator("#state").textContent(),
  };
  const saved = () =>
    page.evaluate(
      (keys) => [
        localStorage.getItem(keys.primary),
        localStorage.getItem(keys.backup),
      ],
      storySaveKeys,
    );
  const stores = await saved();
  const canvas = await page.locator("#canvas canvas").elementHandle();
  const assetRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/assets/"))
      assetRequests.push(request.url());
  });

  for (const [width, height] of [
    [1366, 768],
    [1600, 900],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
    [2560, 1080],
  ] as const) {
    await test.step(`${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height });
      await expectRoomToFit(page);
      await expect
        .poll(async () => (await roomLayout(page)).visibleArea)
        .toBeGreaterThan(at720p.visibleArea);
    });
  }
  expect(await coordinate(page, "x")).toBe(before.x);
  expect(await coordinate(page, "y")).toBe(before.y);
  await expect(page.locator("#inspect")).toContainText("Vestuario travel");
  await expect(page.locator("#inspect")).toContainText(
    "Checkpoint chapter-01-bedroom-start",
  );
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await expect(page.locator("#state")).toHaveText(before.report ?? "");
  expect(await saved()).toEqual(stores);
  expect(assetRequests).toEqual([]);
  expect(
    await canvas?.evaluate(
      (node) => node === document.querySelector("#canvas canvas"),
    ),
  ).toBe(true);
});

test("presenta una sugerencia de F11 descartable e independiente del progreso", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hint = page.getByRole("complementary", {
    name: "Sugerencia de presentación",
  });
  await expect(hint).toContainText("presiona F11");
  await page.getByRole("button", { name: "Cerrar sugerencia" }).press("Enter");
  await expect(hint).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Nueva partida", exact: true }),
  ).toBeFocused();
  await page.reload();
  await expect(hint).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Continuar", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  await expectRoomToFit(page);
});

test("permite jugar con almacenamiento bloqueado aunque expire la sugerencia", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("Almacenamiento bloqueado", "SecurityError");
      },
    });
  });
  await page.goto("/");
  const hint = page.locator("#fullscreen-hint");
  await expect(hint).toBeVisible();
  await page.clock.fastForward(9000);
  await expect(hint).toBeHidden();
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  await expect(page.locator("#checkpoint-status")).toHaveText("En sesión");
  await expectRoomToFit(page);
});

test("usa la API real para mostrar el Game Shell completo y mantiene el diálogo y la pausa al salir", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(
    (key) => localStorage.setItem(key, JSON.stringify({ touch: "on" })),
    saveKeys.settings,
  );
  await start(page);
  test.skip(
    !(await page.evaluate(() => document.fullscreenEnabled)),
    "El entorno carece de Fullscreen API",
  );
  await enableDebug(page);
  const canvas = await page.locator("#canvas canvas").elementHandle();
  const save = () =>
    page.evaluate((key) => localStorage.getItem(key), saveKeys.primary);
  const before = await save();
  const fullscreen = page.getByRole("button", {
    name: "Pantalla completa",
    exact: true,
  });
  const exit = page.getByRole("button", {
    name: "Salir de pantalla completa",
    exact: true,
  });
  await expect(fullscreen).toHaveAttribute("title", "Pantalla completa");
  await fullscreen.press("Enter");
  await expect(exit).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Interactuar", exact: true }),
  ).toBeInViewport({ ratio: 0.99 });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const shell = document.fullscreenElement;
        return (
          shell?.matches(".shell") &&
          [
            ".hud",
            "#canvas canvas",
            "#interaction-prompt",
            "#notice",
            "#touch",
            "#dialogue",
            "#pause",
            "#settings",
            "#confirm",
            "#debug",
          ].every((selector) => shell.querySelector(selector))
        );
      }),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Probar diálogo" }).click();
  const dialogue = page.getByRole("dialog", { name: "Paulina" });
  await expect(dialogue).toBeInViewport();
  await expect(
    dialogue.getByRole("img", { name: "Paulina · Curiosa" }),
  ).toBeVisible();
  await page.evaluate(() => document.exitFullscreen());
  await expect(dialogue).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Guía provisional" }),
  ).toBeVisible();
  // Return to a neutral game state through the existing dialogue choices.
  await page.getByRole("button", { name: "Explorar el patio" }).click();
  await page.getByRole("button", { name: /Continuar/ }).click();
  await expect(dialogue).toBeHidden();

  await fullscreen.click();
  await page.getByRole("button", { name: "Pausa" }).click();
  const pause = page.getByRole("dialog", { name: "Partida en pausa" });
  await expect(pause).toBeVisible();
  await page.keyboard.press("Escape");
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true);
  await expect(pause).toBeVisible();
  await pause.getByRole("button", { name: "Volver al juego" }).click();
  await expect(fullscreen).toBeVisible();
  await fullscreen.click();
  await exit.click();
  await expect(fullscreen).toBeVisible();
  expect(await save()).toBe(before);
  expect(
    await canvas?.evaluate(
      (node) => node === document.querySelector("#canvas canvas"),
    ),
  ).toBe(true);
});

test("sincroniza eventos simulados de fullscreen y permite reintentar tras un rechazo", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const fullscreen: { active: Element | null } = { active: null };
    let rejectFirst = true;
    Object.defineProperty(document, "fullscreenEnabled", { get: () => true });
    Object.defineProperty(document, "fullscreenElement", {
      get: () => fullscreen.active,
    });
    Element.prototype.requestFullscreen = async function () {
      if (rejectFirst) {
        rejectFirst = false;
        this.dispatchEvent(new Event("fullscreenerror", { bubbles: true }));
        throw new TypeError("Rechazo simulado");
      }
      fullscreen.active = this;
      this.dispatchEvent(new Event("fullscreenchange", { bubbles: true }));
    };
    document.exitFullscreen = async () => {
      const previous = fullscreen.active;
      fullscreen.active = null;
      previous?.dispatchEvent(new Event("fullscreenchange", { bubbles: true }));
    };
  });
  await start(page);
  const enter = page.getByRole("button", {
    name: "Pantalla completa",
    exact: true,
  });
  await enter.click();
  await expect(page.locator("#notice")).toHaveText(
    "No se pudo cambiar el modo de pantalla completa.",
  );
  await expect(enter).toBeVisible();
  await enter.click();
  await expect(
    page.getByRole("button", { name: "Salir de pantalla completa" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pausa" }).click();
  const pause = page.getByRole("dialog", { name: "Partida en pausa" });
  await pause.dispatchEvent("cancel", { cancelable: true });
  await expect(pause).toBeVisible();
  await expect(enter).toHaveAttribute("aria-label", "Pantalla completa");
  await pause.getByRole("button", { name: "Volver al juego" }).click();
  await page.keyboard.press("Escape");
  await expect(pause).toBeVisible();
});

test("explora, dialoga, respeta colisiones, guarda y restaura dos áreas sin duplicar fragmentos", async ({
  page,
}) => {
  const exceptions: string[] = [];
  page.on("pageerror", (error) => exceptions.push(error.message));
  await start(page);
  await enableDebug(page);
  await walkTo(page, "ArrowRight", "x", 133);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Guía provisional",
  );
  await page.keyboard.press("e");
  const dialogue = page.getByRole("dialog", { name: "Paulina" });
  await expect(
    dialogue.getByRole("img", { name: "Paulina · Curiosa" }),
  ).toBeVisible();
  await page.keyboard.press("e");
  await expect(dialogue).toContainText(
    "Voy a explorar el patio y buscar el fragmento.",
  );
  // A completed node only advances on the following action.
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("dialog", { name: "Guía provisional" }),
  ).toBeVisible();
  await page.keyboard.press("e");
  await page.getByRole("button", { name: "Buscar el fragmento" }).click();
  await expect(
    dialogue.getByRole("img", { name: "Paulina · Feliz" }),
  ).toBeVisible();
  await page.keyboard.press("e");
  await page.keyboard.press("e");
  await expect(dialogue).toBeHidden();

  await walkTo(page, "ArrowDown", "y", 149);
  await walkTo(page, "ArrowRight", "x", 206);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Objeto de prueba",
  );
  await page.keyboard.press("e");
  await expect(
    page.getByText("Objeto de prueba recogido.", { exact: true }),
  ).toBeVisible();

  await walkTo(page, "ArrowRight", "x", 238);
  await page.keyboard.down("ArrowRight");
  await expect.poll(() => coordinate(page, "x")).toBeGreaterThanOrEqual(239);
  await expect.poll(() => coordinate(page, "x")).toBeLessThanOrEqual(240.2);
  await page.keyboard.up("ArrowRight");
  await walkTo(page, "ArrowDown", "y", 200);
  await walkTo(page, "ArrowRight", "x", 383);
  await walkTo(page, "ArrowUp", "y", 145, true);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Fragmento de prueba",
  );
  await page.keyboard.press("e");
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 1");
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await openPrototype(page);
  await continueGame(page).click();
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 1");
  await enableDebug(page);
  await expect(page.locator("#inspect")).toContainText("x 388.0 · y 132.0");
  await expect(page.locator("#inspect")).toContainText(
    "Checkpoint prototype-fragment",
  );
  await expect(page.locator("#interaction-prompt")).toHaveText(
    "Explora el escenario",
  );
  await page.keyboard.press("e");
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 1");

  await walkTo(page, "ArrowRight", "x", 568);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Entrada al anexo",
  );
  await page.keyboard.press("e");
  await expect(page.locator("#area")).toHaveText("Anexo de prueba");
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await openPrototype(page);
  await continueGame(page).click();
  await expect(page.locator("#area")).toHaveText("Anexo de prueba");
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 1");
  await enableDebug(page);
  await page.getByRole("button", { name: "Probar cinemática" }).click();
  const cinematic = page.getByRole("dialog", { name: "Paulina" });
  await expect(cinematic).toBeVisible();
  await cinematic.getByRole("button", { name: "Mostrar texto" }).click();
  await cinematic.getByRole("button", { name: /Continuar/ }).click();
  await expect
    .poll(() =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? "null")?.progress
            .completedChapters,
        saveKeys.primary,
      ),
    )
    .toEqual(["prototype"]);
  expect(exceptions).toEqual([]);
});

test("previsualiza los seis vestuarios y las 30 expresiones, cambia textura y conserva el anclaje", async ({
  page,
}) => {
  await start(page);
  await enableDebug(page);
  await walkTo(page, "ArrowUp", "y", 104, true);
  await expect(page.locator("#inspect")).toContainText(
    "Dirección up · Frame 10 · Reposo",
  );
  const anchor = await coordinate(page, "y");
  for (const outfit of [
    "casual-green",
    "sport",
    "casual-brown",
    "home-denim",
    "travel",
    "garden",
  ]) {
    await page
      .getByRole("combobox", { name: "Vestuario" })
      .selectOption(outfit);
    await expect(page.locator("#inspect")).toContainText(`Vestuario ${outfit}`);
    for (const expression of [
      "neutral",
      "happy",
      "curious",
      "thoughtful",
      "surprised",
    ]) {
      await page
        .getByRole("combobox", { name: "Expresión" })
        .selectOption(expression);
      const image = page.locator("#debug-portrait img");
      await expect(image).toHaveAttribute(
        "src",
        new RegExp(`/portraits/${outfit}/portrait-${expression}\\.webp$`),
      );
      await expect(image).toHaveAttribute("width", "96");
    }
  }
  expect(await coordinate(page, "y")).toBeCloseTo(anchor, 1);
  await expect(page.locator("#inspect")).toContainText(
    "Dirección up · Frame 10",
  );
  await expect(page.locator("#inspect")).toContainText(
    "Checkpoint prototype-start",
  );
  await page
    .getByRole("button", { name: "Guardar en este checkpoint" })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? "null")?.progress.player
            .outfitId,
        saveKeys.primary,
      ),
    )
    .toBe("garden");
});

test("gestiona respaldo, fallos de guardado, reinicio confirmado y preferencias independientes", async ({
  page,
}) => {
  await start(page);
  await enableDebug(page);
  await page
    .getByRole("button", { name: "Guardar en este checkpoint" })
    .click();
  await expect
    .poll(() =>
      page.evaluate((key) => localStorage.getItem(key), saveKeys.backup),
    )
    .not.toBeNull();
  await page.evaluate(
    (key) => localStorage.setItem(key, "{"),
    saveKeys.primary,
  );
  await page.reload();
  await openPrototype(page);
  await expect(
    page.getByText("Puedes continuar desde la copia de respaldo."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ajustes" }).click();
  await page.getByLabel("Reducir movimiento").check();
  await page
    .getByRole("dialog", { name: "Ajustes" })
    .getByRole("button", { name: "Volver", exact: true })
    .click();
  await continueGame(page).click();
  await enableDebug(page);
  await page.getByLabel("Simular fallo de guardado").check();
  await page
    .getByRole("button", { name: "Guardar en este checkpoint" })
    .click();
  await expect(
    page.getByText(
      "No se pudo guardar. Tu progreso sigue disponible en esta sesión.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.getByLabel("Simular fallo de guardado").uncheck();
  await page.getByRole("button", { name: "Reiniciar partida" }).click();
  const dialog = page.getByRole("dialog", {
    name: "Comenzar desde el principio",
  });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("button", { name: "Reiniciar partida" }).click();
  await dialog.getByRole("button", { name: "Nueva partida" }).click();
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), saveKeys.backup),
  ).toBeNull();
  await page.getByRole("button", { name: "Pausa" }).click();
  await page.getByRole("button", { name: "Ajustes" }).click();
  await expect(page.getByLabel("Reducir movimiento")).toBeChecked();
});

test("detecta cambios en otra pestaña sin pisar el guardado", async ({
  page,
  context,
}) => {
  await start(page);
  await enableDebug(page);
  const other = await context.newPage();
  await other.goto("/");
  await openPrototype(other);
  await continueGame(other).click();
  await enableDebug(other);
  await other
    .getByRole("combobox", { name: "Vestuario" })
    .selectOption("sport");
  await expect(other.locator("#inspect")).toContainText("Vestuario sport");
  await other
    .getByRole("button", { name: "Guardar en este checkpoint" })
    .click();
  await expect(page.getByText(/Otra pestaña modificó/).first()).toBeVisible();
  await page
    .getByRole("button", { name: "Guardar en este checkpoint" })
    .click();
  await expect
    .poll(() =>
      page.evaluate(
        (key) =>
          JSON.parse(localStorage.getItem(key) ?? "null")?.progress.player
            .outfitId,
        saveKeys.primary,
      ),
    )
    .toBe("sport");
});

test("continúa tras cerrar y reabrir Chromium con el mismo perfil", async ({
  baseURL,
}) => {
  const profile = await mkdtemp(join(tmpdir(), "nuestra-historia-browser-"));
  let session = await chromium.launchPersistentContext(profile);
  try {
    const page = session.pages()[0] ?? (await session.newPage());
    await page.goto(baseURL ?? "http://127.0.0.1:4174");
    await openPrototype(page);
    await newGame(page).click();
    await expect(
      page.getByText("Recuerdo guardado.", { exact: true }),
    ).toBeVisible();
    await session.close();
    session = await chromium.launchPersistentContext(profile);
    const reopened = session.pages()[0] ?? (await session.newPage());
    await reopened.goto(baseURL ?? "http://127.0.0.1:4174");
    await openPrototype(reopened);
    await continueGame(reopened).click();
    await expect(reopened.locator("#area")).toHaveText("Patio de prueba");
  } finally {
    await session.close();
    await rm(profile, { recursive: true, force: true });
  }
});

async function holdAgainstFurniture(
  page: Page,
  key: string,
  axis: "x" | "y",
  limit: number,
) {
  await page.keyboard.down(key);
  try {
    await expect.poll(() => coordinate(page, axis)).toBeCloseTo(limit, 0);
    // Let Arcade Physics keep applying movement against the static body.
    await page.waitForTimeout(180);
    expect(await coordinate(page, axis)).toBeCloseTo(limit, 0);
  } finally {
    await page.keyboard.up(key);
  }
}

test("explora la habitación y restaura el primer chat sin conceder el fragmento desde sus checkpoints", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const exceptions: string[] = [];
  page.on("pageerror", (error) => exceptions.push(error.message));
  await page.goto("/");
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  await expect(page.locator("#chapter")).toHaveText(
    "CAPÍTULO I — Dos países, una conexión.",
  );
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await enableDebug(page);
  await expect(page.locator("#inspect")).toContainText("x 320.0 · y 290.0");
  await expect(page.locator("#inspect")).toContainText("Vestuario home-denim");

  const store = () =>
    page.evaluate(
      (keys) => ({
        main: JSON.parse(localStorage.getItem(keys.primary) ?? "null"),
        backup: JSON.parse(localStorage.getItem(keys.backup) ?? "null"),
      }),
      storySaveKeys,
    );
  await expect.poll(store).toMatchObject({
    main: {
      progress: {
        checkpointId: "chapter-01-bedroom-start",
        player: { outfitId: "home-denim" },
        collectedFragments: [],
      },
    },
    backup: null,
  });

  const lookAt = async (label: string, text: string) => {
    await expect(page.locator("#interaction-prompt")).toContainText(label);
    await page.keyboard.press("e");
    const dialogue = page.getByRole("dialog");
    await expect(dialogue).toContainText("Texto provisional");
    await expect(dialogue).toContainText(text);
    await page.keyboard.press("Enter");
    await expect(dialogue).toBeHidden();
  };

  await walkTo(page, "ArrowUp", "y", 260, true);
  await holdAgainstFurniture(page, "ArrowLeft", "x", 178);
  await walkTo(page, "ArrowDown", "y", 329);
  await walkTo(page, "ArrowLeft", "x", 163, true);
  await lookAt("Biblioteca", "Hay varios libros");
  await walkTo(page, "ArrowRight", "x", 315);
  await walkTo(page, "ArrowUp", "y", 157, true);
  await lookAt("Ventana", "se ve la noche");

  await walkTo(page, "ArrowDown", "y", 218);
  await walkTo(page, "ArrowRight", "x", 429);
  await lookAt("Escritorio", "junto a la ventana");
  await holdAgainstFurniture(page, "ArrowUp", "y", 212);
  await holdAgainstFurniture(page, "ArrowRight", "x", 444);
  await walkTo(page, "ArrowDown", "y", 266);
  await walkTo(page, "ArrowRight", "x", 523);
  await walkTo(page, "ArrowUp", "y", 234, true);
  await expect(page.locator("#interaction-prompt")).toContainText("Celular");

  await page.keyboard.press("e");
  const notification = page.getByRole("dialog", { name: "Nuevo mensaje" });
  await expect(notification).toBeVisible();
  await notification.getByRole("button", { name: "Ahora no" }).click();
  await expect(notification).toBeHidden();
  await page.keyboard.press("e");
  await expect(notification).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(notification).toBeHidden();
  await page.keyboard.press("e");
  await notification.getByRole("button", { name: "Abrir mensaje" }).click();
  await expect(page.locator("#line")).toHaveText("Hola, Pau. ¿Cómo estás?");
  await page.reload();
  await continueGame(page).click();
  await enableDebug(page);
  await expect(page.locator("#inspect")).toContainText("x 320.0 · y 290.0");
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 0");

  await walkTo(page, "ArrowRight", "x", 523);
  await walkTo(page, "ArrowUp", "y", 234, true);
  await page.keyboard.press("e");
  await notification.getByRole("button", { name: "Abrir mensaje" }).click();
  await expect(page.locator("#provisional")).toHaveText("Recreación narrativa");
  for (let i = 0; i < 3; i++) await page.keyboard.press("Enter");
  const portrait = page.getByRole("img", { name: "Paulina · Curiosa" });
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute(
    "src",
    /\/portraits\/home-denim\/portrait-curious\.webp$/,
  );
  await expect(portrait).toHaveAttribute("width", "96");
  await expect(
    page.getByRole("list", { name: "Mensajes anteriores" }),
  ).toContainText("Daniel");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Cerrar conversación" }).click();
  await expect(page.locator("#notice")).toContainText("Recuerdo guardado");
  await expect.poll(store).toMatchObject({
    main: {
      progress: {
        checkpointId: "chapter-01-first-message",
        player: { outfitId: "home-denim", direction: "up" },
        completedEvents: ["first-conversation-read"],
        completedObjectives: ["read-first-conversation"],
        collectedFragments: [],
      },
    },
    backup: { progress: { checkpointId: "chapter-01-bedroom-start" } },
  });

  await page.reload();
  await continueGame(page).click();
  await enableDebug(page);
  await expect(page.locator("#inspect")).toContainText("x 526.0 · y 224.0");
  await expect(page.locator("#inspect")).toContainText("Vestuario home-denim");
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 0");
  const collected = await store();
  await page.getByRole("button", { name: "Historial", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Ya leíste este mensaje.",
  );
  await page.getByRole("button", { name: "Cerrar historial" }).click();
  expect(await store()).toEqual(collected);
  await walkTo(page, "ArrowDown", "y", 334);
  await lookAt("Salida", "La aventura continúa");
  expect(exceptions).toEqual([]);
});

test("conserva las claves de v0.1.0 al iniciar producción y reanuda el prototipo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const start = initialProgress();
  const result = applyActions(start, [
    { kind: "fragment", id: "test-fragment" },
  ]);
  const checkpoint = story.checkpoints.get("prototype-fragment");
  if (!checkpoint) throw new Error("Falta el checkpoint de prueba");
  const save = {
    schemaVersion: 1,
    gameVersion: "0.1.0",
    savedAt: "2026-12-14T00:00:00.000Z",
  };
  const legacy = {
    [saveKeys.primary]: JSON.stringify({
      ...save,
      progress: atCheckpoint(result.progress, checkpoint, "sport"),
    }),
    [saveKeys.backup]: JSON.stringify({ ...save, progress: start }),
    [saveKeys.settings]: JSON.stringify({
      reducedMotion: true,
      touch: "on",
      textSpeed: 1.5,
    }),
  };
  await page.goto("/");
  await page.evaluate((entries) => {
    for (const [key, value] of Object.entries(entries))
      localStorage.setItem(key, value);
  }, legacy);
  await page.reload();
  await expect(continueGame(page)).toBeDisabled();
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Interactuar", exact: true }),
  ).toBeVisible();
  const readLegacy = () =>
    page.evaluate(
      (keys) =>
        Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])),
      Object.keys(legacy),
    );
  expect(await readLegacy()).toEqual(legacy);
  await page.getByRole("button", { name: "Pausa" }).click();
  await page.getByRole("button", { name: "Menú principal" }).click();
  await openPrototype(page);
  await continueGame(page).click();
  await expect(page.locator("#area")).toHaveText("Patio de prueba");
  await enableDebug(page);
  await expect(page.locator("#inspect")).toContainText("Vestuario sport");
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 1");
  expect(await readLegacy()).toEqual(legacy);
});

test("visita el gimnasio con Sport y guarda después de restaurar Brasil", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((key) => {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(
      key,
      JSON.stringify({
        schemaVersion: 1,
        gameVersion: "0.3.0",
        savedAt: "2026-12-17T12:00:00.000Z",
        progress: {
          chapterId: "chapter-01",
          sceneId: "brazil-bedroom",
          checkpointId: "chapter-01-first-message",
          player: {
            characterId: "paulina",
            outfitId: "home-denim",
            direction: "up",
          },
          completedEvents: ["first-conversation-read"],
          completedObjectives: ["read-first-conversation"],
          collectedFragments: [],
          unlockedChapters: ["chapter-01"],
          completedChapters: [],
          collectedItems: [],
          narrativeFlags: {},
          choices: {},
          gameCompleted: false,
        },
      }),
    );
  }, storySaveKeys.primary);
  await page.goto("/");
  await continueGame(page).click();
  await enableDebug(page);
  await walkTo(page, "ArrowDown", "y", 327);
  await walkTo(page, "ArrowLeft", "x", 166, true);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Recuerdo de boxeo",
  );
  await page.keyboard.press("e");
  await page.getByRole("button", { name: "Entrar al recuerdo" }).click();
  await expect(page.locator("#area")).toContainText("Gimnasio de boxeo");
  await expect(page.locator("#inspect")).toContainText("Vestuario sport");
  const checkpoint = () =>
    page.evaluate(
      (key) =>
        JSON.parse(localStorage.getItem(key) ?? "{}").progress?.checkpointId,
      storySaveKeys.primary,
    );
  expect(await checkpoint()).toBe("chapter-01-first-message");
  await walkTo(page, "ArrowDown", "y", 327);
  await walkTo(page, "ArrowRight", "x", 514);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Volver a la habitación",
  );
  await page.keyboard.press("e");
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await expect(page.locator("#inspect")).toContainText("Vestuario home-denim");
  await expect.poll(checkpoint).toBe("chapter-01-boxing-memory");
});

test("recorre los ocho actos y restaura la videollamada, el fragmento y el cierre", async ({
  page,
}, testInfo) => {
  test.setTimeout(100_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () => {
        throw new Error("La historia solicitó acceso multimedia");
      },
    });
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const capture = (name: string) =>
    page.screenshot({
      path: testInfo.outputPath("capturas", `${name}.png`),
      style: "#debug { display: none !important; }",
      animations: "disabled",
    });
  const save = async () =>
    await page.evaluate((key) => {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw).progress : null;
    }, storySaveKeys.primary);
  const checkpoint = async (id: string) => {
    await expect.poll(async () => (await save())?.checkpointId).toBe(id);
  };
  const interact = async (label: string) => {
    await expect(page.locator("#interaction-prompt")).toContainText(label);
    await page.locator(".viewport").focus();
    await page.keyboard.press("e");
  };
  const continueChat = () => page.locator("#advance").click();
  const restore = async (id: string) => {
    await page.reload();
    await continueGame(page).click();
    await expect(page.locator("#checkpoint-status")).toHaveText("Restaurado");
    await checkpoint(id);
  };

  await page.goto("/");
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  const cinematic = page.locator("#cinematic");
  await expect(cinematic.getByRole("heading")).toHaveText("NUESTRA HISTORIA");
  expect(await save()).toBeNull();
  await capture("01-introduccion");
  await cinematic.getByRole("button", { name: "Omitir introducción" }).click();
  await checkpoint("chapter-01-bedroom-start");
  await capture("02-brasil");
  await expect(page.locator("#phone-status")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await capture("03-notificacion");
  await enableDebug(page);
  await walkTo(page, "ArrowRight", "x", 522);
  await walkTo(page, "ArrowUp", "y", 233, true);
  await interact("Celular");
  await page.getByRole("button", { name: "Abrir mensaje" }).click();
  await expect(page.locator("#line")).toHaveText("Hola, Pau. ¿Cómo estás?");
  await continueChat();
  await expect(page.locator("#portrait img")).toBeVisible();
  await capture("04-primer-intercambio");
  for (let i = 0; i < 5; i++) await continueChat();
  await checkpoint("chapter-01-first-message");
  expect((await save()).collectedFragments).toEqual([]);

  await walkTo(page, "ArrowDown", "y", 328);
  await walkTo(page, "ArrowLeft", "x", 167, true);
  await interact("Recuerdo de boxeo");
  await page.getByRole("button", { name: "Entrar al recuerdo" }).click();
  await expect(page.locator("#inspect")).toContainText("Vestuario sport");
  await capture("05-gimnasio");
  await checkpoint("chapter-01-first-message");
  await walkTo(page, "ArrowDown", "y", 327);
  await walkTo(page, "ArrowRight", "x", 514);
  await interact("Volver a la habitación");
  await checkpoint("chapter-01-boxing-memory");
  await expect(page.locator("#inspect")).toContainText("Vestuario home-denim");
  await restore("chapter-01-boxing-memory");
  await enableDebug(page);
  await walkTo(page, "ArrowRight", "x", 522);
  await walkTo(page, "ArrowUp", "y", 233, true);
  await interact("Escribir a Daniel");
  await expect(page.locator("#line")).toHaveText(
    "Holaaa, ¿qué estás haciendo?",
  );
  await expect(page.locator("#dialogue")).toHaveAttribute(
    "data-platform",
    "whatsapp",
  );
  await capture("06-interes-mutuo");
  for (let i = 0; i < 5; i++) await continueChat();
  await checkpoint("chapter-01-mutual-interest");

  await interact("Al otro lado de la pantalla");
  await cinematic.getByRole("button", { name: "Ver Colombia" }).click();
  await expect(
    cinematic.getByRole("img", { name: "Habitación de Daniel · Colombia" }),
  ).toBeVisible();
  await capture("07-colombia");
  const fullscreen = cinematic.getByRole("button", {
    name: "Pantalla completa",
    exact: true,
  });
  if (await fullscreen.isVisible()) {
    await fullscreen.click();
    await expect
      .poll(() => page.evaluate(() => document.fullscreenElement?.className))
      .toBe("shell");
    await page.evaluate(() => document.exitFullscreen());
  }
  await cinematic.getByRole("button", { name: "Pausa" }).click();
  await expect(
    page.getByRole("dialog", { name: "Partida en pausa" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Volver al juego" }).click();
  await expect(
    cinematic.getByRole("button", { name: "Volver a Brasil" }),
  ).toBeFocused();
  await cinematic.getByRole("button", { name: "Volver a Brasil" }).click();
  await checkpoint("chapter-01-colombia");

  const openCall = async () => {
    await interact("Proponer videollamada");
    await expect(page.locator("#line")).toHaveText(
      "Deberíamos hacer una videollamada.",
    );
    await continueChat();
    await expect(page.locator("#line")).toHaveText("Me encantaría verte.");
    await page.getByRole("button", { name: "Ver videollamada" }).click();
    await expect(
      cinematic.getByRole("region", { name: "Videollamada simulada" }),
    ).toBeVisible();
  };
  await openCall();
  await expect(cinematic.getByRole("img", { name: "Paulina" })).toBeVisible();
  await capture("08-videollamada");
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(cinematic).toBeInViewport();
  await capture("11-cinematica-viewport-horizontal");
  await page.setViewportSize({ width: 1280, height: 720 });
  await restore("chapter-01-colombia");
  await openCall();
  await page.getByRole("button", { name: "Terminar videollamada" }).click();
  await checkpoint("chapter-01-video-call");
  expect((await save()).collectedFragments).toEqual([]);

  await interact("Recordar la conexión");
  await expect(
    cinematic.getByRole("img", { name: "Cristal · Conexión" }),
  ).toBeVisible();
  await capture("09-conexion");
  await page.getByRole("button", { name: "Guardar recuerdo" }).click();
  await checkpoint("chapter-01-connection");
  expect((await save()).collectedFragments).toEqual(["connection"]);
  await restore("chapter-01-connection");
  await enableDebug(page);
  await walkTo(page, "ArrowDown", "y", 333);
  await interact("Las ganas de encontrarnos");
  await page.getByRole("button", { name: "Completar capítulo" }).click();
  await checkpoint("chapter-01-completed");
  await expect(cinematic.getByRole("heading")).toHaveText(
    "CAPÍTULO I COMPLETADO",
  );
  await capture("10-cierre");
  expect(await save()).toMatchObject({
    completedChapters: ["chapter-01"],
    unlockedChapters: ["chapter-01"],
    gameCompleted: false,
    collectedFragments: ["connection"],
  });
  await restore("chapter-01-completed");
  await expect(cinematic.getByRole("heading")).toHaveText(
    "CAPÍTULO I COMPLETADO",
  );
  await cinematic
    .getByRole("button", { name: "Continuar", exact: true })
    .click();
  await expect(cinematic.getByRole("heading")).toHaveText("CAPÍTULO II");
  await cinematic.getByRole("button", { name: "Menú principal" }).click();
  await expect(continueGame(page)).toBeVisible();
  expect(errors).toEqual([]);
});

test("restaura el respaldo narrativo de v0.2.1 y conserva la partida técnica", async ({
  page,
}) => {
  const source = JSON.stringify({
    gameVersion: "0.2.1",
    schemaVersion: 1,
    savedAt: "2026-12-14T12:00:00.000Z",
    progress: {
      chapterId: "chapter-01",
      sceneId: "brazil-bedroom",
      checkpointId: "chapter-01-connection",
      player: { characterId: "paulina", outfitId: "garden", direction: "up" },
      collectedFragments: ["connection"],
      completedEvents: ["first-conversation-read"],
      completedObjectives: ["read-first-conversation"],
      completedChapters: [],
      unlockedChapters: ["chapter-01"],
      collectedItems: [],
      narrativeFlags: {},
      choices: {},
      gameCompleted: false,
    },
  });
  await page.addInitScript(
    ({ source, storySaveKeys, saveKeys }) => {
      localStorage.setItem(storySaveKeys.primary, "{");
      localStorage.setItem(storySaveKeys.backup, source);
      localStorage.setItem(saveKeys.primary, "synthetic-prototype");
      localStorage.setItem(saveKeys.settings, '{"reducedMotion":true}');
    },
    { source, storySaveKeys, saveKeys },
  );
  await page.goto("/");
  await continueGame(page).click();
  await expect(page.locator("#checkpoint-status")).toHaveText("Recuperado");
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 1");
  await expect(page.locator("#interaction-prompt")).toContainText("Celular");
  await enableDebug(page);
  await expect(page.locator("#inspect")).toContainText("x 526.0 · y 224.0");
  await expect(page.locator("#inspect")).toContainText("Vestuario garden");
  await walkTo(page, "ArrowDown", "y", 280);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Revisa la biblioteca",
  );
  expect(
    await page.evaluate(
      ({ storySaveKeys, saveKeys }) => [
        localStorage.getItem(storySaveKeys.primary),
        localStorage.getItem(storySaveKeys.backup),
        localStorage.getItem(saveKeys.primary),
        localStorage.getItem(saveKeys.settings),
      ],
      { storySaveKeys, saveKeys },
    ),
  ).toEqual(["{", source, "synthetic-prototype", '{"reducedMotion":true}']);
});
