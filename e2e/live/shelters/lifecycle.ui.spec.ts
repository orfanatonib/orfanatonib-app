import { auditEventId } from "../support/shelter-audit";
import type { BrowserContext, Page } from "@playwright/test";
import { API_URL, APP_URL } from "../../../playwright.live.config";
import { authHeaders, expect, test } from "../support/live";
import { queryOne, countRows } from "../support/db";
import { flagEnabled } from "../support/flags";
import { RUN_TAG } from "../support/factory";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { ACTOR_PASSWORD } from "../users/support";
import { shelterScreenshot } from "../support/shelter-screenshot";
import { expectNoBrokenRefs, expectNoOrphans } from "../support/s3";
import {
  buildFlowCast,
  createSchedule,
  dayOffset,
  disposeFlowCast,
} from "../attendance/flow-support";
import { payload } from "../visit-reports/support";
import { mediaCount, routesCount } from "./support";

test("@responsive jornada contínua de abrigo, pagelas, frequência e relatório", async ({
  browser,
  request,
  viewport,
  isMobile,
}) => {
  test.setTimeout(480_000);
  const contexts: BrowserContext[] = [];
  const mutations = new Map<string, string>();
  const track = (action: string, requestId: string) => {
    if (!mutations.has(action)) mutations.set(action, requestId);
  };
  const cast = await buildFlowCast(request, "jornada", true, track);
  const teamId = cast.teamIds.one;
  const adminHeaders = authHeaders(cast.adminToken);
  const leaderHeaders = authHeaders(cast.leaderOne.token);
  const memberHeaders = authHeaders(cast.memberOne.token);
  const flags = new Set<string>();
  const open = async (account?: { email: string; password?: string }) => {
    const context = await browser.newContext({
      baseURL: APP_URL,
      viewport,
      isMobile,
      hasTouch: isMobile,
    });
    contexts.push(context);
    const page = await context.newPage();
    if (account) {
      await page.goto("/login");
      await page.getByTestId("login-email").fill(account.email);
      await page
        .getByTestId("login-password")
        .fill(account.password ?? ACTOR_PASSWORD);
      const login = page.waitForResponse(
        (r) =>
          r.url().endsWith("/auth/login") && r.request().method() === "POST",
      );
      await page.getByTestId("login-submit").click();
      expect((await login).ok()).toBeTruthy();
      await expect(page).not.toHaveURL(/\/login/);
    }
    return page;
  };
  const shot = async (
    page: Page,
    path: string,
    marker: string,
    role: string,
  ) => {
    await page.goto(path);
    await expect(page.getByTestId(marker)).toBeVisible();
    await page.getByTestId(marker).scrollIntoViewIfNeeded();
    await page
      .getByTestId(marker)
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "instant" }),
      );
    await shelterScreenshot(
      page,
      path.slice(1).replaceAll("/", "-") || "home",
      "lista",
      role,
    );
  };
  let shelteredId = "";
  try {
    for (const key of [
      "observability_audit",
      "shelter_pages",
      "shelter_address",
      "home_shelters_public",
      "public_registration",
      "sheltered_area",
      "pagelas_management",
      "accepted_christs",
      "visit_reports",
      "events_section",
    ]) {
      if (await flagEnabled(key)) continue;
      const res = await request.patch(`${API_URL}/feature-flags/${key}`, {
        headers: adminHeaders,
        data: { enabled: true },
      });
      expect(res.ok()).toBeTruthy();
      flags.add(key);
    }
    const [admin, leader, member, guest] = await Promise.all([
      open(LIVE_ACCOUNTS.admin),
      open(cast.leaderOne),
      open(cast.memberOne),
      open(),
    ]);
    expect(await mediaCount(cast.shelterId)).toBe(1);
    await expectNoBrokenRefs();
    const route = await queryOne<{ path: string }>(
      "SELECT path FROM routes WHERE entityId=? AND entityType='shelterPage'",
      [cast.shelterId],
    );
    if (!route) throw new Error("Rota do abrigo ausente");
    const slug = new URL(route.path, APP_URL).pathname;
    await guest.goto(slug);
    await expect(guest.getByTestId("login-email")).toBeVisible();
    expect(
      (await request.get(`${API_URL}/shelters/${cast.shelterId}`)).status(),
    ).toBe(401);
    for (const [role, page] of [
      ["admin", admin],
      ["member", member],
    ] as const) {
      await page.goto(slug);
      const totals = await queryOne<{
        teams: number;
        leaders: number;
        members: number;
      }>(
        `SELECT COUNT(DISTINCT t.id) teams, COUNT(DISTINCT l.leader_id) leaders, COUNT(DISTINCT m.id) members
        FROM teams t LEFT JOIN leader_teams l ON l.team_id=t.id LEFT JOIN member_profiles m ON m.team_id=t.id
        WHERE t.shelter_id=?${role === "member" ? " AND m.user_id=?" : ""}`,
        role === "member"
          ? [cast.shelterId, cast.memberOne.id]
          : [cast.shelterId],
      );
      expect(totals).toEqual(
        role === "admin"
          ? { teams: 2, leaders: 2, members: 3 }
          : { teams: 1, leaders: 1, members: 1 },
      );
      for (const key of ["teams", "leaders", "members"] as const) {
        await expect(page.getByTestId(`shelter-stat-${key}`)).toContainText(
          String(totals?.[key]),
        );
      }
      await expect
        .poll(() =>
          page
            .getByRole("img", { name: cast.shelterName, exact: true })
            .evaluate((el) => (el as HTMLImageElement).naturalWidth),
        )
        .toBe(800);
      await shelterScreenshot(page, "abrigo", "detalhes", role);
    }
    await shot(guest, "/", "home-shelters-section", "anonimo");
    await guest.goto("/cadastrar");
    await guest.getByLabel("Você é").click();
    const listing = guest.waitForResponse(
      (r) =>
        r.url().includes("/shelters/list-teams") &&
        r.request().method() === "GET",
    );
    await guest.getByTestId("register-role-member").click();
    expect(await (await listing).text()).toContain(teamId);
    await shelterScreenshot(guest, "cadastrar", "equipes", "anonimo");
    await admin.goto("/adm/abrigos");
    await admin.getByTestId("shelters-toolbar-search").fill(cast.shelterName);
    const view = admin.getByTestId(
      isMobile
        ? `shelters-card-view-${cast.shelterId}`
        : `view-shelter-button-${cast.shelterId}`,
    );
    await expect(view).toBeVisible();
    await shelterScreenshot(admin, "abrigos", "busca", "admin");
    await view.evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "instant" }),
    );
    await expect(view).toBeInViewport({ ratio: 1 });
    const [detail] = await Promise.all([
      admin.waitForResponse(
        (response) =>
          response.url() === `${API_URL}/shelters/${cast.shelterId}` &&
          response.request().method() === "GET",
      ),
      view.click(),
    ]);
    expect(detail.status()).toBe(200);
    const selected = (await detail.json()) as { id: string };
    expect(selected.id).toBe(cast.shelterId);
    await expect(admin.getByTestId("shelter-view-dialog")).toContainText(
      cast.shelterName,
    );
    await shelterScreenshot(admin, "abrigos", "detalhes", "admin", false);
    await leader.goto("/adm/abrigos");
    await expect(
      leader.getByText(cast.shelterName, { exact: false }).first(),
    ).toBeVisible();
    await shelterScreenshot(leader, "abrigos", "vinculado", "leader");
    const name = `Acolhido ${RUN_TAG}`;
    const child = await request.post(`${API_URL}/sheltered`, {
      headers: leaderHeaders,
      data: { name, gender: "M", shelterId: cast.shelterId },
    });
    track("sheltered", child.headers()["x-request-id"]);
    expect(child.status(), await child.text()).toBe(201);
    shelteredId = ((await child.json()) as { id: string }).id;
    await leader.goto("/adm/acolhidos");
    await leader.getByTestId("sheltered-toolbar-search").fill(name);
    await expect(leader.getByText(name).first()).toBeVisible();
    await shelterScreenshot(leader, "acolhidos", "busca", "leader");
    await member.goto("/area-dos-acolhidos");
    await expect(member.getByText(name).first()).toBeVisible();
    await shelterScreenshot(member, "area-acolhidos", "vinculado", "member");
    const day = dayOffset(-2).iso;
    const pagela = await request.post(`${API_URL}/pagelas`, {
      headers: memberHeaders,
      data: {
        shelteredId,
        memberProfileId: cast.profileIds[cast.memberOne.id],
        referenceDate: day,
        year: Number(day.slice(0, 4)),
        visit: 7,
        present: true,
        notes: RUN_TAG,
      },
    });
    expect(pagela.status(), await pagela.text()).toBe(201);
    const decision = await request.post(`${API_URL}/accepted-christs`, {
      headers: memberHeaders,
      data: { shelteredId, decision: "ACCEPTED" },
    });
    expect(decision.ok(), await decision.text()).toBeTruthy();
    await member.goto(`/area-dos-acolhidos/${shelteredId}`);
    await expect(member.getByText(name).first()).toBeVisible();
    await shelterScreenshot(member, "area-acolhidos", "pagelas", "member");
    await admin.goto("/adm/pagelas");
    await admin.getByTestId("pagelas-toolbar-search").fill(cast.shelterName);
    for (const [level, id] of [
      ["abrigos", cast.shelterId],
      ["acolhidos", shelteredId],
    ]) {
      const card = admin.getByTestId(`pagelas-card-open-${id}`);
      await expect(card).toBeVisible();
      if (level === "acolhidos")
        await expect(admin.getByTestId(`pagelas-card-joined-${id}`)).toHaveText(
          "Entrada —",
        );
      await shelterScreenshot(admin, "pagelas", level, "admin");
      await card.click();
    }
    await expect(
      admin.getByTestId(
        `pagelas-card-title-${((await pagela.json()) as { id: string }).id}`,
      ),
    ).toBeVisible();
    await shelterScreenshot(admin, "pagelas", "registros", "admin");
    const scheduleId = await createSchedule(
      request,
      cast.leaderOne.token,
      {
        teamId,
        visitNumber: 7,
        meetingDate: dayOffset(-4).iso,
        visitDate: day,
        lesson: RUN_TAG,
      },
      (id) => track("schedule", id),
    );
    expect(await countRows("events", { shelter_schedule_id: scheduleId })).toBe(
      2,
    );
    await leader.goto("/adm/agendamentos");
    await leader
      .getByTestId("shelter-schedule-toolbar-search")
      .fill(cast.shelterName);
    await expect(
      leader.getByTestId(`shelter-schedule-card-${scheduleId}`),
    ).toBeVisible();
    await shelterScreenshot(leader, "agendamentos", "duplo", "leader");
    await leader.goto("/adm/presenca/lancar");
    await leader
      .getByTestId("attendance-register-toolbar-search")
      .fill(cast.shelterName);
    const team = leader.getByTestId(`attendance-team-${teamId}`);
    await expect(team).toBeVisible();
    await shelterScreenshot(leader, "presenca", "lancar", "leader");
    await team.click();
    for (const [category, title] of [
      ["meeting", "Reuniões"],
      ["visit", "Visitas"],
    ]) {
      if (category === "visit") {
        await member.goto("/adm/presenca/pendencias");
        await member
          .getByRole("button")
          .filter({ hasText: cast.shelterName })
          .filter({ hasText: "Visita" })
          .click();
        await member
          .getByTestId("attendance-personal-dialog")
          .locator('button[type="submit"]')
          .click();
        await expect(
          member.getByTestId("attendance-personal-dialog"),
        ).toBeHidden();
      }
      await leader.getByRole("button", { name: title, exact: true }).click();
      const first = leader.getByTestId(
        `team-attendance-member-${cast.memberOne.id}`,
      );
      const second = leader.getByTestId(
        `team-attendance-member-${cast.memberTwo.id}`,
      );
      await expect(first).toBeVisible();
      await shelterScreenshot(leader, "presenca", category, "leader");
      if (category === "meeting")
        await first
          .getByRole("button", { name: "Presente", exact: true })
          .click();
      await second
        .getByRole("button", {
          name: category === "meeting" ? "Faltou" : "Presente",
          exact: true,
        })
        .click();
      const post = leader.waitForResponse(
        (r) =>
          r.url().endsWith("/attendance/register/team") &&
          r.request().method() === "POST",
      );
      const bar = leader.getByTestId("team-attendance-save-bar");
      await bar.scrollIntoViewIfNeeded();
      await expect(bar).toBeInViewport({ ratio: 1 });
      await shelterScreenshot(
        leader,
        "presenca",
        `${category}-salvar`,
        "leader",
      );
      await leader.getByTestId("team-attendance-submit").click();
      const saved = await post;
      expect(saved.ok()).toBeTruthy();
      track(category, saved.headers()["x-request-id"]);
      await expect(
        leader.getByTestId("team-attendance-feedback"),
      ).toBeVisible();
      expect(
        await countRows("attendance_records", {
          shelter_schedule_id: scheduleId,
          category,
        }),
      ).toBe(2);
    }
    await leader.goto("/adm/presenca/consultar");
    for (const category of ["meeting", "visit"])
      await expect(
        leader.getByTestId(
          `attendance-history-event-${scheduleId}-${category}`,
        ),
      ).toBeVisible();
    await shelterScreenshot(leader, "presenca", "historico", "leader");
    const own = await request.get(
      `${API_URL}/attendance/stats?teamId=${teamId}`,
      { headers: memberHeaders },
    );
    expect(await own.json()).toMatchObject({
      presentCount: 2,
      pendingCount: 0,
      totalEvents: 2,
    });
    const all = await request.get(
      `${API_URL}/attendance/leader/stats/team/${teamId}`,
      { headers: leaderHeaders },
    );
    expect(await all.json()).toMatchObject({
      presentCount: 3,
      absentCount: 1,
      pendingCount: 0,
      totalEvents: 2,
    });
    const pending = async () =>
      (
        (await (
          await request.get(`${API_URL}/attendance/pending/all`, {
            headers: leaderHeaders,
          })
        ).json()) as { visitReportPendings: unknown[] }
      ).visitReportPendings;
    expect(JSON.stringify(await pending())).toContain(scheduleId);
    await leader.goto("/adm/relatorios/pendencias");
    await expect(
      leader.getByText(cast.shelterName, { exact: false }).first(),
    ).toBeVisible();
    await shelterScreenshot(leader, "relatorios", "pendentes", "leader");
    const report = await request.post(`${API_URL}/visit-reports`, {
      headers: leaderHeaders,
      data: payload({
        scheduleId,
        observation: RUN_TAG,
        teamMembersPresent: 2,
      }),
    });
    expect(report.ok(), await report.text()).toBeTruthy();
    expect(await pending()).toEqual([]);
    await leader.goto("/adm/relatorios-visita");
    await expect(
      leader.getByTestId(
        `visit-reports-card-title-${((await report.json()) as { id: string }).id}`,
      ),
    ).toBeVisible();
    await shelterScreenshot(leader, "relatorios", "enviado", "leader");
    await admin.goto("/adm/observabilidade-auditoria");
    await admin.getByTestId("observability-audit-tab-audit").click();
    await expect(admin.getByTestId("audit-records-table")).toBeVisible();
    await shelterScreenshot(admin, "auditoria", "eventos", "admin");
    const requestId = report.headers()["x-request-id"];
    const eventId = await auditEventId(requestId);
    for (const action of [
      "shelter",
      "assignment",
      "sheltered",
      "schedule",
      "meeting",
      "visit",
    ]) {
      await test.step(`DynamoDB local confirma ${action}`, async () => {
        await auditEventId(mutations.get(action) ?? "");
      });
    }
    const filter = admin
      .getByTestId("audit-records-toolbar")
      .getByLabel("ID da requisição", { exact: true });
    if (!(await filter.isVisible()))
      await admin.locator('button[aria-controls="audit-advanced"]').click();
    const filteredAudit = admin.waitForResponse(
      (r) =>
        new URL(r.url()).searchParams.get("requestId") === requestId && r.ok(),
    );
    await filter.fill(requestId);
    await filteredAudit;
    const row = admin.getByTestId(`audit-record-row-${eventId}`);
    await expect(row).toBeVisible();
    await row.scrollIntoViewIfNeeded();
    await shelterScreenshot(admin, "auditoria", "relatorio", "admin");
    expect(
      (
        await request.delete(`${API_URL}/shelter-schedules/${scheduleId}`, {
          headers: adminHeaders,
        })
      ).ok(),
    ).toBeTruthy();
    for (const table of ["events", "attendance_records"])
      expect(await countRows(table, { shelter_schedule_id: scheduleId })).toBe(
        0,
      );
  } finally {
    await Promise.all(contexts.map((c) => c.close()));
    for (const key of flags)
      await request.patch(`${API_URL}/feature-flags/${key}`, {
        headers: adminHeaders,
        data: { enabled: false },
      });
    if (shelteredId)
      await request.delete(`${API_URL}/sheltered/${shelteredId}`, {
        headers: adminHeaders,
      });
    await disposeFlowCast(request, cast);
  }
  expect(await routesCount(cast.shelterId)).toBe(0);
  await expectNoOrphans();
  await expectNoBrokenRefs();
});
