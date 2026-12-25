import { expect, test } from "../support/live";
import { queryAll } from "../support/db";
import { fillDatePickerGroup } from "../support/date-field";
import { cleanupData } from "../support/keep-data";
import { RUN_TAG } from "../support/factory";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "../attendance/flow-support";

test("apagar a data da reunião mantém apenas o evento da visita", async ({ authenticatedPage: page, request }) => {
  test.setTimeout(180_000);
  const cast = await buildFlowCast(request, "clear");
  try {
    const id = await createSchedule(request, cast.adminToken, {
      teamId: cast.teamIds.one,
      visitNumber: 6,
      lesson: RUN_TAG,
      meetingDate: dayOffset(-2).iso,
      visitDate: dayOffset(1).iso,
    });
    const events = () =>
      queryAll<{ id: string; eventType: string }>("SELECT id,eventType FROM events WHERE shelter_schedule_id=?", [id]);
    const before = await events();
    expect(before).toHaveLength(2);
    await page.goto("/adm/agendamentos", { waitUntil: "commit" });
    await page.getByTestId("shelter-schedule-toolbar-search").fill(cast.shelterName, { timeout: 90_000 });
    await page.getByTestId(`schedule-edit-${id}`).click();
    await fillDatePickerGroup(page.getByTestId("schedule-form-meeting-date"), "");
    const saved = page.waitForResponse(
      (r) => r.request().method() === "PUT" && r.url().endsWith(`/shelter-schedules/${id}`),
    );
    await page.getByTestId("schedule-form-submit").click();
    const result = await saved;
    expect(result.status()).toBe(200);
    expect(result.request().postDataJSON()).toMatchObject({ meetingDate: "" });
    expect(await events()).toEqual([before.find((item) => item.eventType === "visit")]);
    await expect(page.getByTestId(`shelter-schedule-card-meeting-${id}`)).toHaveCount(0);
    await expect(page.getByTestId(`shelter-schedule-card-visit-${id}`)).toBeVisible();
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
