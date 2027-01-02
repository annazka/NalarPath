import { test, expect } from "@playwright/test";
test("MathLens cylinder and classroom handoff", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 810 });
  await page.goto("/id/");
  await page.getByText("Coba contoh", { exact: true }).click();
  await expect(page.locator(".scanner .notice")).toContainText("339.29");
  await page.getByText("Coba soal").click();
  await page.getByText("π × r² × h", { exact: true }).click();
  await page.getByLabel("Jawaban", { exact: true }).fill("603,19");
  await page.getByText("Periksa", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Tepat!");
  await page.getByText("Buat latihan di kelas").click();
  await page.fill("[name=name]", "lens" + Date.now());
  await page.fill("[name=password]", "demo" + Date.now());
  await page.getByText("Buat akun").click();
  await expect(page.locator(".proof textarea").last()).toHaveValue("603.19");
});
