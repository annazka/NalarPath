import { test, expect } from "@playwright/test";
import { test as student } from "./student";

for (const [lang, start, learner, practice] of [
  ["id", "Pindai benda", "Siswa B", "Menghitung sepersepuluh"],
  ["en", "Scan an object", "Student B", "Calculating one tenth"],
])
  test("landing shows off every feature · " + lang, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/" + lang + "/");
    await expect(page).toHaveTitle(/^NalarPath/);
    await expect(page.locator("body")).not.toContainText("MathLens");
    await expect(page.getByRole("link", { name: start })).toHaveAttribute(
      "href",
      "/" + lang + "/login/?next=scan",
    );
    const hero = page.locator(".lp-hero");
    await hero.locator(".lp-ghost").click();
    await expect(hero.locator(".solid canvas")).toBeVisible();
    await hero.locator(".lp-steps button").last().click();
    await expect(hero.locator(".lp-formula")).toContainText("339.29");
    await hero.locator(".lp-ghost").click();
    for (const id of ["video", "fitur", "contoh", "faq"])
      await expect(page.locator("#" + id)).toBeAttached();

    const map = page.locator(".map");
    await map.getByRole("button", { name: learner }).click();
    await expect(map).toHaveAttribute("data-focus", "b");
    await expect(map.locator(".map-story b")).toHaveText(practice);

    const stories = page.locator("#contoh .lp-learners");
    await stories.getByRole("button", { name: learner }).click();
    await expect(stories.locator(".bar i")).toHaveCount(10);

    const model = page.locator(".lp-model");
    await model.scrollIntoViewIfNeeded();
    await expect(model.locator(".solid canvas")).toBeVisible();

    const video = page.locator("video");
    const files = await video.evaluate((v: HTMLVideoElement) => [
      v.getAttribute("poster"),
      ...Array.from(v.querySelectorAll("source"), (s) => s.getAttribute("src")),
    ]);
    expect(files).toHaveLength(3);
    for (const file of files)
      expect((await page.request.get(file)).ok(), file).toBe(true);

    const question = page.locator("#faq details").first();
    await question.locator("summary").click();
    await expect(question).toHaveAttribute("open", "");
    expect(errors).toEqual([]);
  });

test("landing fits phones and desktops", async ({ page }) => {
  await page.goto("/id/");
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(
      page.locator(width < 820 ? ".map-narrow" : ".map-wide"),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
});

for (const motion of ["no-preference", "reduce"] as const)
  test("feature video with motion " + motion, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/id/");
    const video = page.locator("video");
    await video.scrollIntoViewIfNeeded();
    const paused = () => video.evaluate((v: HTMLVideoElement) => v.paused);
    if (motion === "reduce") {
      await page.waitForTimeout(1000);
      expect(await paused()).toBe(true);
    } else await expect.poll(paused).toBe(false);
  });

student("dashboard resumes the route in progress", async ({ page }) => {
  const api = (form: Record<string, string>) =>
    page.request.post("/api/school/", { form });
  const items = await (
    await api({
      action: "generate",
      text: "Fotosintesis adalah proses pembuatan makanan pada tumbuhan.",
    })
  ).json();
  await api({ action: "save", title: "IPA", items: JSON.stringify(items) });

  await page.goto("/id/practice/");
  await page.locator(".field input").fill("140000");
  await page.locator("button[type=submit]").click();
  await page.goto("/id/dashboard/");

  await expect(page.locator(".dash-activity div").first()).toContainText("1");
  const resume = page.locator(".resume");
  await expect(resume).toContainText("Diskon bertingkat · Cara berpikir");
  await expect(resume.locator("[aria-current=step]")).toHaveText(
    "Cara berpikir",
  );
  await resume.getByRole("button", { name: "Lanjutkan" }).click();
  await expect(page).toHaveURL(/\/id\/practice\/$/);
  await expect(page.locator(".panel [aria-current=step]")).toHaveText(
    "Cara berpikir",
  );
});
for (const lang of ["id", "en"])
  test(
    "Hero actions and sample label stay clear · " + lang,
    async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/" + lang + "/");
      await page.evaluate(() => document.fonts.ready);
      for (const width of [
        320, 360, 390, 420, 600, 768, 820, 821, 1024, 1440,
      ]) {
        const height = width <= 390 ? 640 : 800;
        await page.setViewportSize({ width, height });
        for (const selector of [
          ".lp-hero .lp-cta",
          ".lp-hero .lp-ghost",
          ".lp-account",
        ]) {
          const rect = await page.locator(selector).boundingBox();
          expect(rect.x, selector + " at " + width).toBeGreaterThanOrEqual(0);
          expect(
            rect.x + rect.width,
            selector + " at " + width,
          ).toBeLessThanOrEqual(width);
          expect(rect.y + rect.height).toBeLessThanOrEqual(height);
        }
        const badge = await page.locator(".map-sample").boundingBox();
        const label = await page
          .locator(".map-canvas svg:visible text.big")
          .last()
          .boundingBox();
        expect(
          badge.y + badge.height <= label.y || badge.x >= label.x + label.width,
          "sample overlap " + width,
        ).toBe(true);
      }
    },
  );
