import { test, expect } from "@playwright/test";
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
