import type { Page } from "@playwright/test";
import { API_URL } from "../../../playwright.live.config";
import { authHeaders, test, expect, seedBrowserSession } from "../support/live";
import { countRows, queryAll } from "../support/db";
import { cleanupData } from "../support/keep-data";
import { RUN_TAG } from "../support/factory";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "../attendance/flow-support";

test("eventos vinculados aparecem para o membro e ficam fora do calendário do visitante", async ({
  request,
  page,
  browser,
}, info) => {
  test.setTimeout(300_000);
  const cast = await buildFlowCast(request, "calendar");
  const member = await browser.newPage({ baseURL: info.project.use.baseURL, timezoneId: "America/Manaus" });
  try {
    const person = cast.memberOne;
    await seedBrowserSession(member, {
      userId: person.id,
      accessToken: person.token,
      refreshToken: person.refreshToken,
    });
    const meetingDate = dayOffset(-1).iso;
    const visitDate = dayOffset(1).iso;
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId: cast.teamIds.one,
      visitNumber: 6,
      lesson: RUN_TAG,
      meetingDate,
      visitDate,
    });
    const resource = `${API_URL}/shelter-schedules/${scheduleId}`;
    const headers = authHeaders(cast.adminToken);
    const update = await request.put(resource, {
      headers,
      data: { meetingRoom: "Sala 5", observation: "Pauta de teste", lessonContent: "Lição de teste" },
    });
    expect(update.status()).toBe(200);
    const team = `Equipe 1 - ${cast.shelterName}`;
    const events = await queryAll(
      "SELECT title,description,date,location,audience FROM events WHERE shelter_schedule_id=? ORDER BY date",
      [scheduleId],
    );
    expect(events).toEqual([
      {
        title: `Reunião - ${team}`,
        description: `Pauta de teste\n\n${team}`,
        date: meetingDate,
        location: "Sala 5",
        audience: "members",
      },
      {
        title: `Visita - ${team}`,
        description: `Lição de teste\n\n${team}`,
        date: visitDate,
        location: "Rua Teste, 10 - Manaus, AM",
        audience: "members",
      },
    ]);
    const search = async (tab: Page, expected: number) => {
      const initial = tab.waitForResponse((r) => r.url() === `${API_URL}/events` && r.request().method() === "GET", {
        timeout: 60_000,
      });
      await tab.goto("/eventos", { timeout: 60_000 });
      expect((await initial).status()).toBe(200);
      const fetched = tab.waitForResponse(
        (r) =>
          r.url().startsWith(`${API_URL}/events?`) && new URL(r.url()).searchParams.get("search") === cast.shelterName,
      );
      await tab.getByPlaceholder("Buscar eventos...").fill(cast.shelterName);
      const res = await fetched;
      expect(res.status()).toBe(200);
      expect(await res.json()).toHaveLength(expected);
      await tab.getByRole("button", { name: "Cards", exact: true }).click();
      if (expected === 0) await expect(tab.getByText("Nenhum evento encontrado", { exact: true })).toBeVisible();
      else
        for (const event of events)
          await expect(tab.getByText(String(event.title), { exact: true }).first()).toBeVisible();
    };
    await search(page, 0);
    await search(member, 2);
    const posted = await request.post(`${API_URL}/attendance/register`, {
      headers: authHeaders(person.token),
      data: { scheduleId, category: "meeting", type: "present" },
    });
    expect(posted.status()).toBe(201);
    const where = { shelter_schedule_id: scheduleId };
    expect((await request.put(resource, { headers, data: { meetingDate: null } })).status()).toBe(200);
    expect(await countRows("events", where)).toBe(1);
    expect(await countRows("attendance_records", where)).toBe(1);
    expect((await request.delete(resource, { headers })).status()).toBe(204);
    for (const table of ["events", "attendance_records"]) expect(await countRows(table, where)).toBe(0);
    await search(member, 0);
  } finally {
    await member.close();
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
