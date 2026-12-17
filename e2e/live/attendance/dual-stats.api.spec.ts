import { API_URL } from "../../../playwright.live.config";
import { expect, test, authHeaders } from "../support/live";
import { queryOne } from "../support/db";
import { RUN_TAG } from "../support/factory";
import { cleanupData } from "../support/keep-data";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("estatísticas usam a data de cada ocorrência da mesma agenda", async ({ request }) => {
  const cast = await buildFlowCast(request, "stats");
  try {
    const teamId = cast.teamIds.one;
    const meetingDate = dayOffset(-5).iso;
    const visitDate = dayOffset(-2).iso;
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId, visitNumber: 8, meetingDate, visitDate, lesson: `Estatísticas ${RUN_TAG}`,
    });
    const headers = authHeaders(cast.memberOne.token);
    const stats = async (filters = "") => {
      const res = await request.get(`${API_URL}/attendance/stats?teamId=${teamId}${filters}`, { headers });
      expect(res.status()).toBe(200);
      return res.json();
    };
    const team = async (filters = "") => {
      const res = await request.get(`${API_URL}/attendance/leader/stats/team/${teamId}${filters}`, { headers: authHeaders(cast.leaderOne.token) });
      expect(res.status()).toBe(200);
      return res.json();
    };
    expect(await stats()).toMatchObject({ pendingCount: 2, attendanceRate: 0 });
    expect(await team()).toMatchObject({ totalEvents: 2, pendingCount: 4, attendanceRate: 0 });
    for (const [category, type] of [["meeting", "present"], ["visit", "absent"], ["meeting", "absent"]]) {
      const post = await request.post(`${API_URL}/attendance/register`, { headers, data: { category, type, scheduleId, comment: RUN_TAG } });
      expect(post.ok(), await post.text()).toBeTruthy();
      const row = await queryOne<{n: number; p: number}>(
        "SELECT COUNT(*) n, COUNT(IF(type='present',1,NULL)) p FROM attendance_records WHERE shelter_schedule_id=? AND member_id=?",
        [scheduleId, cast.memberOne.id],
      );
      if (!row) throw new Error("Consulta sem resultado");
      expect(await stats()).toMatchObject({
        totalEvents: row.n, presentCount: row.p, absentCount: row.n - row.p, pendingCount: 2 - row.n, attendanceRate: Math.round(100 * row.p / row.n),
      });
      expect(await team()).toMatchObject({ totalEvents: 2, pendingCount: 4 - row.n, attendanceRate: 25 * row.n });
    }
    expect(await stats("&category=meeting")).toMatchObject({ totalEvents: 1, absentCount: 1 });
    expect(await stats(`&startDate=${visitDate}&endDate=${visitDate}`)).toMatchObject({ totalEvents: 1, absentCount: 1 });
    const gap = dayOffset(-3).iso;
    expect(await team(`?startDate=${gap}&endDate=${gap}`)).toMatchObject({ totalEvents: 0, totalAttendanceRecords: 0, pendingCount: 0, attendanceRate: 0 });
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
