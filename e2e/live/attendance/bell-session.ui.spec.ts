import { API_URL } from "../../../playwright.live.config";
import { test, expect } from "../support/live";
import { cleanupData } from "../support/keep-data";
import { withFlagsOff } from "../support/flags";
import { ACTOR_PASSWORD, createActor } from "../users/support";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("sino separa as contas no mesmo navegador e respeita presença desligada", async ({ page, request }) => {
  test.setTimeout(240_000);
  const cast = await buildFlowCast(request, "bell-session");
  try {
    const other = await createActor(request, cast.adminToken, "member", "sem-equipe");
    cast.actors.push(other);
    await createSchedule(request, cast.adminToken, {
      teamId: cast.teamIds.one,
      visitNumber: 9,
      meetingDate: dayOffset(-2).iso,
      visitDate: dayOffset(-1).iso,
      lesson: cast.shelterName,
    });
    const menu = page.getByRole("button", { name: "Menu do Usuário" });
    const login = async (email: string, count: number) => {
      await page.getByTestId("login-email").fill(email);
      await page.getByTestId("login-password").fill(ACTOR_PASSWORD);
      const pending = page.waitForResponse(
        (r) => r.url() === API_URL + "/attendance/pending/all" && r.request().method() === "GET",
      );
      await page.getByTestId("login-submit").click();
      const result = await pending;
      expect(result.status()).toBe(200);
      expect((await result.json()).memberPendings).toHaveLength(count);
      await expect(menu).toBeVisible();
      await page.getByTestId("notifications-button").click();
      await expect(page.getByTestId("notifications-menu")).toBeVisible();
      const entry = page.getByTestId("notifications-member-pendings");
      if (count) await expect(entry).toContainText(String(count));
      else await expect(entry).toHaveCount(0);
      await page.keyboard.press("Escape");
    };
    const switchAccount = async () => {
      await menu.click();
      const logout = page.waitForResponse(
        (r) => r.url() === API_URL + "/auth/logout" && r.request().method() === "POST",
      );
      await page.getByText("Sair", { exact: true }).last().click();
      expect((await logout).status()).toBe(201);
      await page.getByRole("button", { name: "Entrar", exact: true }).click();
    };
    await page.goto("/login");
    await login(cast.memberOne.email, 2);
    await switchAccount();
    await login(other.email, 0);
    await switchAccount();
    await login(cast.memberOne.email, 2);
    await withFlagsOff(request, cast.adminToken, ["attendance_control"], async () => {
      await page.reload();
      await expect(menu).toBeVisible();
      await page.getByTestId("notifications-button").click();
      await expect(page.getByTestId("notifications-menu")).toBeVisible();
      await expect(page.getByTestId("notifications-member-pendings")).toHaveCount(0);
    });
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
