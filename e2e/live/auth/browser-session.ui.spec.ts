import { API_URL } from "../../../playwright.live.config";
import { expect, test } from "../support/live";
import { LIVE_ACCOUNTS } from "../support/credentials";
import { closeDb, queryOne } from "../support/db";

test.afterAll(async () => {
  await closeDb();
});
test("@responsive persistência, renovação e encerramento da sessão real", async ({
  page,
}) => {
  const member = LIVE_ACCOUNTS.member;
  const mobile = page.viewportSize()?.width === 375;
  let unauthorized = 0,
    renewals = 0;
  page.on("response", (res) => {
    if (!res.url().startsWith(API_URL + "/")) return;
    if (res.status() === 401) unauthorized++;
    if (res.url() === API_URL + "/auth/refresh" && res.status() === 201)
      renewals++;
  });
  await page.goto("/login");
  await page.getByTestId("login-email").fill(member.email);
  await page.getByTestId("login-password").fill(member.password);
  const response = page.waitForResponse(
    (r) =>
      r.url() === API_URL + "/auth/login" && r.request().method() === "POST",
  );
  await page.getByTestId("login-submit").click();
  const session = (await (await response).json()) as {
    accessToken: string;
    refreshToken: string;
    user: { id: string };
  };
  await expect(page).toHaveURL(/\/area-do-membro$/);
  await page.reload();
  const menu = () =>
    page.getByRole("button", {
      name: mobile ? "Abrir menu" : "Menu do Usuário",
    });
  await expect(menu()).toBeVisible();
  const short = process.env.E2E_SHORT_SESSION === "1";
  if (short) {
    const { exp, iat } = JSON.parse(
      Buffer.from(session.accessToken.split(".")[1], "base64url").toString(),
    ) as { exp: number; iat: number };
    expect(exp - iat).toBe(15);
    // O mapa é atualizado periodicamente pela própria aplicação.
    const refreshed = page.waitForResponse(
      (r) =>
        r.url() === API_URL + "/auth/refresh" &&
        r.request().method() === "POST",
    );
    const denied = await page.waitForResponse(
      (r) => r.url() === API_URL + "/feature-flags/map" && r.status() === 401,
    );
    expect(denied.request().method()).toBe("GET");
    expect((await refreshed).status()).toBe(201);
    await expect(page).toHaveURL(/\/area-do-membro$/);
  }
  await menu().click();
  await page.getByText("Meu Perfil", { exact: true }).last().click();
  await expect(page).toHaveURL(/\/perfil$/);
  await expect(
    page.getByRole("heading", { name: "Informações da Conta" }),
  ).toBeVisible();
  if (short) {
    expect(unauthorized).toBeGreaterThanOrEqual(1);
    expect(renewals).toBe(1);
    const changed = await page.evaluate((old) => {
      const next = localStorage.getItem("refreshToken");
      return !!next && next !== old;
    }, session.refreshToken);
    expect(changed).toBe(true);
  }
  await menu().click();
  const logout = page.waitForResponse(
    (r) =>
      r.url() === API_URL + "/auth/logout" && r.request().method() === "POST",
  );
  await page.getByText("Sair", { exact: true }).last().click();
  expect((await logout).status()).toBe(201);
  await expect(page).toHaveURL(/\/$/);
  await expect
    .poll(() =>
      page.evaluate(() =>
        ["accessToken", "refreshToken"].every((k) => !localStorage.getItem(k)),
      ),
    )
    .toBe(true);
  const saved = await queryOne<{ cleared: number }>(
    "SELECT refreshToken IS NULL AS cleared FROM users WHERE id=?",
    [session.user.id],
  );
  expect(saved?.cleared).toBe(1);
  const check = page.waitForRequest(
    (r) => r.url() === API_URL + "/feature-flags/map",
  );
  await page.goto("/login");
  expect(Boolean((await check).headers().authorization)).toBe(false);
});
