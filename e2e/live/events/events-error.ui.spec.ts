import { API_URL } from "../../../playwright.live.config";
import { RUN_TAG } from "../support/factory";
import { withFlagsOff } from "../support/flags";
import { expect, loginAs, seedBrowserSession, test } from "../support/live";

test("falha da API ao listar eventos mostra o aviso de erro, não uma lista vazia silenciosa", async ({ page, request }) => {
  const admin = await loginAs(request, "admin");
  await seedBrowserSession(page, admin);
  const initial = page.waitForResponse(response =>
    response.url() === API_URL + "/events" && response.request().method() === "GET",
  );
  await page.goto("/eventos");
  expect((await initial).status()).toBe(200);
  const search = page.getByPlaceholder("Buscar eventos...");
  await expect(search).toBeVisible();
  await withFlagsOff(request, admin.accessToken, ["events_section"], async () => {
    const denied = page.waitForResponse(response => {
      const url = new URL(response.url());
      return response.url().startsWith(API_URL + "/events?") && url.searchParams.get("search") === RUN_TAG;
    });
    await search.fill(RUN_TAG);
    expect((await denied).status()).toBe(403);
    await expect(page.getByTestId("events-error")).toBeVisible({ timeout: 20_000 });
  });
});
