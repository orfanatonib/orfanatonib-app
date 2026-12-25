import { expect, test, loginAs, seedBrowserSession } from "../support/live";
import { queryAll, countRows } from "../support/db";
import { cleanupData } from "../support/keep-data";
import { RUN_TAG } from "../support/factory";
import { buildFlowCast, dayOffset, disposeFlowCast } from "../attendance/flow-support";
import { openNewSchedule, typeDate } from "../attendance/flow-ui";

for (const role of ["admin", "leader"] as const) {
  test(role + " cria, consulta, altera e apaga os três formatos de agenda", async ({ request, page }) => {
    test.setTimeout(300000);
    const cast = await buildFlowCast(request, "formats");
    try {
      const leader = cast.leaderOne;
      await seedBrowserSession(
        page,
        role === "admin"
          ? await loginAs(request, "admin")
          : { userId: leader.id, accessToken: leader.token, refreshToken: leader.refreshToken },
      );
      await page.goto("/adm/agendamentos");
      const field = (name: string) => page.getByTestId("schedule-form-" + name);
      await page.getByTestId("shelter-schedule-toolbar-search").fill(cast.shelterName);
      for (const [index, types] of [["meeting"], ["visit"], ["meeting", "visit"]].entries()) {
        await openNewSchedule(page, false);
        await field("team").click();
        await page.getByRole("option", { name: "Equipe 1 - " + cast.shelterName, exact: true }).click();
        await field("visit-number").fill(String(index + 1));
        const lesson = RUN_TAG + " " + index;
        await field("lesson").fill(lesson);
        if (types.includes("meeting")) {
          await typeDate(page, "schedule-form-meeting-date", dayOffset(-1).br);
          await field("room").fill("Sala 2");
          await field("observation").fill("Pauta " + lesson);
        }
        if (types.includes("visit")) await typeDate(page, "schedule-form-visit-date", dayOffset(1).br);
        const post = page.waitForResponse(
          (r) => r.url().endsWith("/shelter-schedules") && r.request().method() === "POST",
        );
        await field("submit").click();
        const response = await post;
        expect(response.status()).toBe(201);
        const { id } = await response.json();
        const events = () =>
          queryAll<{ id: string; eventType: string }>(
            "SELECT id,eventType FROM events WHERE shelter_schedule_id=? ORDER BY id",
            [id],
          );
        const initial = await events();
        expect(initial.map((e) => e.eventType).sort()).toEqual(types);
        const action = (name: string) =>
          page
            .getByTestId("schedule-" + name + "-" + id)
            .first()
            .click();
        await action("details");
        await expect(page.getByTestId("schedule-details-dialog")).toContainText(lesson);
        await page.keyboard.press("Escape");
        await action("edit");
        await field("lesson").fill(lesson + " atualizado");
        const saved = page.waitForResponse(
          (r) => r.url().endsWith("/shelter-schedules/" + id) && r.request().method() === "PUT",
        );
        await field("submit").click();
        expect((await saved).status()).toBe(200);
        expect(await events()).toEqual(initial);
        expect(
          await countRows("shelter_schedules", {
            id,
            lessonContent: lesson + " atualizado",
            team_id: cast.teamIds.one,
          }),
        ).toBe(1);
        await action("delete");
        await page.getByTestId("schedule-delete-confirm").click();
        await expect(page.getByTestId("schedule-delete-dialog")).toBeHidden();
        await expect.poll(events).toEqual([]);
        expect(await countRows("shelter_schedules", { id })).toBe(0);
      }
    } finally {
      await cleanupData(() => disposeFlowCast(request, cast));
    }
  });
}
