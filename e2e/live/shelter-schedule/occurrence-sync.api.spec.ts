import { API_URL } from "../../../playwright.live.config";
import { authHeaders, expect, test } from "../support/live";
import { queryAll, countRows } from "../support/db";
import { cleanupData } from "../support/keep-data";
import { withFlagsOff, expectFeatureDisabled, flagEnabled } from "../support/flags";
import { RUN_TAG } from "../support/factory";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "../attendance/flow-support";

test("escopo com anyOf e sincronização de cada data no mesmo agendamento", async ({ request }) => {
  test.setTimeout(180_000);
  const cast = await buildFlowCast(request, "sync");
  try {
    const url = `${API_URL}/shelter-schedules`;
    const headers = authHeaders(cast.leaderOne.token);
    const teamId = cast.teamIds.two;
    const meetingDate = dayOffset(-1).iso;
    const input = { teamId, visitNumber: 5, meetingDate, visitDate: dayOffset(1).iso, lesson: RUN_TAG };
    const id = await createSchedule(request, cast.leaderOne.token, input);
    const events = () =>
      queryAll<{ id: string; eventType: string }>(
        "SELECT id,eventType FROM events WHERE shelter_schedule_id=? ORDER BY eventType",
        [id],
      );
    const original = await events();
    expect(original.map((event) => event.eventType).sort()).toEqual(["meeting", "visit"]);
    const visit = original.find((event) => event.eventType === "visit");
    const update = async (data: Record<string, string | null>) => {
      const res = await request.put(`${url}/${id}`, { headers, data });
      expect(res.status(), await res.text()).toBe(200);
    };
    await update({ meetingRoom: "Sala 7", lessonContent: "Nova lição", visitDate: dayOffset(2).iso });
    expect(await events()).toEqual(original);
    const flags = ["shelter_schedule", "member_area"];
    for (const key of flags) expect(await flagEnabled(key)).toBe(true);
    for (const off of [[], [flags[0]], [flags[1]], flags]) {
      await withFlagsOff(request, cast.adminToken, off, async () => {
        const list = (token: string) => request.get(`${url}?teamId=${teamId}`, { headers: authHeaders(token) });
        const member = await list(cast.memberOne.token);
        const admin = await list(cast.adminToken);
        if (off.length === 2) await expectFeatureDisabled(admin);
        else {
          expect(admin.status()).toBe(200);
          expect(await admin.json()).toEqual(expect.arrayContaining([expect.objectContaining({ id })]));
        }
        // shelter_schedule targets admin/leader, member_area also targets members.
        if (off.includes("member_area")) {
          await expectFeatureDisabled(member);
        } else {
          expect(member.status()).toBe(200);
          expect(await member.json()).toEqual([]);
          const own = await list(cast.memberThree.token);
          expect(own.status()).toBe(200);
          expect(await own.json()).toEqual(expect.arrayContaining([expect.objectContaining({ id })]));
        }
        if (off.includes(flags[0])) {
          await expectFeatureDisabled(await request.delete(`${url}/${id}`, { headers }));
          expect(await countRows("shelter_schedules", { id })).toBe(1);
          expect(await events()).toEqual(original);
        }
      });
    }
    for (const clear of ["", null]) {
      await update({ meetingDate: clear });
      expect.soft(await events()).toEqual([visit]);
      await update({ meetingDate });
      expect(await events()).toHaveLength(2);
      expect(await events()).toContainEqual(visit);
    }
    expect((await request.delete(`${url}/${id}`, { headers })).ok()).toBeTruthy();
    expect(await events()).toEqual([]);
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
