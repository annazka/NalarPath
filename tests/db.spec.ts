import { test, expect } from "@playwright/test";
import { docx, pdf } from "./files";
test("Private material and classroom submissions", async ({ playwright }) => {
  const tag = Date.now();
  async function account(role: string) {
    const ctx = await playwright.request.newContext({
      baseURL: "http://127.0.0.1:4182",
    });
    async function api(action: string, values = {}, expected = 200) {
      const res = await ctx.post("/api/school/", {
        form: { action, ...values },
      });
      expect(res.status(), await res.text()).toBe(expected);
      return res.json();
    }
    await api("register", { role, name: role + tag, password: "Test" + tag });
    return api;
  }
  const t = await account("teacher"),
    s = await account("student");
  await t("class", { title: "8C" });
  const cls = (await t("list")).classes[0];
  const items = await t("generate", {
    text: "Fotosintesis adalah proses pembuatan makanan pada tumbuhan.",
  });
  await t("save", { title: "IPA", items: JSON.stringify(items) });
  const id = (await t("list")).quizzes[0].id;
  await t("publish", { id, cid: cls.id });
  await s("open", { id }, 400);
  await s("join", { code: cls.code });
  expect((await s("open", { id }))[0].answer).toBeUndefined();
  await s("submit", { id, answers: '["Fotosintesis"]' });
  expect((await t("list")).results[0].score).toBe(1);
});

const URL = "http://127.0.0.1:4182";
async function member(playwright, role: string) {
  const ctx = await playwright.request.newContext({ baseURL: URL });
  const api = async (action: string, values = {}, expected = 200) => {
    const res = await ctx.post("/api/school/", {
      multipart: { action, ...values },
    });
    expect(res.status(), await res.text()).toBe(expected);
    return res.json();
  };
  const name = role + Math.random().toString(36).slice(2, 12);
  await api("register", { role, name, password: "rahasia-uji" });
  return api;
}
const choice = {
  type: "choice",
  prompt: "Berapa harga akhir tas?",
  options: ["Rp140.000", "Rp144.000", "Rp160.000", "Rp170.000"],
  answer: "Rp144.000",
  explanation: "1. Rp160.000 - Rp16.000 = Rp144.000",
  source: "Diskon kedua 10 persen dihitung dari harga setelah diskon pertama.",
};
const short = {
  type: "short",
  prompt: "Berapa potongan kedua?",
  options: [],
  answer: "Rp16.000",
  explanation: "10% × Rp160.000 = Rp16.000",
  source: choice.source,
};

test("Extracts TXT, DOCX and PDF for signed-in users only", async ({
  playwright,
}) => {
  const api = await member(playwright, "student"),
    file = (name: string, buffer: Buffer) => ({
      file: { name, mimeType: "application/octet-stream", buffer },
    }),
    sentence = "Fotosintesis mengubah air dan karbon dioksida menjadi glukosa.";
  const txt = await api("extract", file("a.txt", Buffer.from(sentence)));
  expect(txt).toEqual({ text: sentence, truncated: false });
  expect((await api("extract", file("a.docx", docx(sentence)))).text).toBe(
    sentence,
  );
  expect((await api("extract", file("a.pdf", pdf(sentence)))).text).toBe(
    sentence,
  );
  const scan = await api("extract", file("scan.pdf", pdf("")), 400);
  expect(scan.error).toContain("OCR");
  const long = await api(
    "extract",
    file("b.txt", Buffer.from("kata ".repeat(20000))),
  );
  expect(long.text.length).toBeLessThanOrEqual(60000);
  expect(long.truncated).toBe(true);
  await api("extract", file("c.txt", Buffer.alloc(3000001, 97)), 400);
  await api("extract", file("d.exe", Buffer.from(sentence)), 400);
  const guest = await playwright.request.newContext({ baseURL: URL });
  const denied = await guest.post("/api/school/", {
    multipart: { action: "extract", ...file("a.txt", Buffer.from(sentence)) },
  });
  expect(denied.status()).toBe(401);
  expect(await denied.text()).not.toContain("Fotosintesis");
});

test("Keys stay on the server until submission", async ({ playwright }) => {
  const teacher = await member(playwright, "teacher"),
    student = await member(playwright, "student"),
    outsider = await member(playwright, "student"),
    rival = await member(playwright, "teacher");
  await teacher("class", { title: "7A" });
  await rival("class", { title: "7B" });
  const cls = (await teacher("list")).classes[0],
    other = (await rival("list")).classes[0];
  await teacher("save", {
    title: "Diskon",
    items: JSON.stringify([{ ...choice, correct: 1, html: "<b>" }, short]),
  });
  const id = (await teacher("list")).quizzes[0].id;
  // Unknown fields are dropped and the owner can practise without keys.
  expect(await teacher("open", { id })).toEqual([choice, short]);
  const hidden = [choice, short].map(({ type, prompt, options }) => ({
    type,
    prompt,
    options,
  }));
  expect(await teacher("open", { id, take: 1 })).toEqual(hidden);

  await student("join", { code: cls.code });
  await outsider("join", { code: other.code });
  await rival("publish", { id, cid: other.id }, 400);
  await teacher("publish", { id, cid: other.id }, 400);
  await student("open", { id }, 400);
  await teacher("publish", { id, cid: cls.id });
  expect(await student("open", { id })).toEqual(hidden);
  const list = JSON.stringify(await student("list"));
  expect(list).not.toContain("Rp144.000");
  expect(list).not.toContain(cls.code);

  const answers = JSON.stringify(["Rp144.000", "16000"]);
  for (const api of [outsider, rival]) {
    await api("open", { id }, 400);
    await api("submit", { id, answers }, 400);
    expect((await api("list")).quizzes).toEqual([]);
  }
  await student("submit", { id, answers: '["Rp999","16000"]' }, 400);
  await student("submit", { id, answers: '["Rp144.000"]' }, 400);
  await student("submit", {
    id,
    answers: '["Rp140.000","16000"]',
    score: 2,
  });
  await student("submit", { id, answers, score: 2 });
  for (const api of [student, teacher]) {
    const { results } = await api("list");
    expect(results).toHaveLength(1);
    expect(results[0].score).toBe(1);
    expect(JSON.parse(results[0].answers)[0]).toBe("Rp140.000");
  }
  expect(await student("open", { id })).toEqual([choice, short]);
});

test("Old quizzes open and invalid ones are rejected", async ({
  playwright,
}) => {
  const api = await member(playwright, "student"),
    old = { prompt: "_____ adalah ibu kota.", answer: "Jakarta", source: "S." };
  await api("save", { title: "Lama", items: JSON.stringify([old]) });
  const id = (await api("list")).quizzes[0].id;
  expect(await api("open", { id, take: 1 })).toEqual([
    { type: "short", prompt: old.prompt, options: [] },
  ]);
  await api("submit", { id, answers: '[" jakarta "]' });
  expect((await api("open", { id }))[0]).toMatchObject({
    ...old,
    explanation: "",
  });
  expect((await api("list")).results[0].score).toBe(1);
  for (const bad of [
    [],
    Array(11).fill(short),
    [short, short],
    [null],
    [{ ...short, type: "essay" }],
    [{ ...choice, answer: "Rp1" }],
    [{ ...choice, options: choice.options.slice(1) }],
    [{ ...choice, options: ["Rp144.000", "144000", "a", "b"] }],
    [{ ...short, explanation: "x".repeat(1501) }],
    [{ ...short, prompt: "x".repeat(501) }],
    [{ ...short, source: " " }],
  ])
    await api("save", { title: "Buruk", items: JSON.stringify(bad) }, 400);
  await api("generate", { text: "Air adalah zat.", count: 11 }, 400);
  expect((await api("list")).quizzes).toHaveLength(1);
});
