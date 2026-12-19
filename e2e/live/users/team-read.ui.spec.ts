import { test, expect } from "../support/live";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { asUser } from "../support/as-user";
import { withFlagsOff } from "../support/flags";
import { countRows } from "../support/db";
import { buildFlowCast, disposeFlowCast } from "../attendance/flow-support";
import { shelterScreenshot as capture } from "../support/shelter-screenshot";

test("@responsive falha na consulta da equipe mantém o vínculo e informa indisponibilidade", async ({
  page,
  browser,
  request,
}) => {
  const cast = await buildFlowCast(request, "equipe-indisponivel");
  const member = cast.memberOne;
  try {
    await asUser(
      browser,
      page,
      LIVE_ACCOUNTS.admin.email,
      async (admin) => {
        const id = (key: string) => admin.getByTestId(key);
        await admin.goto("/adm/usuarios");
        const filtered = admin.waitForResponse((r) => {
          const url = new URL(r.url());
          return (
            url.pathname.endsWith("/users") &&
            url.searchParams.get("q") === member.email
          );
        });
        await id("users-toolbar-search").fill(member.email);
        expect((await filtered).status()).toBe(200);
        const layout = admin.viewportSize()?.width === 375 ? "card" : "row";
        const button = (action: string) =>
          id(`users-${layout}-${action}-${member.id}`);
        await expect(button("view")).toBeVisible();
        for (const [action, close] of [
          ["view", "user-view-close"],
          ["edit", "user-edit-cancel"],
        ]) {
          const dialog = id("user-" + action + "-dialog");
          await withFlagsOff(
            request,
            cast.adminToken,
            ["user_management"],
            async () => {
              const response = admin.waitForResponse(
                (r) =>
                  r.url().endsWith("/users/" + member.id + "/profile") &&
                  r.request().method() === "GET",
              );
              await button(action).click();
              expect((await response).status()).toBe(403);
              await expect(dialog).toBeVisible();
              expect(
                await countRows("member_profiles", {
                  user_id: member.id,
                  team_id: cast.teamIds.one,
                }),
              ).toBe(1);
              await expect(id("global-notification")).toHaveCount(0);
              await capture(
                admin,
                "usuarios",
                action + "-erro-equipe",
                "admin",
                false,
                "users",
              );
              await expect
                .soft(dialog)
                .not.toContainText(
                  "Nenhuma (ainda não vinculado a uma equipe).",
                );
              await expect
                .soft(dialog)
                .toContainText("Não foi possível consultar a equipe");
              await id(close).click();
              await expect(dialog).toBeHidden();
            },
          );
          await button(action).click();
          await expect(dialog).toContainText("Equipe 1 - " + cast.shelterName);
          await id(close).click();
          await expect(dialog).toBeHidden();
        }
      },
      LIVE_ACCOUNTS.admin.password,
    );
  } finally {
    await disposeFlowCast(request, cast);
  }
});
