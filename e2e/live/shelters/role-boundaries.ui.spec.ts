import type { Browser, Page } from "@playwright/test";
import { API_URL, APP_URL } from "../../../playwright.live.config";
import { authHeaders, expect, test } from "../support/live";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { ACTOR_PASSWORD, createActor, removeActors } from "../users/support";
import { shelterScreenshot } from "../support/shelter-screenshot";
import {
  buildFlowCast,
  disposeFlowCast,
  type FlowCast,
} from "../attendance/flow-support";
import { RUN_TAG } from "../support/factory";

async function asUser(
  browser: Browser,
  page: Page,
  email: string,
  work: (actor: Page) => Promise<void>,
  password: string = ACTOR_PASSWORD,
) {
  const viewport = page.viewportSize();
  const mobile = viewport?.width === 375;
  const context = await browser.newContext({
    baseURL: APP_URL,
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
  });
  try {
    const actor = await context.newPage();
    await actor.goto("/login");
    await actor.getByTestId("login-email").fill(email);
    await actor.getByTestId("login-password").fill(password);
    const login = actor.waitForResponse(
      (response) =>
        response.url().endsWith("/auth/login") &&
        response.request().method() === "POST",
    );
    await actor.getByTestId("login-submit").click();
    expect((await login).ok()).toBeTruthy();
    await expect(actor).not.toHaveURL(/\/login/);
    await actor.reload();
    await work(actor);
  } finally {
    await context.close();
  }
}

test.describe("Abrigos A e B", () => {
  let a: FlowCast;
  let b: FlowCast;
  test.beforeAll(async ({ request }) => {
    test.setTimeout(180_000);
    a = await buildFlowCast(request, "escopo-a");
    b = await buildFlowCast(request, "escopo-b");
  });
  test.afterAll(async ({ request }) => {
    if (b) await disposeFlowCast(request, b);
    if (a) await disposeFlowCast(request, a);
  });

  test("@responsive líder e membro sem vínculo", async ({
    browser,
    request,
    page,
  }) => {
    test.setTimeout(180_000);
    for (const role of ["leader", "member"] as const) {
      const actor = await createActor(
        request,
        a.adminToken,
        role,
        `sem-vinculo-${role}`,
      );
      try {
        const response = await request.get(
          `${API_URL}/attendance/pending/all`,
          { headers: authHeaders(actor.token) },
        );
        expect(await response.json()).toMatchObject({
          memberPendings: [],
          leaderPendings: [],
        });
        await asUser(browser, page, actor.email, async (current) => {
          await current.goto("/area-dos-acolhidos");
          await expect(
            current.getByTestId("sheltered-area-no-shelter"),
          ).toBeVisible();
          await shelterScreenshot(
            current,
            "area-acolhidos",
            "sem-vinculo",
            role,
          );
          if (role === "leader") {
            for (const name of ["abrigos", "agendamentos"]) {
              await current.goto(`/adm/${name}`);
              await expect(
                current
                  .getByText(/Nenhum (abrigo|time|equipe) vinculad/i)
                  .first(),
              ).toBeVisible();
              await shelterScreenshot(current, name, "sem-vinculo", role);
            }
          }
        });
      } finally {
        await removeActors(request, a.adminToken, [actor.id]);
      }
    }
  });

  test("@responsive isolamento de acolhidos, equipes e perfis", async ({
    browser,
    request,
    page,
  }) => {
    test.setTimeout(300_000);
    const admin = authHeaders(a.adminToken);
    const children = new Map<string, string>();
    try {
      for (const cast of [a, b]) {
        const res = await request.post(`${API_URL}/sheltered`, {
          headers: admin,
          data: {
            shelterId: cast.shelterId,
            name: `Pessoa ${cast.shelterName}`,
            gender: "M",
          },
        });
        expect(res.status()).toBe(201);
        children.set(cast.shelterId, ((await res.json()) as { id: string }).id);
      }
      for (const [own, other] of [
        [a, b],
        [b, a],
      ]) {
        for (const actor of [own.leaderOne, own.memberOne]) {
          const headers = authHeaders(actor.token);
          const foreign = children.get(other.shelterId);
          const denied = await request.get(`${API_URL}/sheltered/${foreign}`, {
            headers,
          });
          // O contrato de privacidade oculta a existência de IDs fora do escopo.
          expect(denied.status()).toBe(404);
          const absent = await request.get(
            `${API_URL}/sheltered/00000000-0000-4000-8000-000000000000`,
            { headers },
          );
          expect(absent.status()).toBe(404);
          expect(await denied.text()).not.toContain(other.shelterName);
          expect(
            (
              await request.get(
                `${API_URL}/attendance/team/${other.teamIds.one}/members`,
                { headers },
              )
            ).status(),
          ).toBe(403);
          await asUser(browser, page, actor.email, async (current) => {
            if (actor.role === "leader") {
              await current.goto("/adm/abrigos");
              await expect(
                current.getByText(own.shelterName, { exact: false }).first(),
              ).toBeVisible();
              await expect(
                current.getByText(other.shelterName, { exact: false }),
              ).toHaveCount(0);
            } else {
              await current.goto("/adm/presenca/lancar");
              await expect(current).not.toHaveURL(/presenca\/lancar/);
            }
            await current.goto("/area-dos-acolhidos");
            await expect(
              current.getByText(`Pessoa ${own.shelterName}`).first(),
            ).toBeVisible();
            await expect(
              current.getByText(`Pessoa ${other.shelterName}`),
            ).toHaveCount(0);
            await shelterScreenshot(
              current,
              "area-acolhidos",
              own === a ? "escopo-a" : "escopo-b",
              actor.role,
            );
          });
        }
      }
    } finally {
      for (const id of children.values())
        await request.delete(`${API_URL}/sheltered/${id}`, { headers: admin });
    }
  });

  test("@responsive edição, criação, diretórios e moderação", async ({
    browser,
    page,
  }) => {
    test.setTimeout(240_000);
    await asUser(
      browser,
      page,
      LIVE_ACCOUNTS.admin.email,
      async (admin) => {
        for (const [state, path] of [
          ["novo", "novo"],
          ["editar", `${a.shelterId}/edit`],
        ]) {
          await admin.goto(`/adm/abrigos/${path}`);
          const field = admin.getByLabel(/Nome do Abrigo/i).first();
          await expect(field).toHaveValue(
            state === "novo" ? "" : a.shelterName,
          );
          await shelterScreenshot(admin, "abrigos", state, "admin");
          const teams = admin.getByText(/Gerenciamento de Equipes/).first();
          await teams.scrollIntoViewIfNeeded();
          await shelterScreenshot(
            admin,
            "abrigos",
            `${state}-equipes`,
            "admin",
          );
        }
        for (const [route, prefix, email] of [
          ["lideres", "leader-profiles", a.leaderOne.email],
          ["membros", "member", a.memberOne.email],
        ]) {
          await admin.goto(`/adm/${route}`);
          const search = admin.getByTestId(`${prefix}-toolbar-search`);
          const filtered = admin.waitForResponse((response) => {
            const url = new URL(response.url());
            return (
              url.pathname.endsWith(
                route === "lideres" ? "/leader-profiles" : "/member-profiles",
              ) && [...url.searchParams.values()].includes(email)
            );
          });
          await search.fill(email);
          expect((await filtered).ok()).toBeTruthy();
          await expect(
            admin.getByText(
              route === "lideres" ? b.leaderOne.email : b.memberOne.email,
              { exact: false },
            ),
          ).toHaveCount(0);
          await expect(
            admin.getByText(email, { exact: false }).first(),
          ).toBeVisible();
          await shelterScreenshot(admin, route, "busca", "admin");
          await search.fill(`inexistente-${RUN_TAG}`);
          await expect(admin.getByTestId(`${prefix}-empty`)).toBeVisible();
          await shelterScreenshot(admin, route, "vazio", "admin");
        }
        await admin.goto("/adm/fotos-abrigos");
        await expect(admin.getByTestId("image-sections-manager")).toBeVisible();
        await shelterScreenshot(admin, "fotos-abrigos", "lista", "admin");
      },
      LIVE_ACCOUNTS.admin.password,
    );
  });
});
