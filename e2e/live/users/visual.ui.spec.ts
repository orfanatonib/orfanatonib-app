import type { Locator } from "@playwright/test";
import { withFlagsOff } from "../support/flags";
import { test, expect } from "../support/live";
import { asUser } from "../support/as-user";
import { shelterScreenshot as capture } from "../support/shelter-screenshot";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { RUN_TAG } from "../support/factory";
import { createActor, removeActors } from "./support";

async function frame(element: Locator, block: "start" | "end") {
  await element.evaluate((el, edge) => {
    el.scrollIntoView({ block: edge, behavior: "instant" });
  }, block);
}

test("@responsive acesso público", async ({ page }) => {
  for (const [path, id] of [
    ["login", "login-submit"],
    ["cadastrar", "register-form"],
  ]) {
    await page.goto("/" + path);
    await expect(page.getByTestId(id)).toBeVisible();
    await capture(page, path, "formulario", "anonimo", true, "users");
    if (path === "cadastrar") {
      await frame(page.getByTestId(id), "end");
      await capture(page, path, "fim", "anonimo", false, "users");
    }
  }
});

for (const role of ["member", "leader", "admin"] as const) {
  test(`@responsive perfil de ${role}`, async ({
    browser,
    page,
    request,
    adminToken,
  }) => {
    const account = await createActor(
      request,
      adminToken,
      role,
      RUN_TAG + role,
    );
    try {
      await asUser(browser, page, account.email, async (actor) => {
        await actor.goto("/perfil");
        await actor.getByTestId("notifications-button").click();
        await expect(
          actor.getByTestId("notifications-alert-item").first(),
        ).toBeVisible();
        await capture(actor, "perfil", "alertas", role, false, "users");
        await actor.keyboard.press("Escape");
        await expect(actor.getByTestId("notifications-menu")).toBeHidden();
        const forms = {
          account: "profile-edit-form",
          personal: "personal-data-form",
          preferences: "preferences-form",
          password: "password-change-form",
          photo: "profile-image-upload",
        };
        for (const [section, form] of Object.entries(forms)) {
          const menu = actor.getByTestId(`profile-section-${section}`);
          await menu.click();
          expect(
            await menu.evaluate((el) => el.getBoundingClientRect().height),
          ).toBeGreaterThanOrEqual(44);
          await expect(actor.getByTestId(form)).toBeVisible();
          await menu.evaluate((item) => {
            for (
              let parent = item.parentElement;
              parent;
              parent = parent.parentElement
            ) {
              if (parent.scrollTop)
                parent.scrollTo({ top: 0, behavior: "instant" });
            }
          });
          await capture(actor, "perfil", form, role, true, "users");
          await frame(actor.getByTestId(form), "end");
          await capture(actor, "perfil", form + "-fim", role, false, "users");
        }
      });
    } finally {
      await removeActors(request, adminToken, [account.id]);
    }
  });
}

test("@responsive gestão de usuário", async ({
  browser,
  page,
  request,
  adminToken,
}) => {
  const account = await createActor(
    request,
    adminToken,
    "member",
    RUN_TAG + "visual",
  );
  try {
    await asUser(
      browser,
      page,
      LIVE_ACCOUNTS.admin.email,
      async (actor) => {
        const id = (name: string) => actor.getByTestId(name);
        const shot = (state: string, full = false) =>
          capture(actor, "usuarios", state, "admin", full, "users");
        await actor.goto("/adm/usuarios");
        const layout = actor.viewportSize()?.width === 375 ? "card" : "row";
        await expect(
          id(layout === "card" ? "users-cards" : "users-table"),
        ).toBeVisible();
        await shot("lista", true);
        if (layout === "row") {
          const dimensions = await id("users-table").evaluate((table) => {
            const container = table.parentElement!;
            return {
              content: container.scrollWidth,
              available: container.clientWidth,
            };
          });
          expect(dimensions.content).toBeLessThanOrEqual(dimensions.available);
        }
        if (layout === "card") await id("users-toolbar-toggle-filters").click();
        await expect(id("users-filter-role")).toBeVisible();
        await shot("filtros", true);
        await withFlagsOff(
          request,
          adminToken,
          ["user_management"],
          async () => {
            await id("users-toolbar-refresh").click();
            await expect(id("users-error")).toBeVisible();
            await shot("erro", true);
          },
        );
        await id("users-toolbar-refresh").click();
        await expect(id("users-error")).toHaveCount(0);
        await expect(id("global-notification")).toHaveCount(0);
        await id("users-create-button").click();
        await expect(id("user-create-dialog")).toBeVisible();
        await expect(id("user-create-submit")).toBeInViewport({ ratio: 1 });
        await shot("novo");
        await id("user-create-cancel").click();
        await id("users-toolbar-search").fill(account.email);
        for (const [action, close] of [
          ["view", "user-view-close"],
          ["edit", "user-edit-cancel"],
          ["delete", "delete-confirmation-modal-cancel"],
        ]) {
          await id(`users-${layout}-${action}-${account.id}`).click();
          await expect(id(close)).toBeVisible();
          await shot(action);
          await id(close).click();
        }
        await id("users-toolbar-search").fill(account.email + "inexistente");
        await expect(id("users-empty")).toBeVisible();
        await shot("vazio", true);
      },
      LIVE_ACCOUNTS.admin.password,
    );
  } finally {
    await removeActors(request, adminToken, [account.id]);
  }
});
