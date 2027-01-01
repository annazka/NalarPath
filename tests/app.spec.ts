import { test, expect } from "@playwright/test";
import { parse, diagnose } from "../app/content";
test("parser and diagnosis", () => {
  for (const v of ["Rp140.000", "140000", "140,000"])
    expect(parse(v)).toBe(140000);
  for (const v of ["-1", "0.01", "1e3", "14.00", ""])
    expect(parse(v)).toBeNaN();
  const a = { first: "56000", method: 2, base: 1, calc: "16000" };
  expect(diagnose(1, a)).toBe(3);
  expect(diagnose(1, { ...a, first: "144000" })).toBe(4);
  expect(diagnose(1, { ...a, first: "144000", method: 0 })).toBe(2);
});
for (const [i, first, method, base, calc, title, check, last] of [
  [1, "140000", 1, 0, "16000", "Dasar persentase", "12000", "168000"],
  [1, "Rp140.000", 0, 1, "20000", "Menghitung sepersepuluh", "12000", "168000"],
  [0, "16", 1, 0, "3", "Penyebut", "6", "10"],
  [2, "3/4", 1, 0, "2", "Setiap lemparan", "1", "1/6"],
] as const)
  test("practice " + title, async ({ page: p }) => {
    await p.setViewportSize({ width: 360, height: 800 });
    await p.goto("/");
    const next = () => p.locator("button[type=submit]").click(),
      choice = (n: number) => p.locator("input[type=radio]").nth(n).check(),
      fill = (v: string) => p.locator(".field input").fill(v);
    await p.locator(".card").nth(i).click();
    await next();
    await expect(p.locator("form [role=alert]")).toBeVisible();
    await fill(first);
    await next();
    await choice(method);
    await next();
    await choice(base);
    await next();
    await fill(calc);
    await next();
    await expect(p.locator("h2")).toContainText(title);
    await p.reload();
    await expect(p.locator("h2")).toContainText(title);
    await next();
    await p.locator(".sl button").nth(1).click();
    await expect(p.locator("form [role=alert]")).toHaveCount(0);
    await fill(check);
    await next();
    await expect(p.locator(".notice")).toContainText("Tepat");
    await next();
    await fill(last);
    await choice(1);
    await next();
    await expect(p.locator("h2")).toContainText("alasanmu tepat");
    await p.reload();
    await expect(p.locator("h2")).toContainText("alasanmu tepat");
    p.on("dialog", (d) => d.accept());
    await p.getByLabel("Hapus sesi").click();
    await expect(p.locator(".intro")).toBeVisible();
  });
test("English compare and teacher filters", async ({ page: p }) => {
  await p.goto("/en/demo/");
  await p.getByText("B · Rp140,000").click();
  await expect(p.locator(".bar i")).toHaveCount(10);
  await p.locator(".lang").click();
  await expect(p.locator(".bar i")).toHaveCount(10);
  await p.getByText("Ruang guru").click();
  await p.getByText("Hitungan 3/12").click();
  await expect(p.locator(".wide .row").last().locator("button")).toHaveCount(3);
});
test("responsive layout", async ({ page: p }) => {
  for (const path of ["/", "/en/demo/", "/id/guru/"]) {
    await p.goto(path);
    await p.waitForTimeout(350);
    for (const width of [360, 390, 768, 1440]) {
      await p.setViewportSize({ width, height: 860 });
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      if (width === 390)
        await p.screenshot({
          path: "test-results/" + (path.split("/")[2] || "home") + ".png",
        });
    }
  }
});
test("Correct path, partial transfer, and separate bonus result", async ({
  page: p,
}) => {
  await p.goto("/id/practice/");
  const next = () => p.locator("button[type=submit]").click(),
    choice = (n: number) => p.locator("input[type=radio]").nth(n).check(),
    fill = (v: string) => p.locator(".field input").fill(v);
  await fill("144000");
  await next();
  await choice(0);
  await next();
  await choice(1);
  await next();
  await fill("16000");
  await next();
  await expect(p.locator("h2")).toContainText("sesuai");
  await next();
  await fill("168000");
  await choice(0);
  await next();
  await expect(p.locator("h2")).toContainText("periksa lagi");
  await p.getByText("Tantangan tambahan").click();
  await fill("270000");
  await choice(2);
  await next();
  await p.reload();
  await expect(p.locator("details .notice")).toContainText("Tepat!");
  await expect(p.locator("h2")).toContainText("periksa lagi");
});
