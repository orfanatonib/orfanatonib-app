import type { Page } from "@playwright/test";
import { API_URL, APP_URL } from "../../../playwright.live.config";
import { authHeaders, expect, loginAs, test } from "../support/live";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { queryOne, closeDb } from "../support/db";
import { readFlagFromDb, setFlag } from "../app-shell/support";

test("quatro sessões abertas acompanham o público e a ativação de eventos", async ({
  browser,
  request,
}) => {
  const key = "events_section";
  const original = await readFlagFromDb(key);
  const flag = await queryOne<{ id: string }>(
    "SELECT id FROM feature_flags WHERE `key`=?",
    [key],
  );
  if (!flag) throw new Error("Eventos ausentes do catálogo");
  const admin = (await loginAs(request, "admin")).accessToken;
  const contexts = await Promise.all(
    Array.from({ length: 4 }, () =>
      browser.newContext({
        baseURL: APP_URL,
        viewport: { width: 1440, height: 900 },
      }),
    ),
  );
  const pages = await Promise.all(contexts.map((c) => c.newPage()));
  const [manager, leader, member, guest] = pages;
  const menu = (p: Page) =>
    p.getByRole("banner").getByRole("button", { name: "Eventos", exact: true });
  const tokens = new Map<Page, string>();
  try {
    await setFlag(request, admin, key, { enabled: true, targetRoles: [] });
    for (const [i, role] of (
      ["admin", "leader", "member"] as const
    ).entries()) {
      const p = pages[i];
      await p.goto("/login");
      await p.getByTestId("login-email").fill(LIVE_ACCOUNTS[role].email);
      await p.getByTestId("login-password").fill(LIVE_ACCOUNTS[role].password);
      const result = p.waitForResponse(
        (r) =>
          r.request().method() === "POST" && r.url().endsWith("/auth/login"),
      );
      await p.getByTestId("login-submit").click();
      const res = await result;
      expect(res.ok()).toBe(true);
      tokens.set(
        p,
        ((await res.json()) as { accessToken: string }).accessToken,
      );
      await expect(p).not.toHaveURL(/\/login/);
    }
    const readers = [leader, member, guest];
    await Promise.all(
      readers.map(async (p) => {
        await p.goto("/eventos");
        await expect(menu(p)).toBeVisible();
      }),
    );
    await manager.goto("/adm/feature-flags");
    const id = (k: string) => manager.getByTestId("feature-flags-" + k);
    await id("search").fill(key);
    const toggle = id("card-toggle-" + flag.id);
    const verify = async (visible: Page[]) => {
      for (const p of readers) {
        const token = tokens.get(p);
        const res = await request.get(API_URL + "/events", {
          headers: token ? authHeaders(token) : {},
        });
        const allowed = visible.includes(p);
        expect(res.status()).toBe(allowed ? 200 : 403);
        if (!allowed) expect(await res.text()).toContain("FEATURE_DISABLED");
      }
      await Promise.all(
        readers.map(async (p) => {
          if (visible.includes(p)) await expect(menu(p)).toBeVisible();
          else {
            await expect(menu(p)).toHaveCount(0);
            await expect(p).not.toHaveURL(/\/eventos$/);
          }
        }),
      );
    };
    const audience = async (value: string) => {
      await id("card-edit-" + flag.id).click();
      await id("form-audience-" + value).click();
      await id("form-submit").click();
      await expect(id("form-dialog")).toBeHidden();
    };
    await audience("leader");
    await expect
      .poll(() => readFlagFromDb(key))
      .toEqual({ enabled: true, targetRoles: ["leader"] });
    await verify([leader]);
    await toggle.click();
    await expect
      .poll(() => readFlagFromDb(key))
      .toEqual({ enabled: false, targetRoles: ["leader"] });
    await verify([]);
    await toggle.click();
    await expect
      .poll(() => readFlagFromDb(key))
      .toEqual({ enabled: true, targetRoles: ["leader"] });
    await verify([leader]);
    await audience("everyone");
    await expect
      .poll(() => readFlagFromDb(key))
      .toEqual({ enabled: true, targetRoles: [] });
    await verify(readers);
    for (const p of readers) {
      await menu(p).click();
      await expect(p).toHaveURL(/\/eventos$/);
    }
  } finally {
    try {
      await setFlag(request, admin, key, original);
      expect(await readFlagFromDb(key)).toEqual(original);
    } finally {
      await Promise.all(contexts.map((c) => c.close()));
      await closeDb();
    }
  }
});
