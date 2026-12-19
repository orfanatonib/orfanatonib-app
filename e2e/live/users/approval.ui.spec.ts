import type { APIRequestContext } from "@playwright/test";
import { test, expect, loginAs } from "../support/live";
import { asUser } from "../support/as-user";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { RUN_TAG } from "../support/factory";
import { flagEnabled } from "../support/flags";
import { countRows, queryOne } from "../support/db";
import { outboxRows } from "../support/outbox";
import { auditEventId, userUpdateOccurrences } from "../support/shelter-audit";
import { shelterScreenshot as capture } from "../support/shelter-screenshot";
import { ACTOR_PASSWORD, removeActors, send } from "./support";

test.describe.serial("@responsive aprovação e auditoria", () => {
  let initialApproval: boolean;
  let initialDelivery: boolean;
  let adminToken: string;
  let requestId: string;
  const email = RUN_TAG + "-approval@orfanatonib.test";
  const account = () =>
    queryOne<{ id: string; active: number; commonUser: number; role: string }>(
      "SELECT id, active, commonUser, role FROM users WHERE email=?",
      [email],
    );
  const flag = async (
    request: APIRequestContext,
    key: string,
    enabled: boolean,
  ) => {
    const res = await send(
      request,
      "PATCH",
      "/feature-flags/" + key,
      adminToken,
      { enabled },
    );
    expect(res.ok()).toBe(true);
  };
  const outbox = async () =>
    (
      await outboxRows<{ status: string }>(
        "status",
        "templateKey=? AND recipient=?",
        ["account-approved", email],
      )
    ).map((r) => r.status);
  const approvalFlag = "email_account_approved";
  const deliveryFlag = "email_delivery";
  test.beforeAll(async ({ request }) => {
    adminToken = (await loginAs(request, "admin")).accessToken;
    initialApproval = await flagEnabled(approvalFlag);
    initialDelivery = await flagEnabled(deliveryFlag);
  });
  test("cadastro inativo e aprovação na interface", async ({
    page,
    browser,
    request,
  }) => {
    await page.goto("/cadastrar");
    const field = (name: string) => page.getByTestId("register-" + name);
    await field("name").fill("Voluntário " + RUN_TAG);
    await field("email").fill(email);
    await field("confirm-email").fill(email);
    await field("phone").fill("11999990000");
    await field("role-select").click();
    await field("role-member").click();
    for (const key of ["password", "confirm-password"])
      await field(key).fill(ACTOR_PASSWORD);
    await field("submit").click();
    await expect(field("success")).toBeVisible();
    const user = await account();
    expect(user).toMatchObject({ active: 0, commonUser: 1, role: "member" });
    if (!user) throw new Error("Cadastro não persistido");
    await page.goto("/login");
    await page.getByTestId("login-email").fill(email);
    await page.getByTestId("login-password").fill(ACTOR_PASSWORD);
    const signin = page.waitForResponse(
      (r) => r.url().endsWith("/auth/login") && r.request().method() === "POST",
    );
    await page.getByTestId("login-submit").click();
    const pending = await signin;
    expect(pending.status()).toBe(201);
    const body = (await pending.json()) as Record<string, unknown>;
    expect(Boolean(body.accessToken || body.refreshToken)).toBe(false);
    expect((body.user as { active: boolean }).active).toBe(false);
    await expect(page).toHaveURL(/\/login/);
    await asUser(
      browser,
      page,
      LIVE_ACCOUNTS.admin.email,
      async (admin) => {
        const id = (name: string) => admin.getByTestId(name);
        await admin.goto("/adm/usuarios");
        await id("users-toolbar-search").fill(email);
        const layout = admin.viewportSize()?.width === 375 ? "card" : "row";
        await id(`users-${layout}-edit-${user.id}`).click();
        await expect(id("user-edit-active")).not.toBeChecked();
        await id("user-edit-active").check();
        await flag(request, deliveryFlag, true);
        await flag(request, approvalFlag, true);
        const update = admin.waitForResponse(
          (r) =>
            r.url().endsWith("/users/" + user.id) &&
            r.request().method() === "PUT",
        );
        await id("user-edit-submit").click();
        const response = await update;
        expect(response.status()).toBe(200);
        await expect(id("user-edit-dialog")).toBeHidden();
        expect((await account())?.active).toBe(1);
        expect(await countRows("member_profiles", { user_id: user.id })).toBe(
          1,
        );
        requestId = response.headers()["x-request-id"];
        expect(requestId).toBeTruthy();
      },
      LIVE_ACCOUNTS.admin.password,
    );
  });

  test("entrega pelo worker por minuto e bloqueio por flag", async ({
    request,
  }) => {
    const user = await account();
    if (!user) throw new Error("Conta aprovada ausente");
    const states = await outbox();
    if (states.length === 1 && states[0] === "pending") {
      // O worker drena na virada do minuto e revalida a flag.
      const nextTick = 60_000 - (Date.now() % 60_000);
      await new Promise((resolve) => setTimeout(resolve, nextTick));
    }
    await expect.poll(outbox).toEqual(["sent"]);
    await flag(request, approvalFlag, false);
    const ids = [requestId];
    await auditEventId(requestId);
    for (const active of [false, true]) {
      const res = await send(request, "PUT", "/users/" + user.id, adminToken, {
        active,
      });
      expect(res.status()).toBe(200);
      ids.push(res.headers()["x-request-id"]);
      expect(new Set(ids).size).toBe(ids.length);
      await expect.poll(() => userUpdateOccurrences(ids)).toBe(ids.length);
    }
    await expect
      .poll(async () => (await outbox()).sort())
      .toEqual(["sent", "skipped"]);
  });

  test("confere requestId e acesso do membro após aprovação", async ({
    browser,
    page,
  }) => {
    await asUser(
      browser,
      page,
      LIVE_ACCOUNTS.admin.email,
      async (admin) => {
        const id = (name: string) => admin.getByTestId(name);
        const eventId = await auditEventId(requestId);
        await admin.goto("/adm/observabilidade-auditoria");
        await id("observability-audit-tab-audit").click();
        await expect(id("audit-records-table")).toBeVisible();
        const filter = id("audit-request-id");
        if (!(await filter.isVisible()))
          await id("audit-advanced-toggle").click();
        const query = admin.waitForResponse(
          (r) =>
            new URL(r.url()).searchParams.get("requestId") === requestId &&
            r.ok(),
        );
        await filter.fill(requestId);
        const raw = await (await query).text();
        expect(
          [email, ACTOR_PASSWORD, "$2b$", "refreshToken", "accessToken"].some(
            (value) => raw.includes(value),
          ),
        ).toBe(false);
        const row = id("audit-record-row-" + eventId);
        await expect(row).toBeVisible();
        await row.scrollIntoViewIfNeeded();
        await capture(admin, "auditoria", "aprovacao", "admin", true, "users");
      },
      LIVE_ACCOUNTS.admin.password,
    );
    await asUser(browser, page, email, async (member) => {
      await member.goto("/perfil");
      await expect(member.getByTestId("profile-edit-form")).toBeVisible();
    });
  });
  test.afterAll(async ({ request }) => {
    try {
      await Promise.all([
        flag(request, approvalFlag, initialApproval),
        flag(request, deliveryFlag, initialDelivery),
      ]);
    } finally {
      const row = await account();
      if (row) await removeActors(request, adminToken, [row.id]);
    }
  });
});
