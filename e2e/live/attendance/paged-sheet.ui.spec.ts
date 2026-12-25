import { API_URL } from "../../../playwright.live.config";
import { authHeaders, test, expect } from "../support/live";
import { queryOne, countRows } from "../support/db";
import { RUN_TAG } from "../support/factory";
import { cleanupData } from "../support/keep-data";
import { createActor } from "../users/support";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

test("a chamada com 109 integrantes carrega duas páginas da API e salva na décima tela", async ({
  authenticatedPage: page,
  request,
}) => {
  test.setTimeout(900_000);
  const cast = await buildFlowCast(request, "paged");
  try {
    const teamId = cast.teamIds.one;
    for (let n = 0; n < 107; n++) {
      const person = await createActor(request, cast.adminToken, "member", `paged-${n}`);
      cast.actors.push(person);
      const profile = await queryOne<{ id: string }>("SELECT id FROM member_profiles WHERE user_id=?", [person.id]);
      expect(profile).toBeTruthy();
      const linked = await request.put(`${API_URL}/member-profiles/${profile?.id}`, {
        headers: authHeaders(cast.adminToken),
        data: { shelterId: cast.shelterId, numberTeam: 1 },
      });
      expect(linked.status()).toBe(200);
    }
    const id = await createSchedule(request, cast.adminToken, {
      teamId,
      visitNumber: 1,
      meetingDate: dayOffset(-1).iso,
      lesson: RUN_TAG,
    });
    const where = { shelter_schedule_id: id, category: "meeting" };
    await page.goto(`/adm/presenca/equipes/${teamId}?evento=${id}&tipo=meeting`);
    const sheet = page.getByTestId("team-attendance-page");
    const rows = sheet.getByTestId(/^team-attendance-member-/);
    await expect(rows).toHaveCount(12, { timeout: 60_000 });
    await expect(sheet.getByTestId("team-attendance-pending-count")).toHaveText("109 por marcar");
    const search = sheet.getByRole("textbox", { name: "Buscar membro" });
    await search.fill(RUN_TAG);
    await expect(sheet.getByTestId("team-attendance-no-members")).toContainText("Nenhum membro corresponde à busca");
    await search.clear();
    await expect(rows).toHaveCount(12);
    await sheet.getByRole("button", { name: "Marcar pendentes como presentes" }).click();
    const save = sheet.getByTestId("team-attendance-submit");
    await expect(sheet.getByTestId("team-attendance-present-count")).toHaveText("109 presentes");
    await save.dblclick();
    await expect(sheet.getByTestId("team-attendance-feedback")).toBeVisible();
    expect(await countRows("attendance_records", { ...where, type: "present" })).toBe(109);
    const last = sheet.getByRole("button", { name: /^(go to page|ir para (a )?página) 10$/i });
    const next = page.waitForResponse(
      (response) => {
        const url = new URL(response.url());
        return (
          url.pathname.endsWith("/attendance/records") &&
          url.searchParams.get("page") === "2" &&
          url.searchParams.get("scheduleId") === id &&
          url.searchParams.get("category") === "meeting"
        );
      },
      { timeout: 60000 },
    );
    await page.reload();
    expect((await (await next).json()).data).toHaveLength(9);
    await expect(sheet.getByTestId("team-attendance-present-count")).toHaveText("109 presentes");
    await expect(sheet.getByTestId("team-attendance-existing")).toBeVisible({ timeout: 60_000 });
    await last.click();
    await expect(rows).toHaveCount(1);
    await expect(rows.getByRole("button", { name: "Presente", exact: true })).toHaveAttribute("aria-pressed", "true");
    await rows.getByRole("button", { name: "Faltou", exact: true }).click();
    await rows.getByRole("button", { name: "Adicionar observação" }).click();
    await rows.getByRole("textbox").fill(RUN_TAG);
    await page.context().setOffline(true);
    try {
      await save.click();
      await expect(sheet.getByTestId("team-attendance-error")).toBeVisible();
      expect(await countRows("attendance_records", { ...where, type: "present" })).toBe(109);
      await expect(rows.getByRole("textbox")).toHaveValue(RUN_TAG);
    } finally {
      await page.context().setOffline(false);
    }
    await save.click();
    await expect(sheet.getByTestId("team-attendance-feedback")).toBeVisible();
    expect(await countRows("attendance_records", where)).toBe(109);
    expect(await countRows("attendance_records", { ...where, type: "absent", comment: RUN_TAG })).toBe(1);
    expect(await countRows("attendance_records", { shelter_schedule_id: id, category: "visit" })).toBe(0);
    await sheet.getByRole("button", { name: "Visitas", exact: true }).click();
    await expect(sheet.getByTestId("team-attendance-no-events")).toContainText("Nenhuma visita agendada");
    await page.goto(`/adm/presenca/equipes/${cast.teamIds.two}?tipo=meeting`);
    await expect(sheet.getByTestId("team-attendance-no-events")).toContainText("Nenhuma reunião agendada", {
      timeout: 60_000,
    });
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
