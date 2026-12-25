import { API_URL } from "../../../playwright.live.config";
import { test, expect, authHeaders } from "../support/live";
import { cleanupData } from "../support/keep-data";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("somente ontem está vencido nas agendas mistas em Manaus", async ({ request }) => {
  const cast = await buildFlowCast(request, "civil");
  try {
    const teamId = cast.teamIds.one;
    const make = (number: number, meeting: number, visit: number) =>
      createSchedule(request, cast.adminToken, {
        teamId,
        visitNumber: number,
        lesson: cast.shelterName,
        meetingDate: dayOffset(meeting).iso,
        visitDate: dayOffset(visit).iso,
      });
    const first = await make(1, -1, 0);
    const second = await make(2, 0, -1);
    await make(3, 0, 1);
    const expected = [
      { scheduleId: first, category: "meeting" },
      { scheduleId: second, category: "visit" },
    ];
    for (const person of [cast.memberOne, cast.leaderOne]) {
      const response = await request.get(API_URL + "/attendance/pending/all", { headers: authHeaders(person.token) });
      expect(response.status()).toBe(200);
      const now = new Date(response.headers().date);
      expect(new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Manaus" }).format(now)).toBe(dayOffset(0).iso);
      const body = await response.json();
      const member = person.id === cast.memberOne.id;
      const entries = member ? body.memberPendings : body.leaderPendings[0].pendings;
      expect.soft(entries).toHaveLength(2);
      for (const entry of expected) expect(entries).toContainEqual(expect.objectContaining(entry));
      if (!member)
        expect.soft(body.visitReportPendings).toMatchObject([{ teamId, pendings: [{ scheduleId: second }] }]);
    }
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
