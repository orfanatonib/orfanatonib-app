import { shelterScreenshot } from "../support/shelter-screenshot";
import { expect, test } from "../support/live";
import { queryOne } from "../support/db";
import { RUN_TAG } from "../support/factory";
import { cleanupData } from "../support/keep-data";
import { ACTOR_PASSWORD } from "../users/support";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

for (const surface of ["sino", "sino inverso", "pendências"]) {
  test(`@responsive ${surface} distingue reunião e visita da mesma agenda`, async ({ page, request }) => {
    const cast = await buildFlowCast(request, "dupla");
    try {
      const scheduleId = await createSchedule(request, cast.adminToken, {
        teamId: cast.teamIds.one,
        visitNumber: 7,
        meetingDate: dayOffset(-4).iso,
        visitDate: dayOffset(-2).iso,
        lesson: `Dupla ${RUN_TAG}`,
      });
      await page.goto("/login");
      await page.getByTestId("login-email").fill(cast.memberOne.email);
      await page.getByTestId("login-password").fill(ACTOR_PASSWORD);
      await page.getByTestId("login-submit").click();
      await expect(page).not.toHaveURL(/\/login/);
      await page.goto(surface.startsWith("sino") ? "/" : "/adm/presenca/pendencias");
      const reverse = surface === "sino inverso";
      const order = reverse ? (["visit", "meeting"] as const) : (["meeting", "visit"] as const);
      for (const [index, category] of order.entries()) {
        const label = category === "meeting" ? "Reunião" : "Visita";
        const count = 2 - index;
        const bell = surface.startsWith("sino");
        if (bell) {
          await page.getByTestId("notifications-button").click();
          await page.getByTestId("notifications-member-pendings").click();
          const items = page.getByTestId("attendance-pending-item");
          await expect(items).toHaveCount(count);
          const item = items.filter({ hasText: label });
          await expect(item).toContainText(dayOffset(category === "meeting" ? -4 : -2).br);
          await item.click();
        } else {
          await page.getByRole("button").filter({ hasText: cast.shelterName }).filter({ hasText: label }).click();
        }
        const submit = bell
          ? page.getByTestId("attendance-pending-submit")
          : page.getByTestId("attendance-personal-dialog").locator('button[type="submit"]');
        await expect(submit).toBeVisible();
        const absent = reverse && category === "visit";
        if (absent) {
          await page.getByRole("button", { name: "Falta", exact: true }).click();
          await page.getByRole("textbox", { name: "Motivo da falta" }).fill(RUN_TAG);
        }
        await shelterScreenshot(
          page,
          reverse ? "sino-inverso" : bell ? "sino" : "pendencias",
          category,
          "member",
          false,
        );
        await expect(submit).toBeInViewport({ ratio: 1 });
        const post = page.waitForResponse(
          (r) => r.url().endsWith("/attendance/register") && r.request().method() === "POST",
        );
        await submit.click();
        const response = await post;
        expect(response.request().postDataJSON()).toMatchObject({
          scheduleId,
          category,
          type: absent ? "absent" : "present",
        });
        expect(response.ok()).toBeTruthy();
        const rows = await queryOne<{ meeting: number; visit: number; total: number }>(
          "SELECT COUNT(IF(category = 'meeting', 1, NULL)) meeting, COUNT(IF(category = 'visit', 1, NULL)) visit, COUNT(*) total FROM attendance_records WHERE member_id = ? AND shelter_schedule_id = ?",
          [cast.memberOne.id, scheduleId],
        );
        expect(rows).toEqual({
          meeting: Number(index === 1 || category === "meeting"),
          visit: Number(index === 1 || category === "visit"),
          total: index + 1,
        });
        if (reverse) {
          expect(
            await queryOne<{ type: string; comment: string }>(
              "SELECT type, comment FROM attendance_records WHERE member_id=? AND shelter_schedule_id=? AND category='visit'",
              [cast.memberOne.id, scheduleId],
            ),
          ).toEqual({ type: "absent", comment: RUN_TAG });
        }
        await expect(page.getByTestId(bell ? "attendance-pending-submit" : "attendance-personal-dialog")).toBeHidden();
        if (!bell && category === "meeting") {
          const notice = page
            .getByTestId("global-notification")
            .filter({ hasText: "Presença registrada com sucesso!" });
          await expect(notice).toBeVisible();
          await shelterScreenshot(page, "pendencias", "sucesso", "member", false);
          const contrast = await notice.evaluate((element) => {
            function luminance(color: string) {
              const [r, g, b] = (color.match(/\d+/g) ?? []).map((channel) => {
                const value = Number(channel) / 255;
                return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
              });
              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            }
            const message = element.querySelector('[data-testid="global-notification-message"]');
            if (!message) throw new Error("Mensagem ausente");
            const fg = luminance(getComputedStyle(message).color);
            const bg = luminance(getComputedStyle(element).backgroundColor);
            return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
          });
          expect(contrast).toBeGreaterThanOrEqual(4.5);
          await expect(notice).toBeHidden();
        }
      }
      await page.reload();
      if (surface.startsWith("sino")) {
        await page.getByTestId("notifications-button").click();
        await expect(page.getByTestId("notifications-menu")).toBeVisible();
        await expect(page.getByTestId("notifications-member-pendings")).toHaveCount(0);
      } else {
        await expect(page.getByTestId("pendings-empty")).toBeVisible();
      }
    } finally {
      await cleanupData(() => disposeFlowCast(request, cast));
    }
  });
}
