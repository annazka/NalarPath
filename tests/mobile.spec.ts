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
test("An uncategorized ring keeps its opening and supports touch editing", async ({
  page,
}) => {
  test.setTimeout(45000);
  await page.goto("/id/scan/");
  const data = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 320;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 320, 320);
    ctx.fillStyle = "#1946a3";
    ctx.arc(160, 160, 130, 0, Math.PI * 2);
    ctx.arc(160, 160, 65, 0, Math.PI * 2);
    ctx.fill("evenodd");
    return canvas.toDataURL().split(",")[1];
  });
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "ring.png",
      mimeType: "image/png",
      buffer: Buffer.from(data, "base64"),
    });
  await expect(page.locator(".solid canvas")).toBeVisible({ timeout: 30000 });
  await page.getByText("Perbaiki siluet").tap();
  const editor = page.locator("dialog canvas");
  const color = () =>
    editor.evaluate(
      (el: HTMLCanvasElement) =>
        el.getContext("2d").getImageData(160, 160, 1, 1).data[0],
    );
  expect(await color()).toBeLessThan(100);
  await page.getByText("Tambah", { exact: true }).tap();
  await editor.tap();
  expect(await color()).toBeGreaterThan(200);
  await page.getByText("Urungkan").tap();
  expect(await color()).toBeLessThan(100);
  await page.getByText("Buat ulang 3D").tap();
  await expect(page.locator(".solid canvas")).toBeVisible();
});
