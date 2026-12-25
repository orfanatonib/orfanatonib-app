import { API_URL } from "../../../playwright.live.config";
import { authHeaders, expect, seedBrowserSession, test } from "../support/live";
import { RUN_TAG } from "../support/factory";
import { countRows } from "../support/db";
import { cleanupData } from "../support/keep-data";
import { createRaw, payload, reportRow } from "../visit-reports/support";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("líder e admin filtram histórico e conferem exclusão de visita com relatório", async ({
  authenticatedPage: admin,
  browser,
  request,
}, info) => {
  test.setTimeout(360000);
  const cast = await buildFlowCast(request, "history");
  const leader = await browser.newPage({ baseURL: info.project.use.baseURL, timezoneId: "America/Manaus" });
  try {
    const lesson = "Conteúdo exclusivo " + RUN_TAG;
    const teamId = cast.teamIds.one;
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId,
      visitNumber: 4,
      lesson,
      meetingDate: dayOffset(-2).iso,
      visitDate: dayOffset(-1).iso,
    });
    const headers = authHeaders(cast.adminToken);
    const registered = await request.post(API_URL + "/attendance/register/team", {
      headers,
      data: {
        teamId,
        scheduleId,
        category: "meeting",
        attendances: [cast.memberOne, cast.memberTwo].map((m) => ({ memberId: m.id, type: "present" })),
      },
    });
    expect(registered.status()).toBe(201);
    const person = cast.leaderOne;
    await seedBrowserSession(leader, {
      userId: person.id,
      accessToken: person.token,
      refreshToken: person.refreshToken,
    });
    const report = await createRaw(request, person.token, payload({ scheduleId, observation: lesson }));
    expect(report.status()).toBe(201);
    const reportId = (await report.json()).id;
    expect(await reportRow(reportId)).toBeTruthy();
    for (const tab of [leader, admin]) {
      await tab.setViewportSize({ width: 768, height: 1024 });
      await tab.goto("/adm/presenca/consultar");
      await tab.getByLabel("De", { exact: true }).fill(dayOffset(-2).iso);
      await tab.getByLabel("Até", { exact: true }).fill(dayOffset(-1).iso);
      await tab.getByTestId("attendance-history-apply-period").click({ timeout: 60000 });
      const search = tab.getByLabel("Buscar abrigo, equipe ou conteúdo");
      await search.fill(cast.shelterName);
      const view = (category: string) => tab.getByTestId("attendance-history-card-view-" + scheduleId + "-" + category);
      const check = async (meeting: boolean, visit: boolean) => {
        await expect(view("meeting")).toHaveCount(Number(meeting), { timeout: 45000 });
        await expect(view("visit")).toHaveCount(Number(visit), { timeout: 45000 });
      };
      await check(true, true);
      const choose = async (label: string, option: string) => {
        await tab
          .getByTestId("attendance-history-filter-" + label)
          .locator("..")
          .getByRole("combobox")
          .click();
        await tab.getByRole("option", { name: option, exact: true }).click();
      };
      await choose("shelter", cast.shelterName);
      for (const text of ["Equipe 1", lesson, cast.shelterName]) {
        await search.fill("sem resultado " + RUN_TAG);
        await check(false, false);
        await search.fill(text);
        await check(true, true);
      }
      await choose("category", "Visitas");
      await check(false, true);
      await choose("category", "Reuniões");
      await check(true, false);
      await choose("category", "Todos");
      for (const state of ["Sem registros", "Com pendências", "Chamada concluída", "Todas"]) {
        await choose("status", state);
        await check(["Chamada concluída", "Todas"].includes(state), state !== "Chamada concluída");
      }
      for (const sort of [
        "Data (mais antiga)",
        "Abrigo (A–Z)",
        "Abrigo (Z–A)",
        "Mais presenças",
        "Mais pendências",
        "Data (mais recente)",
      ]) {
        await choose("sort", sort);
        await check(true, true);
      }
      await view("visit").click();
      await tab.getByTestId("attendance-history-detail-open-team").click();
      await expect(tab).toHaveURL(new RegExp(teamId + "\\?evento=" + scheduleId + "&tipo=visit"));
    }
    const res = await request.delete(API_URL + "/shelter-schedules/" + scheduleId, { headers });
    expect(res.ok()).toBeTruthy();
    expect(await reportRow(reportId)).toBeNull();
    for (const table of ["attendance_records", "events"])
      expect(await countRows(table, { shelter_schedule_id: scheduleId })).toBe(0);
    const pending = await request.get(API_URL + "/attendance/pending/all", { headers: authHeaders(person.token) });
    expect(pending.status()).toBe(200);
    expect(await pending.text()).not.toContain(scheduleId);
  } finally {
    await leader.close();
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
