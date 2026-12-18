import { buildFlowCast, disposeFlowCast } from "../attendance/flow-support";
import { countRows } from "../support/db";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { asUser } from "../support/as-user";
import { test, expect } from "../support/live";
import { shelterScreenshot as capture } from "../support/shelter-screenshot";

test("@responsive perfil da equipe e migração de papel com perda do vínculo", async ({
  browser,
  page,
  request,
}) => {
  const cast = await buildFlowCast(request, "perfil-equipe");
  const member = cast.memberOne;
  try {
    for (const role of ["leader", "admin"] as const) {
      const admin = role === "admin";
      await asUser(
        browser,
        page,
        admin ? LIVE_ACCOUNTS.admin.email : cast.leaderOne.email,
        async (actor) => {
          const id = (name: string) => actor.getByTestId(name);
          await actor.goto("/adm/perfis");
          await id("profiles-toolbar-search").fill(member.email);
          const card = id(`profiles-card-open-${member.id}`);
          await expect(card).toBeVisible();
          await expect(actor.getByTestId(/^profiles-card-open-/)).toHaveCount(
            1,
          );
          await capture(actor, "perfis", "busca", role, true, "users");
          await card.click();
          await expect(id("profile-detail-modal")).toBeVisible();
          await capture(actor, "perfis", "detalhe", role, false, "users");
          if (!admin) return;
          await actor.goto("/adm/usuarios");
          await id("users-toolbar-search").fill(member.email);
          const layout = actor.viewportSize()?.width === 375 ? "card" : "row";
          const edit = async () => {
            await id(`users-${layout}-edit-${member.id}`).click();
            await expect(id("user-edit-dialog")).toBeVisible();
          };
          const save = async () => {
            const reply = actor.waitForResponse(
              (r) =>
                r.request().method() === "PUT" &&
                r.url().endsWith("/users/" + member.id),
            );
            await id("user-edit-submit").click();
            expect((await reply).status()).toBe(200);
            await expect(id("user-edit-dialog")).toHaveCount(0);
          };
          for (const next of ["leader", "member"] as const) {
            await edit();
            if (next === "leader") {
              await expect(id("user-edit-dialog")).toContainText(
                "Equipe 1 - " + cast.shelterName,
              );
            } else {
              await expect(id("user-edit-role")).toContainText("Líder");
              await expect(id("user-edit-dialog")).not.toContainText(
                "Equipe do membro",
              );
            }
            await capture(
              actor,
              "usuarios",
              next === "leader" ? "com-equipe" : "lider",
              role,
              false,
              "users",
            );
            await id("user-edit-role").click();
            await id("user-edit-role-option-" + next).click();
            await save();
            for (const kind of ["leader", "member"] as const) {
              expect(
                await countRows(kind + "_profiles", { user_id: member.id }),
              ).toBe(Number(next === kind));
            }
          }
          for (const active of [false, true]) {
            await edit();
            await id("user-edit-active").setChecked(active);
            await save();
            expect(
              await countRows("member_profiles", { user_id: member.id }),
            ).toBe(Number(active));
          }
          expect(
            await countRows("member_profiles", {
              user_id: member.id,
              team_id: cast.teamIds.one,
            }),
          ).toBe(0);
          expect(await countRows("teams", { shelter_id: cast.shelterId })).toBe(
            2,
          );
        },
        admin ? LIVE_ACCOUNTS.admin.password : undefined,
      );
    }
  } finally {
    await disposeFlowCast(request, cast);
  }
});
