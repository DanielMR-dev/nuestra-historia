import { expect, test } from "@playwright/test";
import sharp from "sharp";

test("produce un juego estático en una subruta y excluye herramientas de depuración", async ({
  page,
}) => {
  const failures: string[] = [];
  const artRequests: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("request", (request) => {
    if (request.url().includes("/art-source/")) artRequests.push(request.url());
  });
  await page.goto("./");
  await expect(
    page.getByRole("heading", { name: "Nuestra Historia" }),
  ).toBeVisible();
  const sheet = page.waitForResponse((response) =>
    response.url().endsWith("/home-denim/walk.webp"),
  );
  const background = page.waitForResponse((response) =>
    response.url().endsWith("/brazil-bedroom/background.webp"),
  );
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  const room = await background;
  expect(new URL(room.url()).pathname).toBe(
    "/prototipo/assets/environments/chapter-01/brazil-bedroom/background.webp",
  );
  expect(room.ok()).toBe(true);
  const response = await sheet;
  expect(new URL(response.url()).pathname).toBe(
    "/prototipo/assets/characters/paulina/home-denim/walk.webp",
  );
  expect(response.ok()).toBe(true);
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  const canvas = page.locator("#canvas canvas");
  await expect(canvas).toHaveAttribute("width", "640");
  await expect(canvas).toHaveAttribute("height", "384");
  const rendered = await canvas.boundingBox();
  expect(rendered && rendered.width / rendered.height).toBeCloseTo(
    640 / 384,
    2,
  );
  await expect(canvas).toHaveCSS("image-rendering", "pixelated");
  const { data, info } = await sharp(await canvas.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (const [x, y, expected] of [
    [100, 23, [170, 130, 144]],
    [350, 260, [132, 156, 146]],
  ] as const) {
    const pixel =
      (Math.floor((y / 384) * info.height) * info.width +
        Math.floor((x / 640) * info.width)) *
      info.channels;
    expect([...data.subarray(pixel, pixel + 3)]).toEqual([...expected]);
  }
  await page.keyboard.press("F2");
  await expect(page.getByRole("button", { name: "Depuración" })).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await page.getByRole("button", { name: "Pausa" }).click();
  await page.getByRole("button", { name: "Menú principal" }).click();
  await page.getByRole("button", { name: "Prototipo técnico" }).click();
  await page.getByRole("button", { name: "Nueva partida de prueba" }).click();
  await expect(page.locator("#area")).toHaveText("Patio de prueba");
  expect(artRequests).toEqual([]);
  expect(failures).toEqual([]);
});

test("permite reintentar el escenario cuando falla el fondo sin crear antes un guardado", async ({
  page,
}) => {
  const url = "**/brazil-bedroom/background.webp";
  await page.route(url, (route) => route.abort());
  await page.goto("./");
  const newGame = page.getByRole("button", {
    name: "Nueva partida",
    exact: true,
  });
  await newGame.click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  await expect(page.locator("#notice")).toContainText(
    "No se pudo cargar el escenario",
  );
  await expect(
    page.getByRole("button", { name: "Continuar", exact: true }),
  ).toBeDisabled();
  await expect(page.locator("#play")).toBeHidden();
  await page.unroute(url);
  await newGame.click();
  await page.getByRole("button", { name: "Omitir introducción" }).click();
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
});

test("presenta la introducción con teclado y guarda al entrar a la habitación", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page
    .getByRole("button", { name: "Nueva partida", exact: true })
    .click();
  const sequence = page.locator("#cinematic");
  await expect(sequence).toHaveAttribute("data-motion", "off");
  await expect(
    sequence.getByRole("heading", { name: "NUESTRA HISTORIA" }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(
    sequence.getByRole("heading", { name: "CAPÍTULO I" }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(
    sequence.getByRole("heading", { name: "Dos países, una conexión" }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await expect(page.locator("#notice")).toContainText("Recuerdo guardado");
  await page.reload();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator("#area")).toHaveText(
    "Habitación de Paulina · Brasil",
  );
  await expect(sequence).toBeHidden();
});
