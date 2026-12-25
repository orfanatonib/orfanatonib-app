import type { Page } from "@playwright/test";
import { API_URL } from "../../../playwright.live.config";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { authHeaders, expect, test } from "../support/live";
import { queryAll, countRows } from "../support/db";
import { cleanupData } from "../support/keep-data";
import { RUN_TAG } from "../support/factory";
import { ACTOR_PASSWORD } from "../users/support";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";

for (const [width, height] of [
  [1440, 900],
  [768, 1024],
  [360, 800],
]) {
  test(`mesma agenda do sino à correção do admin em ${width}x${height}`, async ({ browser, request }, info) => {
    test.setTimeout(720_000);
    const cast = await buildFlowCast(request, "reconcile");
    const teamId = cast.teamIds.one;
    const people = [cast.memberOne, cast.memberTwo, cast.memberThree, cast.leaderOne];
    const pages: Page[] = [];
    const login = async (email: string, password = ACTOR_PASSWORD) => {
      const page = await browser.newPage({
        baseURL: info.project.use.baseURL,
        viewport: { width, height },
        locale: "pt-BR",
        timezoneId: "America/Manaus",
      });
      pages.push(page);
      page.setDefaultNavigationTimeout(120_000);
      page.setDefaultTimeout(45_000);
      await page.goto("/login", { waitUntil: "commit" });
      await page.getByTestId("login-email").fill(email, { timeout: 120_000 });
      await page.getByTestId("login-password").fill(password);
      await page.getByTestId("login-submit").click();
      await expect(page).not.toHaveURL(/\/login/, { timeout: 45_000 });
      return page;
    };
    const capture = async (page: Page, role: string) => {
      if (process.env.CAMPAIGN_DIR)
        await page.screenshot({
          path: `${process.env.CAMPAIGN_DIR}/${role}-${page.viewportSize()?.width}.png`,
          animations: "disabled",
        });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    };
    let createdId: string | undefined;
    try {
      const move = await request.put(`${API_URL}/member-profiles/${cast.profileIds[cast.memberThree.id]}`, {
        headers: authHeaders(cast.adminToken),
        data: { shelterId: cast.shelterId, numberTeam: 1 },
      });
      expect(move.status()).toBe(200);
      const scheduleId = await createSchedule(request, cast.adminToken, {
        teamId,
        visitNumber: 7,
        meetingDate: dayOffset(-4).iso,
        visitDate: dayOffset(-2).iso,
        lesson: RUN_TAG,
      });
      createdId = scheduleId;
      console.log({ RUN_TAG, teamId, scheduleId, users: people.map((p) => p.id) });
      const rows = () =>
        queryAll<{ member_id: string; category: string; type: string }>(
          "SELECT member_id,category,type FROM attendance_records WHERE shelter_schedule_id=?",
          [scheduleId],
        );
      const check = async (corrected: boolean) => {
        const records = await rows();
        expect(records).toHaveLength(8);
        for (const [index, person] of people.entries()) {
          for (const category of ["meeting", "visit"]) {
            const absent = category === "meeting" ? index === 1 && !corrected : index === 0 || index === 2;
            expect(records).toContainEqual({ member_id: person.id, category, type: absent ? "absent" : "present" });
          }
        }
      };
      const member = await login(cast.memberOne.email);
      await member.goto("/");
      await member.getByTestId("notifications-button").click();
      await member.getByTestId("notifications-member-pendings").click();
      const items = member.getByTestId("attendance-pending-item");
      await expect(items).toHaveCount(2);
      await items.filter({ hasText: "Reunião" }).click();
      await capture(member, "member");
      const sent = member.waitForResponse(
        (r) => r.url().endsWith("/attendance/register") && r.request().method() === "POST",
      );
      await member.getByTestId("attendance-pending-submit").click();
      const response = await sent;
      expect(response.status()).toBe(201);
      expect(response.request().postDataJSON()).toMatchObject({ scheduleId, category: "meeting" });
      expect(await rows()).toEqual([{ member_id: cast.memberOne.id, category: "meeting", type: "present" }]);
      const leader = await login(cast.leaderOne.email);
      const route = `/adm/presenca/equipes/${teamId}?evento=${scheduleId}&tipo=meeting`;
      const mark = async (page: Page, id: string, name: string) =>
        page.getByTestId(`team-attendance-member-${id}`).getByRole("button", { name, exact: true }).click();
      const save = async (page: Page) => {
        const sentTeam = page.waitForResponse(
          (r) => r.url().endsWith("/attendance/register/team") && r.request().method() === "POST",
        );
        await page.getByTestId("team-attendance-submit").click();
        expect((await sentTeam).ok()).toBeTruthy();
        await expect(page.getByTestId("team-attendance-feedback")).toBeVisible();
      };
      await leader.goto(route);
      await expect(leader.getByTestId("team-attendance-page")).toBeVisible({ timeout: 90_000 });
      await expect(leader.getByTestId("team-attendance-existing")).toBeVisible({ timeout: 45_000 });
      await expect(leader.getByTestId("team-attendance-submit")).toBeDisabled();
      await expect(leader.getByTestId("team-attendance-present-count")).toHaveText("1 presente");
      await mark(leader, cast.memberTwo.id, "Faltou");
      await expect(leader.getByTestId("team-attendance-absent-count")).toHaveText("1 falta");
      await leader.getByRole("button", { name: "Trocar equipe" }).click();
      await leader.getByRole("button", { name: "Continuar editando" }).click();
      await expect(leader.getByTestId("team-attendance-absent-count")).toHaveText("1 falta");
      await leader.getByRole("button", { name: "Marcar pendentes como presentes" }).click();
      await expect(leader.getByTestId("team-attendance-pending-count")).toHaveText("0 por marcar");
      await capture(leader, "leader");
      await save(leader);
      await leader.getByRole("button", { name: "Visitas", exact: true }).click();
      await expect(leader.getByTestId("team-attendance-existing")).toBeHidden();
      await expect(leader.getByTestId("team-attendance-submit")).toBeDisabled();
      await expect(leader.getByTestId("team-attendance-pending-count")).toHaveText("3 por marcar");
      await mark(leader, cast.memberTwo.id, "Faltou");
      await leader.getByRole("button", { name: "Reuniões", exact: true }).click();
      await leader.getByRole("button", { name: "Sair sem salvar", exact: true }).click();
      await expect(leader.getByTestId("team-attendance-existing")).toBeVisible();
      await leader.getByRole("button", { name: "Visitas", exact: true }).click();
      await expect(leader.getByTestId("team-attendance-pending-count")).toHaveText("3 por marcar");
      for (const person of [cast.memberOne, cast.memberThree]) await mark(leader, person.id, "Faltou");
      await mark(leader, cast.memberTwo.id, "Presente");
      const note = leader.getByTestId(`team-attendance-member-${cast.memberOne.id}`);
      await note.getByRole("button", { name: "Adicionar observação" }).click();
      await note.getByRole("textbox").fill(RUN_TAG);
      await save(leader);
      // A liderança não cria perfil de membro. O líder lança a própria frequência separadamente.
      for (const category of ["meeting", "visit"]) {
        const own = await request.post(`${API_URL}/attendance/register`, {
          headers: authHeaders(cast.leaderOne.token),
          data: { scheduleId, category, type: "present" },
        });
        expect(own.status()).toBe(201);
      }
      await check(false);
      console.log("MySQL: 8 rows, meeting 3/1, visit 2/2");
      const admin = await login(LIVE_ACCOUNTS.admin.email, LIVE_ACCOUNTS.admin.password);
      await admin.goto(route);
      await expect(admin.getByTestId("team-attendance-page")).toBeVisible({ timeout: 90_000 });
      await expect(admin.getByTestId("team-attendance-existing")).toBeVisible({ timeout: 45_000 });
      await mark(admin, cast.memberTwo.id, "Presente");
      await capture(admin, "admin");
      await save(admin);
      await check(true);
      console.log("MySQL: 8 rows, meeting 4/0, visit 2/2");
      await member.goto("/adm/presenca/pendencias");
      await expect(member.getByTestId("pendings-empty")).toBeVisible({ timeout: 90_000 });
      await leader.reload();
      await expect(leader.getByTestId("team-attendance-page")).toBeVisible({ timeout: 90_000 });
      await expect(leader.getByTestId("team-attendance-existing")).toBeVisible({ timeout: 45_000 });
      await check(true);
      const history = await queryAll<{
        id: string;
        category: string;
        type: string;
        name: string;
        comment: string | null;
      }>(
        "SELECT r.id,r.category,r.type,u.name,r.comment FROM attendance_records r JOIN users u ON u.id=r.member_id WHERE r.shelter_schedule_id=?",
        [scheduleId],
      );
      expect(history.filter((record) => record.comment === RUN_TAG)).toHaveLength(1);
      for (const page of [leader, admin]) {
        await page.goto("/adm/presenca/consultar");
        const apply = page.getByRole("button", { name: "Aplicar", exact: true });
        await page.getByLabel("De", { exact: true }).fill(dayOffset(-4).iso);
        await page.getByLabel("Até", { exact: true }).fill(dayOffset(-5).iso);
        await expect(apply).toBeDisabled();
        await expect(page.getByText("A data final deve ser igual ou posterior à inicial.")).toBeVisible();
        await page.getByLabel("Até", { exact: true }).fill(dayOffset(-2).iso);
        await apply.click({ timeout: 90_000 });
        await page.getByLabel("Buscar abrigo, equipe ou conteúdo").fill(cast.shelterName);
        for (const category of ["meeting", "visit"]) {
          const key = `${scheduleId}-${category}`;
          const view = page
            .getByTestId(`attendance-history-view-${key}`)
            .or(page.getByTestId(`attendance-history-card-view-${key}`));
          await view.click({ timeout: 90_000 });
          const dialog = page.getByTestId("attendance-history-detail-dialog");
          await expect(dialog.getByTestId(/^attendance-history-detail-record-/)).toHaveCount(4);
          for (const record of history.filter((item) => item.category === category)) {
            const item = dialog.getByTestId(`attendance-history-detail-record-${record.id}`);
            await expect(item).toContainText(record.name);
            await expect(item).toContainText(record.type === "present" ? "Presente" : "Faltou");
            if (record.comment) await expect(item).toContainText(record.comment);
          }
          await expect(dialog.getByTestId("attendance-history-detail-open-team")).toBeVisible();
          await capture(page, `${page === admin ? "admin" : "leader"}-history-${category}`);
          await dialog.getByTestId("attendance-history-detail-close").click();
        }
      }
    } finally {
      await Promise.all(pages.map((page) => page.close()));
      await cleanupData(async () => {
        await disposeFlowCast(request, cast);
        if (createdId) expect(await countRows("attendance_records", { shelter_schedule_id: createdId })).toBe(0);
      });
    }
  });
}
