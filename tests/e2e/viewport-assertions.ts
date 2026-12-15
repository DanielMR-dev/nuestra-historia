import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export async function roomLayout(page: Page) {
  return page.locator("#canvas canvas").evaluate((node) => {
    const canvas = node as HTMLCanvasElement;
    const parent = canvas.parentElement!;
    const shell = document.querySelector<HTMLElement>(".shell")!;
    const actual = canvas.getBoundingClientRect();
    const available = parent.getBoundingClientRect();
    const scale = Math.min(
      available.width / canvas.width,
      available.height / canvas.height,
    );
    return {
      visibleArea: actual.width * actual.height,
      fitError: Math.max(
        Math.abs(actual.width - canvas.width * scale),
        Math.abs(actual.height - canvas.height * scale),
      ),
      centerError: Math.max(
        Math.abs(
          actual.left +
            actual.width / 2 -
            (available.left + available.width / 2),
        ),
        Math.abs(
          actual.top +
            actual.height / 2 -
            (available.top + available.height / 2),
        ),
      ),
      contained:
        actual.left >= available.left - 1 &&
        actual.top >= available.top - 1 &&
        actual.right <= available.right + 1 &&
        actual.bottom <= available.bottom + 1,
      overflow: Math.max(
        shell.scrollWidth - shell.clientWidth,
        shell.scrollHeight - shell.clientHeight,
        document.documentElement.scrollWidth - innerWidth,
        document.documentElement.scrollHeight - innerHeight,
      ),
    };
  });
}

export async function expectRoomToFit(page: Page) {
  const canvas = page.locator("#canvas canvas");
  await expect(canvas).toHaveAttribute("width", "640");
  await expect(canvas).toHaveAttribute("height", "384");
  await expect(canvas).toHaveCSS("image-rendering", "pixelated");
  await expect
    .poll(async () => {
      const layout = await roomLayout(page);
      const fits =
        layout.contained &&
        layout.fitError < 2 &&
        layout.centerError < 2 &&
        layout.overflow <= 1;
      return fits ? null : layout;
    })
    .toBeNull();
  await expect(canvas).toBeInViewport({ ratio: 0.99 });
  await expect(page.getByRole("button", { name: "Pausa" })).toBeInViewport({
    ratio: 0.99,
  });
  await expect(page.locator("#area")).toBeInViewport();
  await expect(page.locator("#fragments")).toBeInViewport();
}
