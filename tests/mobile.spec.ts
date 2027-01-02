import { test, expect } from "@playwright/test";
test.use({
  isMobile: true,
  hasTouch: true,
  viewport: { width: 360, height: 800 },
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--enable-unsafe-swiftshader",
    ],
  },
});
test("Mobile camera, manual shape and touch controls", async ({ page }) => {
  await page.goto("/id/scan/");
  const tap = async (name: string) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("Buka kamera");
  await tap("Ambil foto");
  await tap("Tabung");
  const canvas = page.locator(".solid canvas");
  await expect(canvas).toBeVisible({ timeout: 10000 });
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  const cx = box.x + box.width / 2,
    cy = box.y + box.height / 2;
  const cdp = await page.context().newCDPSession(page);
  const touch = async (
    type: "touchStart" | "touchEnd" | "touchMove",
    xs: number[],
  ) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: xs.map((x, id) => ({ x: cx + x, y: cy, id })),
    });
  const before = await canvas.screenshot();
  await touch("touchStart", [0]);
  await touch("touchMove", [60]);
  await touch("touchEnd", []);
  const rotated = await canvas.screenshot();
  expect(rotated.equals(before)).toBe(false);
  await touch("touchStart", [-25, 25]);
  await touch("touchMove", [-45, 45]);
  await touch("touchEnd", []);
  expect((await canvas.screenshot()).equals(rotated)).toBe(false);
  await tap("Kerangka");
  await tap("Atur ulang");
  await tap("Coba soal");
  await expect(canvas).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
});
test("Mobile permission denied still offers upload", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await page.goto("/id/scan/");
  await page.getByText("Buka kamera").tap();
  await expect(page.locator(".scanner [role=alert]")).toBeVisible();
  await expect(page.getByText("Unggah foto", { exact: true })).toBeVisible();
});
