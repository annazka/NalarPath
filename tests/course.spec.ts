import { test, expect } from "./student";
import { topics, solve } from "../app/course";
test.use({ launchOptions: { args: ["--enable-unsafe-swiftshader"] } });
const id = (a: string) => a;
test("Reference results across every topic and variant", () => {
  const keys = [
    [339.29, 226.19, 282.74],
    [37.7, 75.4],
    [904.78, 452.39],
    [480, 392],
    [125, 150],
    [144],
    [96, 40],
    [50.27, 25.13],
    [25000],
    [10],
    [88000],
    [500],
    [0.75, 750],
    [1.25, 3.5],
    [18],
    [50],
  ];
  expect(topics(id)).toHaveLength(16);
  topics(id).forEach((m, i) =>
    expect(m.options.map((_, j) => solve(i, j, m.values, id).answer)).toEqual(
      keys[i],
    ),
  );
});
for (const width of [360, 1440])
  test.describe(width + "px", () => {
    test.use({
      isMobile: width === 360,
      hasTouch: width === 360,
      viewport: { width, height: 840 },
    });
    test("Choose, scan, slice, navigate all boards and solve", async ({
      page: p,
    }) => {
      test.setTimeout(180000);
      const errors: string[] = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("/id/dashboard/");
      await p.locator(".catalog button").nth(1).click();
      const img = await p.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = c.height = 300;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "white";
        ctx.fillRect(0, 0, 300, 300);
        ctx.fillStyle = "#027463";
        ctx.fillRect(60, 30, 180, 240);
        return c.toDataURL().split(",")[1];
      });
      await p.locator("input[type=file]").setInputFiles({
        name: "test.png",
        mimeType: "image/png",
        buffer: Buffer.from(img, "base64"),
      });
      const canvas = p.locator(".course canvas");
      await expect(canvas).toBeVisible({ timeout: 25000 });
      const click = (name: string) =>
        p
          .getByRole("button", { name, exact: true })
          [width === 360 ? "tap" : "click"]();
      const still = await canvas.screenshot();
      await click("Putar 360°");
      await expect
        .poll(async () => (await canvas.screenshot()).equals(still))
        .toBe(false);
      await click("Jeda");
      await click("Lihat bentuk geometri");
      const before = await canvas.screenshot();
      await click("Belah");
      expect((await canvas.screenshot()).equals(before)).toBe(false);
      await click("Satukan");
      for (let i = 0; i < 16; i++) {
        await p.locator(".subject select").selectOption(String(i));
        await expect(p.locator(".chalk b")).toContainText(topics(id)[i].name);
        await expect(canvas).toBeVisible();
        if (i < 8) await click("Lihat bentuk geometri");
        await click("Belah");
        await expect(
          p.getByRole("button", { name: "Satukan" }),
        ).toHaveAttribute("aria-pressed", "true");
        const cut = await canvas.screenshot();
        await click("Lanjut");
        expect(
          (await canvas.screenshot()).equals(cut),
          "slice autofocus " + i,
        ).toBe(false);
        await click("Satukan");
        const whole = await canvas.screenshot();
        await click("Lanjut");
        expect(
          (await canvas.screenshot()).equals(whole),
          "autofocus " + i,
        ).toBe(false);
        await click("Lanjut");
        await expect(p.locator(".ink")).toContainText("Hasil akhir");
        await expect(p.locator(".chalk .handwriting > svg")).toHaveCount(4);
        expect(
          await p.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
      await click("Coba soal");
      await p.locator(".chalk input").fill("33,33");
      await click("Periksa");
      await expect(p.locator(".chalk [role=status]")).toContainText("Tepat!");
      expect(errors).toEqual([]);
    });
  });
