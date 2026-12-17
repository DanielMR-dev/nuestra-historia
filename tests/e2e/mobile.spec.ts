import { expect, test } from "@playwright/test";
import { expectRoomToFit } from "./viewport-assertions.ts";

test("adapta el HUD, el lienzo y los mandos a teléfonos y tabletas en ambas orientaciones", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    Object.defineProperty(document, "fullscreenEnabled", { get: () => false });
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const hint = page.locator("#fullscreen-hint");
  await expect(hint).toContainText("puedes jugar en horizontal");
  await expect(hint).not.toContainText("F11");
  await page.getByRole("button", { name: "Nueva partida", exact: true }).tap();
  await page.getByRole("button", { name: "Omitir introducción" }).tap();
  await expect(hint).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Pantalla completa" }),
  ).toBeHidden();
  const right = page.getByRole("button", { name: "Mover a la derecha" });
  const interact = page.getByRole("button", {
    name: "Interactuar",
    exact: true,
  });
  await expectRoomToFit(page);
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [768, 1024],
    [1024, 768],
  ] as const) {
    await test.step(`${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height });
      await expectRoomToFit(page);
      await expect(right).toBeInViewport({ ratio: 0.99 });
      await expect(interact).toBeInViewport({ ratio: 0.99 });
      const rect = await right.boundingBox();
      expect(rect?.width).toBeGreaterThanOrEqual(44);
      expect(rect?.height).toBeGreaterThanOrEqual(44);
    });
  }

  await page.getByRole("button", { name: "Depuración" }).tap();
  const inspect = page.locator("#inspect");
  await expect(inspect).toContainText("x 320.0");
  const rect = await right.boundingBox();
  if (!rect) throw new Error("No se encontró el control táctil");
  const devtools = await context.newCDPSession(page);
  await devtools.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }],
  });
  try {
    await expect(inspect).toContainText(/Dirección right.*walk/);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectRoomToFit(page);
    await expect(inspect).toContainText("Reposo");
  } finally {
    await devtools.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  }
  await page.getByRole("button", { name: "Pausa" }).tap();
  const pause = page.getByRole("dialog", { name: "Partida en pausa" });
  await expect(pause).toBeInViewport();
  await expect(right).toBeHidden();
  await pause.getByRole("button", { name: "Volver al juego" }).tap();
  await expect(right).toBeInViewport({ ratio: 0.99 });
});

test("mueve con entrada táctil real y libera el movimiento al cancelar o perder foco", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Prototipo técnico" }).tap();
  await page.getByRole("button", { name: "Nueva partida de prueba" }).tap();
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Depuración" }).tap();
  const right = page.getByRole("button", { name: "Mover a la derecha" });
  await expect(right).toBeVisible();
  const rect = await right.boundingBox();
  if (!rect) throw new Error("No se encontró el control táctil");
  const devtools = await context.newCDPSession(page);
  const point = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  const x = async () =>
    Number(
      /\bx (\d+(?:\.\d+)?)/.exec(
        (await page.locator("#inspect").textContent()) ?? "",
      )?.[1],
    );
  await devtools.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [point],
  });
  await expect.poll(x).toBeGreaterThanOrEqual(130);
  await devtools.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  await expect(page.locator("#inspect")).toContainText("Reposo");
  const stopped = await x();
  await expect.poll(x).toBeCloseTo(stopped);
  await expect(page.locator("#interaction-prompt")).toContainText(
    "Guía provisional",
  );
  await page.getByRole("button", { name: "Interactuar", exact: true }).tap();
  await expect(page.getByRole("dialog", { name: "Paulina" })).toBeVisible();
  await page.getByRole("button", { name: /Mostrar texto|Continuar/ }).tap();
  await expect(
    page.getByText(/Voy a explorar el patio y buscar el fragmento/),
  ).toBeVisible();
  await page.getByRole("button", { name: /Continuar/ }).tap();
  await expect(
    page.getByRole("dialog", { name: "Guía provisional" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Mostrar texto|Continuar/ }).tap();
  await page.getByRole("button", { name: "Explorar el patio" }).tap();
  await page.getByRole("button", { name: /Mostrar texto|Continuar/ }).tap();
  await page.getByRole("button", { name: /Continuar/ }).tap();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.locator(".viewport").focus();
  await page.keyboard.down("ArrowLeft");
  await expect.poll(x).toBeLessThan(stopped - 5);
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await expect(page.locator("#inspect")).toContainText("Reposo");
  await page.keyboard.up("ArrowLeft");
  const layout = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
  }));
  expect(layout.width).toBeLessThanOrEqual(layout.viewport);
  await page.getByRole("button", { name: "Pausa" }).tap();
  await expect(
    page.getByRole("dialog", { name: "Partida en pausa" }),
  ).toBeVisible();
});

test("abre la notificación y el chat del celular usando solo controles táctiles", async ({
  page,
  context,
}, testInfo) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Nueva partida", exact: true }).tap();
  await page.getByRole("button", { name: "Omitir introducción" }).tap();
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Depuración" }).tap();
  const devtools = await context.newCDPSession(page);
  async function move(name: string, axis: "x" | "y", target: number) {
    const control = page.getByRole("button", { name });
    await control.scrollIntoViewIfNeeded();
    const rect = await control.boundingBox();
    if (!rect) throw new Error("No se encontró el control táctil");
    await devtools.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
      ],
    });
    try {
      const position = expect.poll(
        async () =>
          Number(
            new RegExp(`\\b${axis} (\\d+(?:\\.\\d+)?)`).exec(
              (await page.locator("#inspect").textContent()) ?? "",
            )?.[1],
          ),
        { intervals: [25, 40, 50], timeout: 5500 },
      );
      if (axis === "x") await position.toBeGreaterThanOrEqual(target);
      else await position.toBeLessThanOrEqual(target);
    } finally {
      await devtools.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    }
  }
  await move("Mover a la derecha", "x", 520);
  await move("Mover arriba", "y", 234);
  await expect(page.locator("#interaction-prompt")).toContainText("Celular");
  await page.getByRole("button", { name: "Interactuar", exact: true }).tap();
  await page.getByRole("button", { name: "Abrir mensaje" }).tap();
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: /Continuar/ }).tap();
  await expect(
    page.getByRole("img", { name: "Paulina · Curiosa" }),
  ).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole("dialog")).toBeInViewport();
  await expect(
    page.getByRole("img", { name: "Paulina · Curiosa" }),
  ).toBeInViewport();
  await expect(page.locator("#touch")).toBeHidden();
  await page.screenshot({
    path: testInfo.outputPath("12-chat-movil.png"),
    style: "#debug { display: none !important; }",
  });
  for (let i = 0; i < 2; i++)
    await page.getByRole("button", { name: /Continuar/ }).tap();
  await page.getByRole("button", { name: "Cerrar conversación" }).tap();
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 0");
  await expect(page.locator("#notice")).toContainText("Recuerdo guardado");
  await page.reload();
  await page.getByRole("button", { name: "Continuar", exact: true }).tap();
  await expect(
    page.getByRole("button", { name: "Interactuar", exact: true }),
  ).toBeVisible();
  await expect(page.locator("#fragments")).toHaveText("Fragmentos: 0");
});
