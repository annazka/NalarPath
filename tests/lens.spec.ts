import { test, expect } from "./student";
test("MathLens cylinder and personal quiz handoff", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 810 });
  await page.goto("/id/dashboard/");
  await page.getByText("Coba contoh", { exact: true }).click();
  await expect(page.locator(".chalk")).toContainText("Papan tulis");
  await page.getByText("Lihat langkah ↓").click();
  await expect(page.locator(".chalk")).toBeInViewport();
  await page.locator(".subject select").selectOption("-2");
  await expect(page.locator(".scanner .notice")).toContainText("339.29");
  await page.getByText("Coba soal").click();
  await page.getByText("π × r² × h", { exact: true }).click();
  await page.getByLabel("Jawaban", { exact: true }).fill("603,19");
  await page.getByText("Periksa", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Tepat!");
  await page.getByText("Simpan ke Materiku").click();
  await expect(page.locator(".proof textarea").last()).toHaveValue("603.19");
});
