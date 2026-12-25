import { API_URL } from "../../../playwright.live.config";
import { expect, test, authHeaders } from "../support/live";
import { queryAll, countRows } from "../support/db";
import { RUN_TAG } from "../support/factory";
import { cleanupData } from "../support/keep-data";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("mesma rodada em A1, A2 e B1 respeita abrigo, equipe e data", async ({ request }) => {
  test.setTimeout(240_000);
  const a = await buildFlowCast(request, "scope-a");
  try {
    const b = await buildFlowCast(request, "scope-b");
    try {
      const make = (teamId: string, token: string, days: number) =>
        createSchedule(request, token, {
          teamId,
          visitNumber: 7,
          meetingDate: dayOffset(-2).iso,
          visitDate: dayOffset(days).iso,
          lesson: RUN_TAG,
        });
      const a1 = await make(a.teamIds.one, a.leaderOne.token, -1);
      const a2 = await make(a.teamIds.two, a.leaderOne.token, 1);
      const b1 = await make(b.teamIds.one, b.leaderOne.token, 0);
      console.log({ RUN_TAG, a1, a2, b1 });
      const state = async () => ({
        schedules: await queryAll(
          "SELECT id,team_id,visitNumber,visitDate,meetingDate FROM shelter_schedules WHERE id IN (?,?,?) ORDER BY id",
          [a1, a2, b1],
        ),
        events: await queryAll(
          "SELECT id,shelter_schedule_id,eventType,date,location,title,description FROM events WHERE shelter_schedule_id IN (?,?,?) ORDER BY id",
          [a1, a2, b1],
        ),
        records: await queryAll(
          "SELECT id,type,category,member_id FROM attendance_records WHERE shelter_schedule_id IN (?,?,?) ORDER BY id",
          [a1, a2, b1],
        ),
      });
      const before = await state();
      expect(before.events).toHaveLength(6);
      expect(before.records).toHaveLength(0);
      for (const [actor, scheduleId, teamId, memberId] of [
        [a.leaderOne, a2, a.teamIds.two, a.memberThree.id],
        [a.leaderOne, b1, b.teamIds.one, b.memberOne.id],
        [b.leaderOne, a1, a.teamIds.one, a.memberOne.id],
        [a.memberOne, a1, a.teamIds.one, a.memberOne.id],
      ] as const) {
        const res = await request.post(`${API_URL}/attendance/register/team`, {
          headers: authHeaders(actor.token),
          data: { scheduleId, teamId, category: "meeting", attendances: [{ memberId, type: "present" }] },
        });
        expect(res.status()).toBe(403);
        expect(await state()).toEqual(before);
      }
      const moved = await request.put(`${API_URL}/shelter-schedules/${a1}`, {
        headers: authHeaders(a.leaderOne.token),
        data: { teamId: b.teamIds.one },
      });
      expect(moved.status()).toBe(403);
      expect(await state()).toEqual(before);
      const pending = async (token: string) => {
        const res = await request.get(`${API_URL}/attendance/pending/all`, { headers: authHeaders(token) });
        expect(res.status()).toBe(200);
        return res.json();
      };
      const leader = await pending(a.leaderOne.token);
      expect(leader.visitReportPendings).toMatchObject([
        { teamId: a.teamIds.one, pendings: [{ scheduleId: a1, visitDateFormatted: dayOffset(-1).br }] },
      ]);
      expect(leader.memberPendings).toEqual([]);
      expect.soft(leader.leaderPendings).toMatchObject([
        {
          teamId: a.teamIds.one,
          pendings: [
            { scheduleId: a1, category: "meeting" },
            { scheduleId: a1, category: "visit" },
          ],
        },
      ]);
      const other = await pending(a.leaderTwo.token);
      expect(other.visitReportPendings).toEqual([]);
      expect(other.leaderPendings).toMatchObject([
        { teamId: a.teamIds.two, pendings: [{ scheduleId: a2, category: "meeting" }] },
      ]);
      const mine = async () => (await pending(a.memberOne.token)).memberPendings;
      expect(await mine()).toHaveLength(2);
      for (const [category, type, remaining] of [
        ["visit", "absent", 1],
        ["meeting", "present", 0],
      ] as const) {
        const comment = `${RUN_TAG}-${category}`;
        const res = await request.post(`${API_URL}/attendance/register`, {
          headers: authHeaders(a.memberOne.token),
          data: { scheduleId: a1, category, type, comment },
        });
        expect(res.status()).toBe(201);
        expect(
          await countRows("attendance_records", {
            shelter_schedule_id: a1,
            member_id: a.memberOne.id,
            category,
            type,
            comment,
          }),
        ).toBe(1);
        expect(await mine()).toHaveLength(remaining);
      }
      expect((await pending(a.leaderOne.token)).leaderPendings[0].pendings).toHaveLength(2);
      expect(await countRows("attendance_records", { shelter_schedule_id: b1 })).toBe(0);
    } finally {
      await cleanupData(() => disposeFlowCast(request, b));
    }
  } finally {
    await cleanupData(() => disposeFlowCast(request, a));
  }
});
