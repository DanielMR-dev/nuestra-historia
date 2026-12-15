import { expect, test } from "@playwright/test";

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
    response.url().endsWith("/casual-green/walk.webp"),
  );
  await page.getByRole("button", { name: "Nueva partida" }).click();
  const response = await sheet;
  expect(new URL(response.url()).pathname).toBe(
    "/prototipo/assets/characters/paulina/casual-green/walk.webp",
  );
  expect(response.ok()).toBe(true);
  await expect(
    page.getByText("Recuerdo guardado.", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("F2");
  await expect(page.getByRole("button", { name: "Depuración" })).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(page.locator("#area")).toHaveText("Patio de prueba");
  expect(artRequests).toEqual([]);
  expect(failures).toEqual([]);
});
