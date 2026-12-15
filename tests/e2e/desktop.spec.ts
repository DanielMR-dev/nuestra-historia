import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { saveKeys } from "../../src/game/save.ts";

const newGame = (page: Page) =>
  page.getByRole("button", { name: "Nueva partida", exact: true });
const continueGame = (page: Page) =>
  page.getByRole("button", { name: "Continuar", exact: true });

async function start(page: Page) {
  await page.goto("/");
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
  await expect(
    page.getByText("Puedes continuar desde la copia de respaldo."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Ajustes" }).click();
  await page.getByLabel("Reducir movimiento").check();
  await page.getByRole("button", { name: "Volver", exact: true }).click();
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
    await newGame(page).click();
    await expect(
      page.getByText("Recuerdo guardado.", { exact: true }),
    ).toBeVisible();
    await session.close();
    session = await chromium.launchPersistentContext(profile);
    const reopened = session.pages()[0] ?? (await session.newPage());
    await reopened.goto(baseURL ?? "http://127.0.0.1:4174");
    await continueGame(reopened).click();
    await expect(reopened.locator("#area")).toHaveText("Patio de prueba");
  } finally {
    await session.close();
    await rm(profile, { recursive: true, force: true });
  }
});
