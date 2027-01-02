import { test, expect } from "@playwright/test";
test("Private student materials and role restrictions", async ({
  playwright,
}) => {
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
    await api("register", {
      role: "student",
      name: role + tag,
      password: "Test" + tag,
    });
    return api;
  }
  const t = await account("teacher"),
    s = await account("student");
  await t(
    "register",
    { role: "teacher", name: "forbidden" + tag, password: "Test" + tag },
    400,
  );
  for (const action of ["class", "join", "publish"]) await t(action, {}, 400);
  const items = await t("generate", {
    text: "Fotosintesis adalah proses pembuatan makanan pada tumbuhan.",
  });
  await t("save", { title: "IPA", items: JSON.stringify(items) });
  const id = (await t("list")).quizzes[0].id;
  await s("open", { id }, 400);
  await s("submit", { id, answers: '["Fotosintesis"]' }, 400);
  await t("submit", { id, answers: '["Fotosintesis"]' });
  expect((await s("list")).results).toEqual([]);
  expect((await t("list")).results[0].score).toBe(1);
});
