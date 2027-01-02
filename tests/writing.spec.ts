import { test, expect } from "./student";
for (const width of [360, 1440]) {
  test("Handwritten steps replay and finish " + width, async ({ page }) => {
    test.setTimeout(40000);
    await page.setViewportSize({ width, height: 840 });
    await page.goto("/id/example/");
    const board = page.locator(".chalk");
    const active = board.locator(".ink");
    const replay = active.getByText("Tulis ulang");
    const skip = active.getByText("Tampilkan semua");
    await replay.click();
    await expect(active.locator("svg>g").first()).toBeVisible();
    const unfinished = await active.screenshot();
    await skip.click();
    await expect(skip).toBeDisabled();
    expect((await active.screenshot()).equals(unfinished)).toBe(false);
    for (let i = 1; i <= 3; i++) {
      await board.getByText("Lanjut").click();
      await expect(active.locator("[data-stroke]").first()).toBeAttached();
      await skip.click();
      await expect(active.locator("svg>g").first()).toBeHidden();
    }
    await expect(board).toContainText("3² = 3 × 3 = 9");
    await expect(board).toContainText("339.29");
    await board.screenshot({ path: "test-results/writing" + width + ".png" });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await board.getByText("←", { exact: true }).click();
    await expect(skip).toBeDisabled();
    await expect(active.locator("[data-stroke]").last()).toHaveCSS(
      "stroke-dasharray",
      "none",
    );
  });
}

for (const width of [360, 1440])
  test.describe("English board " + width, () => {
    test.use({
      isMobile: width === 360,
      hasTouch: width === 360,
      viewport: { width, height: 840 },
    });
    test("all steps animate on every topic", async ({ page }) => {
      test.setTimeout(180000);
      await page.goto("/en/example/");
      const board = page.locator(".chalk"),
        active = board.locator(".ink");
      const press = (name: string) =>
        board
          .getByRole("button", { name, exact: true })
          [width === 360 ? "tap" : "click"]();
      for (let i = 0; i < 16; i++) {
        await page.locator(".subject select").selectOption(String(i));
        await expect(board).toContainText("Whiteboard");
        for (let j = 0; j < 4; j++) {
          if (j) await press("Next");
          await expect(active).toContainText(j + 1 + ".");
          await press("Replay");
          const pen = active.locator("svg > g");
          await expect(pen).toBeVisible();
          const pos = await pen.getAttribute("transform");
          await expect.poll(() => pen.getAttribute("transform")).not.toBe(pos);
          await press("Show all");
          await expect(pen).toBeHidden();
          await expect(active.locator("[data-stroke]").last()).toHaveCSS(
            "stroke-dasharray",
            "none",
          );
          if (j >= 2)
            await expect(active.locator('path[stroke="#cb4929"]')).toHaveCount(
              1,
            );
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
    });
  });
