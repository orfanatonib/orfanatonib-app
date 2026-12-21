import type { Page } from "@playwright/test";
import { API_URL } from "../../../playwright.live.config";
import { expect, test, authHeaders } from "../support/live";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { asUser } from "../support/as-user";
import { queryOne, closeDb } from "../support/db";
import {
  ACCOUNT_PASSWORD,
  NEW_PASSWORD,
  adminSession,
  uniqueEmail,
  createAccount,
  removeAccounts,
  userByEmail,
  verificationTokens,
  awaitResetTokens,
  outboxFor,
} from "./support";

async function capture(
  p: Page,
  screen: string,
  state: string,
  role = "anonimo",
) {
  await expect(
    p.locator(".MuiSkeleton-root:visible,.MuiCircularProgress-root:visible"),
  ).toHaveCount(0);
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(
      [...document.images].filter((i) => i.complete).map((i) => i.decode()),
    );
  });
  const mode =
    p.viewportSize()?.width === 375 ? "mobile-375x812" : "desktop-1440x900";
  await p.screenshot({
    path:
      "../doc/e2e-campaign/auth-emails/screenshots/" +
      [screen, state, role, mode].join("__") +
      ".png",
    fullPage: true,
    animations: "disabled",
    scale: "css",
  });
  expect
    .soft(
      await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      screen,
    )
    .toBeLessThanOrEqual(0);
  for (const button of await p.locator("form button:visible").all()) {
    const box = await button.boundingBox();
    expect
      .soft(
        box?.height,
        screen + " " + (await button.getAttribute("data-testid")),
      )
      .toBeGreaterThanOrEqual(44);
    expect.soft(box?.width, screen).toBeGreaterThanOrEqual(44);
  }
}
test.afterAll(async () => {
  await closeDb();
});
test("@responsive entrada, erros, instruções e conclusão sem credencial Google", async ({
  page: p,
}) => {
  const id = (key: string) => p.getByTestId(key);
  await p.goto("/login");
  await expect(id("login-email")).toBeVisible();
  await capture(p, "login", "entrada");
  await id("login-email").fill(uniqueEmail("unknown"));
  await id("login-password").fill(ACCOUNT_PASSWORD);
  await id("login-submit").click();
  await expect(id("login-error")).toBeVisible();
  await capture(p, "login", "erro");
  await p.goto("/cadastrar-google");
  await expect(id("register-form")).toBeVisible();
  await capture(p, "google", "sem-token");
  await p.goto("/verificar-email");
  await expect(id("verify-email-form")).toBeVisible();
  await capture(p, "verificar", "inicio");
  await id("verify-email-email").fill(uniqueEmail("resend"));
  await id("verify-email-submit").click();
  await expect(id("verify-email-feedback")).toBeVisible();
  await capture(p, "verificar", "reenvio");
  await p.goto("/cadastrar");
  await expect(id("register-form")).toBeVisible();
  await id("register-email").fill("invalido");
  await id("register-password").fill("123");
  await expect(id("register-submit")).toBeDisabled();
  await capture(p, "cadastro", "erros");
});
test("@responsive recuperar e invalidar link", async ({ page: p, request }) => {
  const admin = (await adminSession(request)).accessToken;
  const account = await createAccount(request, admin, "member");
  const id = (key: string) => p.getByTestId(key);
  try {
    await p.goto("/esqueci-minha-senha");
    await expect(id("forgot-password-email")).toBeVisible();
    await capture(p, "esqueci", "inicio");
    await id("forgot-password-email").fill(account.email);
    await id("forgot-password-submit").click();
    await expect(id("forgot-password-success")).toBeVisible();
    await capture(p, "esqueci", "sucesso");
    const token = (await awaitResetTokens(account.id))[0].token;
    await p.goto("/recuperar-senha/" + token);
    await expect(id("reset-password-form")).toBeVisible();
    await capture(p, "recuperar", "inicio");
    await id("reset-password-new").fill(NEW_PASSWORD);
    await id("reset-password-confirm").fill(NEW_PASSWORD);
    await id("reset-password-submit").click();
    await expect(id("reset-password-success")).toBeVisible();
    await capture(p, "recuperar", "sucesso");
    await p.goto("/recuperar-senha/" + token);
    await expect(id("reset-password-invalid")).toBeVisible();
    await capture(p, "recuperar", "reuso");
  } finally {
    await removeAccounts(request, admin, [account.id]);
  }
});
for (const role of ["member", "leader", "admin"] as const)
  test("@responsive destino e perfil " + role, async ({ browser, page }) => {
    const account = LIVE_ACCOUNTS[role];
    await asUser(
      browser,
      page,
      account.email,
      async (actor) => {
        await expect(actor).toHaveURL(
          role === "member" ? /\/area-do-membro$/ : /\/adm$/,
        );
        await expect(actor.getByRole("heading").first()).toBeVisible();
        await capture(actor, "login", "destino", role);
        await actor.goto("/perfil");
        await expect(actor).toHaveURL(/\/perfil$/);
        await expect(
          actor.getByRole("heading", { name: "Informações da Conta" }),
        ).toBeVisible();
      },
      account.password,
    );
  });
test("@responsive cadastro com equipe, verificação, aprovação e primeiro login", async ({
  browser,
  page: p,
  request,
}) => {
  const admin = (await adminSession(request)).accessToken;
  const email = uniqueEmail("onboard");
  const id = (key: string) => p.getByTestId(key);
  const flags = [
    "email_delivery",
    "email_verification",
    "email_account_approved",
  ];
  const change = async (key: string, enabled: boolean) => {
    const res = await request.patch(API_URL + "/feature-flags/" + key, {
      headers: authHeaders(admin),
      data: { enabled },
    });
    expect(res.status()).toBe(200);
  };
  try {
    for (const key of flags) await change(key, true);
    await p.goto("/cadastrar");
    await expect(id("register-form")).toBeVisible();
    await capture(p, "cadastro", "inicio");
    await id("register-name").fill("Maria da Silva");
    await id("register-email").fill(email);
    await id("register-confirm-email").fill(email);
    await id("register-phone").fill("11999990000");
    await p.getByLabel("Você é").click();
    await id("register-role-member").click();
    await p.getByRole("combobox", { name: /Equipe/ }).click();
    const team = p
      .locator('[role=option][data-value]:not([data-value=""])')
      .first();
    await expect(team).toBeVisible();
    const teamId = await team.getAttribute("data-value");
    expect(teamId).toBeTruthy();
    await team.click();
    await id("register-password").fill(ACCOUNT_PASSWORD);
    await id("register-confirm-password").fill(ACCOUNT_PASSWORD);
    await id("register-submit").click();
    await expect(id("register-success")).toBeVisible();
    await capture(p, "cadastro", "sucesso");
    const alert = await id("register-success").boundingBox();
    const header = await p.getByRole("banner").boundingBox();
    expect(alert?.y).toBeGreaterThanOrEqual(
      (header?.y ?? 0) + (header?.height ?? 0),
    );
    const row = await userByEmail(email);
    if (!row) throw Error("Usuário não persistido");
    expect(row.active).toBe(0);
    const membership = () =>
      queryOne<{ team: string }>(
        "SELECT team_id team FROM member_profiles WHERE user_id=?",
        [row.id],
      );
    expect(await membership()).toEqual({ team: teamId });
    const checkMail = async (key: string) =>
      expect
        .poll(async () => (await outboxFor(email, key)).map((x) => x.status))
        .toEqual([expect.stringMatching(/^(pending|sent)$/)]);
    await checkMail("email-verification");
    const login = async () => {
      await p.goto("/login");
      await id("login-email").fill(email);
      await id("login-password").fill(ACCOUNT_PASSWORD);
      await id("login-submit").click();
    };
    await login();
    await expect(id("login-error")).toBeVisible();
    await capture(p, "login", "inativo");
    const token = (await verificationTokens(row.id))[0].token;
    await p.goto("/verificar-email/" + token);
    await expect(id("confirm-email-confirmed")).toBeVisible();
    await capture(p, "confirmar", "sucesso");
    expect((await userByEmail(email))?.emailVerifiedAt).toBeTruthy();
    await p.goto("/verificar-email/" + token);
    await expect(id("confirm-email-failed")).toBeVisible();
    await capture(p, "confirmar", "reuso");
    const actor = LIVE_ACCOUNTS.admin;
    await asUser(
      browser,
      p,
      actor.email,
      async (manager) => {
        await manager.goto("/adm/usuarios");
        await manager.getByTestId("users-toolbar-search").fill(email);
        const layout = p.viewportSize()?.width === 375 ? "card" : "row";
        await manager
          .getByTestId("users-" + layout + "-edit-" + row.id)
          .click();
        await manager.getByTestId("user-edit-active").setChecked(true);
        const saved = manager.waitForResponse(
          (r) =>
            r.request().method() === "PUT" &&
            r.url().endsWith("/users/" + row.id),
        );
        await manager.getByTestId("user-edit-submit").click();
        expect((await saved).status()).toBe(200);
      },
      actor.password,
    );
    await checkMail("account-approved");
    await login();
    await expect(p).toHaveURL(/\/area-do-membro$/);
    expect(await membership()).toEqual({ team: teamId });
  } finally {
    for (const key of flags) await change(key, false);
    const user = await userByEmail(email);
    if (user) await removeAccounts(request, admin, [user.id]);
  }
});
