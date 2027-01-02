import { test as base, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
export { expect };
export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    if (new URL(baseURL).hostname !== "127.0.0.1")
      throw Error("Use local test accounts only");
    const res = await page.request.post("/api/school/", {
      form: {
        action: "register",
        name: "p" + randomUUID().slice(0, 8),
        password: randomUUID(),
      },
    });
    expect(res.ok(), await res.text()).toBe(true);
    await use(page);
  },
});
