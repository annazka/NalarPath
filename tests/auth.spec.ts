import { test, expect } from "@playwright/test";
for (const width of [360, 1440])
  test(
    width +
      " Public landing, gated routes, account creation, sign out and return",
    async ({ page: p }) => {
      test.setTimeout(40000);
      await p.setViewportSize({ width, height: 800 });
      await p.goto("/");
      await expect(p).toHaveURL(/\/en\/$/);
      await expect(
        p.locator(".lp-hero .lp-cta").filter({ hasText: "Scan an object" }),
      ).toBeVisible();
      await p.getByRole("link", { name: "ID", exact: true }).click();
      await expect(
        p.locator(".lp-hero .lp-cta").filter({ hasText: "Pindai benda" }),
      ).toBeVisible();
      await expect(p.locator(".scanner,.cards")).toHaveCount(0);
      await p.screenshot({
        path: "test-results/landing" + width + ".png",
        fullPage: true,
      });
      await p.locator(".lp-hero .lp-cta").click();
      await expect(p).toHaveURL(/\/id\/login\/\?next=scan$/);
      expect((await p.request.get("/id/guru/")).status()).toBe(404);
      for (const route of [
        "dashboard",
        "example",
        "demo",
        "practice",
        "school",
        "scan",
      ]) {
        await p.goto("/id/" + route + "/");
        await expect(p).toHaveURL(new RegExp("login/\\?next=" + route));
      }
      const name = "pelajar" + Date.now();
      const auth = async () => {
        await p.fill("[name=name]", name);
        await p.fill("[name=password]", "Testing" + name);
        await p.locator("form button").click();
      };
      await p.getByText("Buat akun", { exact: true }).click();
      await auth();
      await expect(p.locator(".scanner")).toBeVisible();
      await p.getByLabel("Keluar").click();
      await expect(p).toHaveURL(/\/id\/$/);
      expect(
        (
          await p.request.post("/api/school/", { form: { action: "list" } })
        ).status(),
      ).toBe(401);
      await p.getByText("Masuk", { exact: true }).click();
      await p.fill("[name=name]", name);
      await p.fill("[name=password]", "incorrect-password");
      await p.locator("form button").click();
      await expect(p.locator("[role=alert]")).toBeVisible();
      await auth();
      await expect(p.locator(".cards")).toBeVisible();
      await expect(p.locator("nav")).not.toContainText("Guru");
      const click = (name: string) =>
        p.getByRole("button", { name, exact: true }).click();
      const scan = p.locator(".lensIntro .primary");
      await expect(scan).toBeInViewport({ ratio: 1 });
      await scan.click();
      await expect(p.locator(".scanner")).toBeVisible();
      await click("Bandingkan");
      await expect(p.locator(".compare")).not.toHaveCount(0);
      await click("Materiku");
      await p.locator("input[type=file]").setInputFiles({
        name: "notes.txt",
        mimeType: "text/plain",
        buffer: Buffer.from(
          "Tabung adalah bangun ruang dengan dua alas lingkaran.",
        ),
      });
      await click("Buat soal");
      await p.fill("[name=title]", "Geometri");
      await click("Simpan latihan");
      await p.getByText("Geometri", { exact: false }).first().click();
      await click("Kerjakan sendiri");
      await p.fill("[name=answer]", "Tabung");
      await click("Kirim jawaban");
      await expect(p.locator("summary")).toContainText("1/1");
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await click("Pindai");
      await click("Coba contoh");
      await expect(p.locator(".chalk")).toBeVisible();
      await expect(p.locator(".solid canvas")).toBeVisible();
      await click("Lanjut");
      await expect(p.locator(".chalk")).toContainText("2/4");
    },
  );
