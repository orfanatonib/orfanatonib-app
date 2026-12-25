import { API_URL } from "../../../playwright.live.config";
import { expect, test, authHeaders } from "../support/live";
import { countRows } from "../support/db";
import { RUN_TAG } from "../support/factory";
import { cleanupData } from "../support/keep-data";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("frequência individual e coletiva exige data da categoria solicitada", async ({ request }) => {
  const cast = await buildFlowCast(request, "category");
  try {
    const teamId = cast.teamIds.one;
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId,
      visitNumber: 7,
      meetingDate: dayOffset(-2).iso,
      lesson: RUN_TAG,
    });
    const where = { shelter_schedule_id: scheduleId };
    expect(await countRows("attendance_records", where)).toBe(0);
    const own = await request.post(`${API_URL}/attendance/register`, {
      headers: authHeaders(cast.memberOne.token),
      data: { scheduleId, type: "present" },
    });
    expect.soft(own.status()).toBe(400);
    expect.soft(await countRows("attendance_records", where)).toBe(0);
    const team = await request.post(`${API_URL}/attendance/register/team`, {
      headers: authHeaders(cast.leaderOne.token),
      data: { scheduleId, teamId, category: "visit", attendances: [{ memberId: cast.memberTwo.id, type: "absent" }] },
    });
    expect.soft(team.status()).toBe(400);
    expect(await countRows("attendance_records", where)).toBe(0);
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});

test("lançamentos simultâneos da mesma ocorrência mantêm um único registro", async ({ request }) => {
  const cast = await buildFlowCast(request, "concurrent");
  try {
    const teamId = cast.teamIds.one;
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId,
      visitNumber: 9,
      visitDate: dayOffset(-1).iso,
      lesson: RUN_TAG,
    });
    const memberId = cast.memberOne.id;
    const responses = await Promise.all([
      ...[cast.leaderOne.token, cast.adminToken].map((token) =>
        request.post(`${API_URL}/attendance/register/team`, {
          headers: authHeaders(token),
          data: { scheduleId, teamId, category: "visit", attendances: [{ memberId, type: "present" }] },
        }),
      ),
      ...["present", "absent"].map((type) =>
        request.post(`${API_URL}/attendance/register`, {
          headers: authHeaders(cast.memberOne.token),
          data: { scheduleId, type, category: "visit" },
        }),
      ),
    ]);
    expect.soft(responses.map((response) => response.status())).toEqual([201, 201, 201, 201]);
    expect(
      await countRows("attendance_records", {
        member_id: memberId,
        shelter_schedule_id: scheduleId,
        category: "visit",
      }),
    ).toBe(1);
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
