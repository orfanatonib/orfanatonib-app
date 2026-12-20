import type { Page } from "@playwright/test";
import { test, expect } from "../support/live";
import { asUser } from "../support/as-user";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { queryOne, closeDb } from "../support/db";

async function capture(p: Page, name: string, role: string, fullPage = false) {
  const width = p.viewportSize()?.width;
  const mode = width === 375 ? "mobile-375x812" : "desktop-1440x900";
  await expect(
    p.locator(".MuiSkeleton-root:visible,.MuiCircularProgress-root:visible"),
  ).toHaveCount(0);
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      [...document.images]
        .filter((i) => i.complete || i.loading !== "lazy")
        .map((i) => i.decode()),
    );
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    );
  });
  await p.screenshot({
    path:
      "../doc/e2e-campaign/governanca-plataforma/screenshots/" +
      name +
      "__" +
      role +
      "__" +
      mode +
      ".png",
    fullPage,
    animations: "disabled",
    scale: "css",
  });
  expect
    .soft(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      name,
    )
    .toBeLessThanOrEqual(0);
}

test.afterAll(async () => {
  await closeDb();
});
test("@responsive casca pública", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("footer")).toBeAttached();
  await capture(page, "home", "anonimo", true);
  await page.goto("/sobre");
  await expect(
    page.getByText("Quem Somos", { exact: true }).first(),
  ).toBeVisible();
  await capture(page, "sobre", "anonimo", true);
  await page.goto("/governanca-pagina-inexistente");
  await expect(page.getByTestId("not-found-page")).toBeVisible();
  await capture(page, "404", "anonimo", true);
});

for (const role of ["admin", "leader", "member"] as const) {
  test("@responsive painel " + role, async ({ browser, page }) => {
    const actor = LIVE_ACCOUNTS[role];
    await asUser(
      browser,
      page,
      actor.email,
      async (p) => {
        const id = (key: string) => p.getByTestId(key);
        await p.goto("/adm");
        if (role === "member") {
          await expect(p).not.toHaveURL(/\/adm\/?$/);
          await expect(id("admin-dashboard")).toHaveCount(0);
          return;
        }
        await expect(id("admin-dashboard")).toBeVisible();
        await capture(p, "painel", role);
        if (await id("admin-sidebar-open").isVisible())
          await id("admin-sidebar-open").click();
        await expect(id("admin-sidebar")).toBeVisible();
        await capture(p, "menu", role);
        if (await id("admin-sidebar-collapse").isVisible()) {
          await id("admin-sidebar-collapse").click();
          await capture(p, "menu-recolhido", role);
        }
      },
      actor.password,
    );
  });
}

for (const area of ["flags", "provedores", "registros"] as const) {
  test("@responsive governança " + area, async ({ browser, page }) => {
    await asUser(
      browser,
      page,
      LIVE_ACCOUNTS.admin.email,
      async (p) => {
        const id = (key: string) => p.getByTestId(key);
        if (area === "flags") {
          await p.goto("/adm/feature-flags");
          await expect(id("feature-flags-list")).toBeVisible();
          await capture(p, "flags", "admin");
          const flag = await queryOne<{ id: string }>(
            "SELECT id FROM feature_flags WHERE `key`=?",
            ["shelter_schedule"],
          );
          if (!flag) throw new Error("Flag de agendamento ausente");
          await id("feature-flags-search").fill("shelter_schedule");
          const edit = id("feature-flags-card-edit-" + flag.id);
          await id("feature-flags-card-" + flag.id).evaluate((e) =>
            e.scrollIntoView({ block: "center" }),
          );
          await capture(p, "flag-selecionada", "admin");
          const title = id("feature-flags-card-" + flag.id).getByRole(
            "heading",
          );
          expect(
            await title.evaluate((e) => e.scrollWidth <= e.clientWidth),
          ).toBe(true);
          const toggle = id("feature-flags-card-toggle-" + flag.id).locator(
            "input",
          );
          const box = await toggle.boundingBox();
          expect.soft(box?.height).toBeGreaterThanOrEqual(44);
          expect.soft(box?.width).toBeGreaterThanOrEqual(44);
          await edit.click();
          await expect(id("feature-flags-form-dialog")).toBeVisible();
          const chips = p.getByTestId(/^feature-flags-form-audience-/);
          await expect(chips.first()).toBeVisible();
          await chips.first().scrollIntoViewIfNeeded();
          await capture(p, "publicos", "admin");
          for (const chip of await chips.all()) {
            const target = await chip.boundingBox();
            expect.soft(target?.height).toBeGreaterThanOrEqual(44);
            expect.soft(target?.width).toBeGreaterThanOrEqual(44);
          }
        } else if (area === "provedores") {
          for (const path of [
            "/adm/provedores-ia",
            "/adm/estudio/provedores-ia",
            "/adm/estudio/config",
          ]) {
            await p.goto(path);
            await expect(p).toHaveURL(/\/adm\/config-provedores-ia$/);
          }
          await expect(id("ai-providers-diagnostics")).toBeVisible();
          await capture(p, "provedores", "admin", true);
          await id("ai-providers-health-button").click();
          await expect(id("ai-providers-health-result")).toBeVisible();
          await capture(p, "diagnostico", "admin");
        } else {
          await p.goto("/adm/observabilidade-auditoria");
          for (const tab of ["observability", "audit"]) {
            await id("observability-audit-tab-" + tab).click();
            const row = p
              .getByTestId(new RegExp("^" + tab + "-record-row-"))
              .first();
            await expect(row).toBeVisible();
            await capture(p, tab, "admin");
            const advanced = id(tab + "-advanced-toggle");
            if (
              (await advanced.isVisible()) &&
              (await advanced.getAttribute("aria-expanded")) === "false"
            )
              await advanced.click();
            await expect(id(tab + "-request-id")).toBeVisible();
            await id(tab + "-request-id").evaluate((e) =>
              e.scrollIntoView({ block: "center" }),
            );
            await capture(p, tab + "-filtros", "admin");
            await row.evaluate((e) => e.scrollIntoView({ block: "center" }));
            await capture(p, tab + "-lista", "admin");
            await row.click();
            await expect(id("record-details-dialog")).toBeVisible();
            await capture(p, tab + "-detalhes", "admin");
            const close = await id("record-details-close").boundingBox();
            const badge = await id("record-details-dialog")
              .locator(".MuiDialogTitle-root .MuiChip-root")
              .boundingBox();
            if (!close || !badge) throw new Error("Cabeçalho incompleto");
            expect(badge.x + badge.width).toBeLessThanOrEqual(close.x);
            await id("record-details-close").click();
            await expect(id("record-details-dialog")).toBeHidden();
          }
        }
      },
      LIVE_ACCOUNTS.admin.password,
    );
  });
}
