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
  await page.locator("input[type=file]").setInputFiles({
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

test("Four and eight views, retakes and model-linked lessons on touch screens", async ({
  page,
}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/id/scan/");
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("Pindai 360°");
  const take = async (i: number) => {
    const data = await page.evaluate((i) => {
      const c = document.createElement("canvas");
      c.width = c.height = 320;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 320, 320);
      ctx.fillStyle = ["#ab1515", "#11682a", "#1529af", "#ac590e"][i % 4];
      const w = i >= 4 ? 204 : i % 2 ? 100 : 190;
      ctx.fillRect(160 - w / 2, 40, w, 240);
      return c.toDataURL().split(",")[1];
    }, i);
    await page.locator("input[type=file]").setInputFiles({
      name: "view.png",
      mimeType: "image/png",
      buffer: Buffer.from(data, "base64"),
    });
    await expect(page.locator(".angles img")).toHaveCount(i + 1, {
      timeout: 25000,
    });
  };
  for (let i = 0; i < 4; i++) await take(i);
  const canvas = page.locator(".solid canvas");
  await expect(canvas).toBeVisible({ timeout: 10000 });
  await expect(page.locator(".scanner [role=alert]")).toHaveCount(0);
  await tap("Ulangi Kanan");
  await expect(page.locator(".angles b")).toContainText("90°");
  await page.locator("input[type=file]").setInputFiles({
    name: "bad.png",
    mimeType: "image/png",
    buffer: Buffer.from("bad"),
  });
  await expect(page.locator(".scanner [role=alert]")).toBeVisible();
  await take(3);
  await expect(canvas).toBeVisible({ timeout: 25000 });
  await tap("+ Tambah 4 sudut diagonal");
  for (let i = 4; i < 8; i++) await take(i);
  await expect(canvas).toBeVisible();
  await expect(page.locator(".scanner [role=alert]")).toHaveCount(0);
  const ruler = page.locator(".measure text");
  await expect(ruler).toHaveText("p = 8 cm");
  await tap("Lanjut");
  await expect(ruler).toHaveText(/^l = /);
  await tap("Tabung");
  await expect(ruler).toHaveText("d = 6 cm");
  await tap("Lanjut");
  await expect(ruler).toHaveText("r = 3 cm");
  await page.locator(".scanner input[type=range]").nth(1).fill("4");
  await expect(ruler).toHaveText("r = 4 cm");
  await tap("Lanjut");
  await expect(ruler).toHaveText(/^h = /);
  await expect(page.locator(".lesson")).toContainText("cm³");
  for (const topic of ["Bola", "Lingkaran"]) {
    await tap(topic);
    await tap("Lanjut");
    await tap("Lanjut");
    await expect(page.locator(".lesson")).toContainText(
      topic === "Bola" ? "cm³" : "cm²",
    );
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  expect(errors).toEqual([]);
});

test("Guided mobile camera uses all four views and releases the video tracks", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.addInitScript(() => {
    let i = 0;
    const tracks: MediaStreamTrack[] = [];
    navigator.mediaDevices.getUserMedia = async () => {
      const c = document.createElement("canvas");
      c.width = c.height = 320;
      const stream = c.captureStream(12);
      tracks.push(...stream.getTracks());
      const ctx = c.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, 320, 320);
      ctx.fillStyle = ["#bf2421", "#166a24", "#0c24ae", "#167777"][i++];
      ctx.fillRect(55, 40, 210, 240);
      (
        stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack
      ).requestFrame();
      return stream;
    };
    Object.assign(window, { tracks });
  });
  await page.goto("/en/scan/");
  const tap = (name: string) =>
    page.getByRole("button", { name, exact: true }).tap();
  await tap("Scan 360°");
  for (const [i, side] of ["Front", "Right", "Back", "Left"].entries()) {
    await tap("Open camera");
    await expect(page.locator(".aim")).toContainText(side);
    await tap("Capture");
    await expect(page.locator(".angles img")).toHaveCount(i + 1, {
      timeout: 20000,
    });
  }
  await expect(page.locator(".solid canvas")).toBeVisible();
  expect(
    await page.evaluate(() =>
      (window as Window & { tracks?: MediaStreamTrack[] }).tracks.every(
        (track) => track.readyState === "ended",
      ),
    ),
  ).toBe(true);
  await tap("Retake Front");
  await tap("Edit saved outline");
  await expect(page.locator("dialog canvas")).toBeVisible();
  await page.locator("dialog button.primary").tap();
  await expect(page.locator(".solid canvas")).toBeVisible();
  await tap("Try a question");
  await expect(page.locator(".lesson")).toHaveCount(0);
  await expect(page.locator(".measure")).toBeHidden();
});
