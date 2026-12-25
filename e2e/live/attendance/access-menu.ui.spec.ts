import { expect, test, seedBrowserSession } from "../support/live";
import { withFlagsOff } from "../support/flags";
import { cleanupData } from "../support/keep-data";
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from "./flow-support";
import { createActor } from "../users/support";

test("menu de agenda e presença, vínculos e redirecionamentos por papel", async ({
  authenticatedPage: admin,
  browser,
  request,
}, info) => {
  test.setTimeout(540000);
  const cast = await buildFlowCast(request, "access");
  try {
    const teamId = cast.teamIds.one;
    const scheduleId = await createSchedule(request, cast.adminToken, {
      teamId,
      visitNumber: 8,
      lesson: cast.shelterName,
      meetingDate: dayOffset(-3).iso,
      visitDate: dayOffset(-1).iso,
    });
    const unlinked = await createActor(request, cast.adminToken, "leader", "livre");
    const alone = await createActor(request, cast.adminToken, "member", "avulso");
    cast.actors.push(unlinked, alone);
    for (const [label, actor] of [
      ["admin", null],
      ["leader", cast.leaderOne],
      ["leader-free", unlinked],
      ["member", cast.memberOne],
      ["member-free", alone],
      ["guest", null],
    ] as const) {
      const tab =
        label === "admin"
          ? admin
          : await browser.newPage({ baseURL: info.project.use.baseURL, viewport: { width: 1440, height: 900 } });
      try {
        if (actor)
          await seedBrowserSession(tab, {
            userId: actor.id,
            accessToken: actor.token,
            refreshToken: actor.refreshToken,
          });
        const schedule = tab.getByTestId("admin-sidebar-item-schedules");
        const attendance = tab.getByTestId("admin-sidebar-item-attendance");
        const target = "/adm/presenca/equipes/" + teamId;
        const root = new URL("/", info.project.use.baseURL).href;
        if (label === "guest" || label.startsWith("member")) {
          for (const path of [
            "/adm/agendamentos",
            "/adm/presenca/lancar",
            "/adm/presenca/consultar",
            target,
            "/presenca?teamId=" + teamId,
          ]) {
            await tab.goto(path);
            await expect(tab).toHaveURL(label === "guest" ? /\/login$/ : root, { timeout: 45000 });
            await expect(schedule).toHaveCount(0);
            await expect(attendance).toHaveCount(0);
            await expect(tab.getByTestId("team-attendance-page")).toHaveCount(0);
          }
          continue;
        }
        await tab.goto("/adm/presenca/pendencias");
        await expect(tab.getByTestId("pendings-page")).toBeVisible({ timeout: 45000 });
        const toggle = tab.getByTestId("admin-sidebar-group-toggle-shelters-and-visits");
        if (!(await schedule.isVisible())) await toggle.click();
        await schedule.click();
        await expect(tab).toHaveURL(/\/adm\/agendamentos$/);
        if (label === "leader-free")
          await expect(tab.getByText("Nenhum abrigo vinculado", { exact: true })).toBeVisible({ timeout: 45000 });
        if (label === "leader") await expect(tab.getByText(/Olá, Líder!/)).toBeVisible();
        await attendance.click();
        await expect(tab).toHaveURL(/\/adm\/presenca\/lancar$/);
        if (label === "leader-free") {
          await tab.goto(target);
          await expect(tab.getByTestId("attendance-team-route")).toContainText(
            "Equipe não encontrada ou indisponível",
            { timeout: 45000 },
          );
          await expect(tab.getByTestId("team-attendance-member-" + cast.memberOne.id)).toHaveCount(0);
          continue;
        }
        for (const [suffix, destination] of [
          ["", "/adm/presenca/lancar"],
          ["?scheduleId=" + scheduleId + "&category=meeting", "/adm/presenca/lancar"],
          ["?teamId=" + teamId, target + "?tipo=visit"],
          ["?teamId=" + teamId + "&scheduleId=" + scheduleId, target + "?evento=" + scheduleId + "&tipo=visit"],
          [
            "?teamId=" + teamId + "&scheduleId=" + scheduleId + "&category=meeting",
            target + "?evento=" + scheduleId + "&tipo=meeting",
          ],
        ]) {
          await tab.goto("/presenca" + suffix);
          await expect(tab).toHaveURL(new URL(destination, root).href, { timeout: 45000 });
          if (destination.startsWith(target))
            await expect(tab.getByTestId("team-attendance-pending-count")).toHaveText("2 por marcar", {
              timeout: 45000,
            });
        }
        await withFlagsOff(request, cast.adminToken, ["shelter_schedule", "attendance_control"], async () => {
          await tab.goto("/adm/abrigos");
          await expect(tab.getByTestId("admin-sidebar-item-shelters")).toBeVisible({ timeout: 45000 });
          await expect(schedule).toHaveCount(0);
          await expect(attendance).toHaveCount(0);
        });
      } finally {
        if (tab !== admin) await tab.close();
      }
    }
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});
