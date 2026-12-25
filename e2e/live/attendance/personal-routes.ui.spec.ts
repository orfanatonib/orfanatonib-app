import { API_URL } from "../../../playwright.live.config";
import { test, expect, authHeaders, seedBrowserSession } from "../support/live";
import { countRows } from "../support/db";
import { cleanupData } from "../support/keep-data";
import { RUN_TAG } from "../support/factory";
import { withFlagsOff, expectFeatureDisabled } from "../support/flags";
import { createActor, type Actor } from "../users/support";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("visitante, membro e perfis sem vínculo nas rotas de presença", async ({ browser, request, page }, info) => {
  test.setTimeout(480_000);
  const cast = await buildFlowCast(request, "routes");
  const asActor = async (actor: Actor) => {
    const tab = await browser.newPage({ baseURL: info.project.use.baseURL, timezoneId: "America/Manaus" });
    tab.setDefaultTimeout(60_000);
    await seedBrowserSession(tab, { accessToken: actor.token, refreshToken: actor.refreshToken, userId: actor.id });
    return tab;
  };
  try {
    const teamId = cast.teamIds.one;
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId,
      visitNumber: 5,
      lesson: RUN_TAG,
      meetingDate: dayOffset(-2).iso,
      visitDate: dayOffset(-1).iso,
    });
    const pendingPath = "/adm/presenca/pendencias";
    const member = await asActor(cast.memberOne);
    try {
      await page.goto(pendingPath);
      await expect(page).toHaveURL(/\/login$/, { timeout: 45_000 });
      for (const path of [
        "/adm/agendamentos",
        "/adm/presenca/lancar",
        "/presenca",
        `/presenca?teamId=${teamId}&scheduleId=${scheduleId}&category=meeting`,
      ]) {
        await member.goto(path);
        await expect(member).toHaveURL(new URL("/", info.project.use.baseURL).href, { timeout: 45_000 });
        await expect(member.getByTestId("team-attendance-page")).toHaveCount(0);
        await expect(member.getByTestId("shelter-schedule-manager")).toHaveCount(0);
      }
      await member.getByTestId("notifications-button").click();
      await member.getByTestId("notifications-member-pendings").click();
      const items = member.getByTestId("attendance-pending-item");
      await expect(items).toHaveCount(2);
      await items.filter({ hasText: "Reunião" }).click();
      const own = () =>
        member.waitForResponse((r) => r.url().endsWith("/attendance/register") && r.request().method() === "POST");
      const meeting = own();
      await member.getByTestId("attendance-pending-submit").click();
      const registered = await meeting;
      expect(registered.status()).toBe(201);
      expect(registered.request().postDataJSON()).toMatchObject({ scheduleId, category: "meeting", type: "present" });
      await member.goto(pendingPath);
      const entry = member.getByRole("button").filter({ hasText: cast.shelterName });
      await expect(entry).toHaveCount(1, { timeout: 45_000 });
      await entry.filter({ hasText: "Visita" }).click();
      const dialog = member.getByTestId("attendance-personal-dialog");
      await dialog.getByRole("button", { name: "Marcar como falta" }).click();
      await dialog.getByRole("textbox", { name: /Comentário/ }).fill(RUN_TAG);
      const visit = own();
      await dialog.locator('button[type="submit"]').click();
      const recorded = await visit;
      expect(recorded.status()).toBe(201);
      expect(recorded.request().postDataJSON()).toMatchObject({
        scheduleId,
        category: "visit",
        type: "absent",
        comment: RUN_TAG,
      });
      await expect(member.getByTestId("pendings-empty")).toBeVisible({ timeout: 45_000 });
      expect(
        await countRows("attendance_records", { shelter_schedule_id: scheduleId, member_id: cast.memberOne.id }),
      ).toBe(2);
      await withFlagsOff(request, cast.adminToken, ["attendance_control"], async () => {
        await expectFeatureDisabled(
          await request.get(`${API_URL}/attendance/pending/all`, { headers: authHeaders(cast.memberOne.token) }),
        );
        await member.reload();
        await expect(member).not.toHaveURL(/\/adm\/presenca\/pendencias$/, { timeout: 45_000 });
        await expect(member.getByTestId("pendings-page")).toHaveCount(0);
      });
    } finally {
      await member.close();
    }
    for (const role of ["member", "leader"] as const) {
      const actor = await createActor(request, cast.adminToken, role, `unlinked-${role}`);
      cast.actors.push(actor);
      const tab = await asActor(actor);
      try {
        const headers = authHeaders(actor.token);
        const list = await request.get(`${API_URL}/shelter-schedules?teamId=${teamId}`, { headers });
        expect(list.status()).toBe(200);
        expect(await list.json()).toEqual([]);
        const write = await request.post(`${API_URL}/attendance/register`, {
          headers,
          data: { scheduleId, type: "present", category: "meeting" },
        });
        expect(write.status()).toBe(403);
        expect(await countRows("attendance_records", { member_id: actor.id })).toBe(0);
        await tab.goto(pendingPath);
        await expect(tab.getByTestId("pendings-empty")).toBeVisible({ timeout: 45_000 });
        if (role === "leader") {
          await tab.goto("/adm/agendamentos");
          await expect(tab.getByText("Nenhum abrigo vinculado", { exact: true })).toBeVisible({ timeout: 45_000 });
        }
      } finally {
        await tab.close();
      }
    }
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
