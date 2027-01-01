import { test, expect, Page } from "@playwright/test";
import {
  acceptGenerated,
  arithmeticOk,
  chunkMaterial,
  cleanItem,
  sameAnswer,
  spread,
} from "../app/quiz";

const bag =
  "Tas seharga Rp200.000 didiskon 20 persen. Diskon kedua 10 persen dihitung dari harga setelah diskon pertama.";
const question = {
  type: "choice",
  source: "Diskon kedua 10 persen dihitung dari harga setelah diskon pertama.",
  prompt: "Berapa harga akhir tas?",
  explanation:
    "1. 20% × Rp200.000 = Rp40.000\n2. Rp200.000 - Rp40.000 = Rp160.000\n3. 10% × Rp160.000 = Rp16.000\n4. Rp160.000 - Rp16.000 = Rp144.000",
  mistake: "Menjumlahkan 20% dan 10% menjadi 30%.",
  options: ["Rp144.000", "Rp140.000", "Rp160.000", "Rp170.000"],
  answer: "Rp144.000",
};

test("simple arithmetic is recomputed without eval", () => {
  for (const ok of [
    question.explanation,
    "20 persen dari Rp200.000 = Rp40.000",
    "Rp200.000 - 20% = Rp160.000",
    "100% - 20% = 80%",
    "Langkah 1: 1,5 × 4 = 6",
    "1.125 x 2 = 2.25",
    "5 cm × 4 cm = 20 cm²",
    "10 : 4 = 2,5",
    "2 + 3 × 4 = 14",
    "10 / 3 = 3,33",
    "1 km + 500 m = 1500 m",
    "(2 + 3) × 4 = 20",
    "20/100 × 200.000 = 40.000",
    "x = 5",
  ])
    expect(arithmeticOk(ok), ok).toBe(true);
  for (const bad of [
    "Rp160.000 - Rp16.000 = Rp140.000",
    "20% × Rp200.000 = Rp20.000",
    "10 : 4 = 2",
    "2 + 3 × 4 = 20",
    "- 7 × 8 = 54",
  ])
    expect(arithmeticOk(bad), bad).toBe(false);
});
test("generated questions need evidence and one valid key", () => {
  const check = (change: object, others: string[] = []) =>
    acceptGenerated({ ...question, ...change }, bag, "choice", others);
  expect(check({})).toMatchObject({ answer: "Rp144.000" });
  expect(check({})).not.toHaveProperty("mistake");
  expect(check({ source: "Diskon  kedua\n10 persen" })).toMatchObject({
    source: "Diskon kedua 10 persen",
  });
  expect(check({ source: "Diskon ketiga 5 persen." })).toBe("quote");
  expect(check({ explanation: " " })).toBe("explanation");
  expect(check({ answer: "Rp1" })).toBe("format");
  expect(check({ type: "short" })).toBe("kind");
  expect(check({}, ["Berapa harga akhir tas"])).toBe("duplicate");
  expect(check({ explanation: "3 × 3 = 6" })).toBe("arithmetic");
  expect(check({ options: ["Rp144.000", "a", "b", "Semua benar"] })).toBe(
    "ambiguous",
  );
  expect(cleanItem("x")).toBeNull();
  expect(sameAnswer("Rp144.000", "144,000")).toBe(true);
  expect(sameAnswer("1,5", "15")).toBe(false);
});
test("long notes cover beginning, middle and end", () => {
  const notes = Array.from(
      { length: 30 },
      (_, i) => `P${i} ${"kata ".repeat(20)}`,
    ),
    chunks = chunkMaterial(notes.join("\n\n"), 400),
    picked = spread(chunks, 3);
  expect(chunks.every((c) => c.length <= 400)).toBe(true);
  expect(picked[0]).toContain("P0 ");
  expect(picked[1]).toMatch(/P1[3-6] /);
  expect(picked[2]).toContain("P29 ");
});

// MOCK: replaces WebGPU detection and the worker. No model runs in these tests.
async function mockAi(page: Page, replies: unknown[], slow = false) {
  await page.addInitScript(
    ({ replies, slow }) => {
      Object.defineProperty(navigator, "gpu", {
        value: {
          requestAdapter: async () => ({
            features: new Set(["shader-f16"]),
            limits: {
              maxBufferSize: 2 ** 31,
              maxStorageBufferBindingSize: 2 ** 31,
              maxComputeWorkgroupStorageSize: 2 ** 15,
              maxStorageBuffersPerShaderStage: 10,
            },
          }),
        },
      });
      Object.defineProperty(navigator, "deviceMemory", { value: 8 });
      navigator.storage.estimate = async () => ({ quota: 1e11, usage: 0 });
      const log = { workers: 0, loads: 0, stopped: 0, requests: [] };
      Object.assign(window, { aiLog: log });
      window.Worker = class {
        onmessage: (e: object) => void;
        constructor() {
          log.workers++;
        }
        terminate() {
          log.stopped++;
        }
        postMessage(m) {
          const say = (data: object) => this.onmessage({ data });
          if (m.type === "load") {
            log.loads++;
            setTimeout(() => say({ id: m.id, progress: 0.4 }), 10);
            if (!slow) setTimeout(() => say({ id: m.id, done: {} }), 30);
          }
          if (m.type === "generate") {
            log.requests.push(m);
            const next = replies.shift();
            setTimeout(
              () =>
                say(
                  next === "lost"
                    ? { id: m.id, error: "Device was lost" }
                    : {
                        id: m.id,
                        done: {
                          text:
                            typeof next === "string"
                              ? next
                              : JSON.stringify({ questions: next || [] }),
                        },
                      },
                ),
              30,
            );
          }
        }
      } as unknown as typeof Worker;
    },
    { replies, slow },
  );
}
const log = (page: Page) => page.evaluate(() => (window as any).aiLog);
async function signUp(page: Page, role: string, path = "/id/school/") {
  await page.goto(path);
  await page
    .locator("[name=name]")
    .fill(role + Math.random().toString(36).slice(2, 10));
  await page.locator("[name=password]").fill("rahasia-uji");
  await page.locator("[name=role]").selectOption(role);
  await page.locator("button[value=register]").click();
  await expect(page.locator("textarea[name=text]")).toBeVisible();
}
async function useAi(page: Page, text = bag) {
  await page.locator("textarea[name=text]").fill(text);
  await page.getByRole("radio", { name: "AI lokal" }).check();
  await page.getByLabel("Saya setuju mengunduh").check();
  await page.getByRole("button", { name: "Unduh dan buat soal" }).click();
}

test("without WebGPU the quick mode still works", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "gpu", { value: undefined }),
  );
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await signUp(page, "student");
  await page.locator("textarea[name=text]").fill(bag);
  await page.getByRole("radio", { name: "AI lokal" }).check();
  await expect(page.locator(".school [role=alert]")).toContainText("WebGPU");
  await page.getByRole("button", { name: "Pakai mode cepat" }).click();
  await expect(page.getByText("Dibuat mode cepat")).toHaveCount(2);
  await expect(page.getByText("Dibuat AI lokal")).toHaveCount(0);
  await page.getByRole("button", { name: "Kembali ke materi" }).click();
  await expect(page.locator("textarea[name=text]")).toHaveValue(bag);
  expect(
    requests.filter((u) => /huggingface|githubusercontent/.test(u)),
  ).toEqual([]);
});
test("MOCK AI: cancelling keeps the notes and allows a retry", async ({
  page,
}) => {
  await mockAi(page, [], true);
  await signUp(page, "student");
  await page.locator("textarea[name=text]").fill(bag);
  expect((await log(page)).workers).toBe(0);
  await page.getByRole("radio", { name: "AI lokal" }).check();
  expect((await log(page)).workers).toBe(0);
  await useAi(page);
  await expect(page.getByText("Menyiapkan model · 40%")).toBeVisible();
  await page.getByRole("button", { name: "Batalkan" }).click();
  await expect(page.locator(".school [role=alert]")).toContainText(
    "dibatalkan",
  );
  await expect(page.locator("textarea[name=text]")).toHaveValue(bag);
  expect(await log(page)).toMatchObject({ workers: 1, stopped: 1 });
  await page.getByRole("button", { name: "Coba lagi" }).click();
  await expect(page.getByText("Menyiapkan model · 40%")).toBeVisible();
  expect((await log(page)).workers).toBe(2);
  await page.getByText("Beranda").or(page.locator(".brand")).first().click();
  await expect.poll(async () => (await log(page)).stopped).toBe(2);
});
test("MOCK AI: bad output is retried once, then quick mode is offered", async ({
  page,
}) => {
  await mockAi(page, ["{broken", [{ ...question, source: "Kutipan palsu." }]]);
  await signUp(page, "student");
  await useAi(page);
  await expect(page.locator(".school [role=alert]")).toBeVisible();
  await expect(page.getByText("kutipan tidak ada di materi (1)")).toBeVisible();
  expect((await log(page)).requests).toHaveLength(2);
  await expect(page.locator("textarea[name=text]")).toHaveValue(bag);
  await page.getByRole("button", { name: "Pakai mode cepat" }).click();
  await expect(page.getByText("Dibuat mode cepat")).toHaveCount(2);
});
test("MOCK AI: teacher reviews, assigns and sees a student's answers", async ({
  page,
  browser,
}) => {
  const second = {
      ...question,
      prompt: "Berapa potongan pada diskon kedua?",
      explanation: "10% × Rp160.000 = Rp16.000",
      options: ["Rp16.000", "Rp20.000", "Rp40.000", "Rp10.000"],
      answer: "Rp16.000",
    },
    third = { ...second, prompt: "Diskon kedua dihitung dari nilai berapa?" };
  await page.setViewportSize({ width: 360, height: 800 });
  await mockAi(page, [[question, second], [third], "lost"]);
  await signUp(page, "teacher");
  await page.locator("[name=title]").fill("7A");
  await page.getByRole("button", { name: "Buat kelas" }).click();
  const code = (await page.getByText(/Kode [0-9a-f]{10}/).textContent()).match(
    /[0-9a-f]{10}/,
  )[0];
  await useAi(page);
  await expect(page.getByText("Dibuat AI lokal")).toHaveCount(2);
  await expect(page.getByText("Materi pendek")).toBeVisible();
  const first = (await log(page)).requests[0];
  expect(first.system).not.toContain("Tas seharga");
  expect(first.request).not.toContain("Tas seharga");
  expect(first.material).toBe(bag);

  // Typing an option that briefly equals the key must not move the key.
  const cards = page.locator("fieldset.proof"),
    wrong = cards.nth(0).locator(".check:has(input[type=radio]:not(:checked))"),
    option = wrong.first().locator("input").nth(1);
  await option.fill("Rp144.000");
  await option.fill("Rp144.500");
  await cards.nth(0).locator("textarea").first().fill("Harga akhir tas itu?");

  await cards.nth(1).getByRole("button", { name: "Buat ulang soal" }).click();
  await expect(cards.nth(1).locator("textarea").first()).toHaveValue(
    third.prompt,
  );
  await expect(cards.nth(0).locator("textarea").first()).toHaveValue(
    "Harga akhir tas itu?",
  );
  expect(await log(page)).toMatchObject({ workers: 1, loads: 1 });
  await cards.nth(1).getByRole("button", { name: "Buat ulang soal" }).click();
  await expect(page.locator(".school [role=alert]")).toContainText("memori");
  await expect(cards.nth(1).locator("textarea").first()).toHaveValue(
    third.prompt,
  );
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.screenshot({
    path: "test-results/school-preview.png",
    fullPage: true,
  });
  await page.locator("[name=title]").fill("Diskon");
  await page.getByRole("button", { name: "Simpan latihan" }).click();
  await expect(page.getByLabel("Saya sudah memeriksa")).toBeVisible();
  await page.getByLabel("Saya sudah memeriksa").check();
  await page.getByRole("button", { name: "Simpan latihan" }).click();
  await page.getByRole("button", { name: "Tugaskan" }).click();
  await expect(page.getByRole("button", { name: "Tugaskan" })).toHaveCount(0);

  const student = await (
    await browser.newContext({ viewport: { width: 360, height: 800 } })
  ).newPage();
  await signUp(student, "student");
  await student.locator("[name=code]").fill(code);
  await student.getByRole("button", { name: "Gabung" }).click();
  await student.getByRole("button", { name: "Diskon →" }).click();
  await student.getByLabel("Rp144.000").check();
  await student.getByLabel("Rp20.000").check();
  await expect(student.getByText("Kunci")).toHaveCount(0);
  await student.getByRole("button", { name: "Kirim jawaban" }).click();
  await expect(student.getByRole("status")).toContainText("1/2");
  await student.reload();
  await student.getByRole("button", { name: "Diskon →" }).click();
  await expect(student.getByRole("status")).toContainText("1/2");
  await expect(student.getByText("✗ Belum tepat")).toBeVisible();
  await expect(student.getByText("= Rp144.000")).toBeVisible();
  await expect(student.getByText("Kesalahan yang mungkin terjadi")).toHaveCount(
    2,
  );
  expect(
    await student.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await student.screenshot({
    path: "test-results/school-review.png",
    fullPage: true,
  });

  await page.getByRole("button", { name: "Diskon →" }).click();
  await page.locator("summary").filter({ hasText: "1/2" }).click();
  await expect(page.locator("details").getByText("Rp20.000")).toHaveCount(2);
});
test("students practise their own quiz without seeing the keys", async ({
  page,
}) => {
  await signUp(page, "student", "/en/school/");
  await page.locator("input[type=file]").setInputFiles({
    name: "ipa.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Fotosintesis adalah proses pembuatan makanan."),
  });
  await expect(page.locator("textarea[name=text]")).toHaveValue(/Fotosintesis/);
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await page.locator("[name=title]").fill("IPA");
  await page.getByLabel("I have checked").check();
  await page.getByRole("button", { name: "Save quiz" }).click();
  await page.getByRole("button", { name: "IPA →" }).click();
  await expect(page.getByText("_____ adalah proses")).toBeVisible();
  await expect(page.locator("form:has([name=answer-0])")).not.toContainText(
    "Fotosintesis",
  );
  await page.locator("[name=answer-0]").fill("fotosintesis");
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByRole("status")).toContainText("1/1");
  await expect(page.getByText("Solution steps").first()).toBeVisible();
});
