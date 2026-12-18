import type { Browser, Page } from "@playwright/test";
import { APP_URL } from "../../../playwright.live.config";
import { expect } from "./live";
import { ACTOR_PASSWORD } from "../users/support";
export async function asUser(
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
