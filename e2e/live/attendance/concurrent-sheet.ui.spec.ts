import { API_URL } from "../../../playwright.live.config";
import { test, expect, authHeaders, seedBrowserSession } from "../support/live";
import { queryAll } from "../support/db";
import { cleanupData } from "../support/keep-data";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("atalhos do líder e edição simultânea da mesma chamada por líder e admin", async ({
  authenticatedPage: admin,
  browser,
  request,
}, info) => {
  test.setTimeout(300_000);
  const cast = await buildFlowCast(request, "parallel");
  const leader = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: { width: 1440, height: 900 } });
  try {
    const teamId = cast.teamIds.one;
    const move = await request.put(API_URL + "/member-profiles/" + cast.profileIds[cast.memberThree.id], {
      headers: authHeaders(cast.adminToken),
      data: { shelterId: cast.shelterId, numberTeam: 1 },
    });
    expect(move.status()).toBe(200);
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId,
      visitNumber: 9,
      lesson: cast.shelterName,
      meetingDate: dayOffset(-4).iso,
      visitDate: dayOffset(-2).iso,
    });
    const actor = cast.leaderOne;
    await seedBrowserSession(leader, { userId: actor.id, accessToken: actor.token, refreshToken: actor.refreshToken });
    const path = (category: string) =>
      "/adm/presenca/equipes/" + teamId + "?evento=" + scheduleId + "&tipo=" + category;
    for (const category of ["visit", "meeting"]) {
      await leader.goto("/adm/presenca/pendencias");
      await leader.getByTestId("pendings-search").fill(cast.shelterName);
      const link = leader.locator('a[href="' + path(category) + '"]');
      await expect(link).toBeVisible({ timeout: 45000 });
      await link.click();
      await expect(leader).toHaveURL(new URL(path(category), info.project.use.baseURL).href);
      await expect(leader.getByTestId("team-attendance-pending-count")).toHaveText("3 por marcar");
    }
    const members = [cast.memberOne, cast.memberTwo, cast.memberThree];
    const result = await request.post(API_URL + "/attendance/register/team", {
      headers: authHeaders(cast.adminToken),
      data: {
        teamId,
        scheduleId,
        category: "meeting",
        attendances: members.map((m) => ({ memberId: m.id, type: "present" })),
      },
    });
    expect(result.status()).toBe(201);
    const pages = [admin, leader];
    await Promise.all(
      pages.map(async (page, i) => {
        await page.goto(path("meeting"));
        await expect(page.getByTestId("team-attendance-existing")).toBeVisible({ timeout: 45000 });
        await page
          .getByTestId("team-attendance-member-" + members[i].id)
          .getByRole("button", { name: "Faltou" })
          .click();
      }),
    );
    await Promise.all(
      pages.map(async (page) => {
        const response = page.waitForResponse(
          (r) => r.url().endsWith("/attendance/register/team") && r.request().method() === "POST",
        );
        await page.getByTestId("team-attendance-submit").click();
        expect((await response).status()).toBe(201);
        await expect(page.getByTestId("team-attendance-feedback")).toBeVisible();
      }),
    );
    const rows = await queryAll<{ member_id: string; category: string; type: string }>(
      "SELECT member_id,category,type FROM attendance_records WHERE shelter_schedule_id=?",
      [scheduleId],
    );
    expect(rows.map((r) => r.member_id).sort()).toEqual(members.map((m) => m.id).sort());
    expect(rows.every((r) => r.category === "meeting")).toBe(true);
    expect(rows.find((r) => r.member_id === members[2].id)?.type).toBe("present");
    const absent = rows.filter((r) => r.type === "absent").length;
    expect(absent).toBe(2);
    console.log("Faltas após dois envios simultâneos:", absent);
    await Promise.all(
      pages.map(async (page) => {
        await page.reload();
        await expect(page.getByTestId("team-attendance-existing")).toBeVisible({ timeout: 45000 });
        for (const row of rows) {
          await expect(
            page.getByTestId("team-attendance-member-" + row.member_id).getByRole("button", {
              name: row.type === "present" ? "Presente" : "Faltou",
              exact: true,
            }),
          ).toHaveAttribute("aria-pressed", "true");
        }
      }),
    );
    await leader.goto("/area-do-membro");
    await expect(leader.getByTestId("member-area-home")).toBeVisible({ timeout: 45000 });
  } finally {
    await leader.close();
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
