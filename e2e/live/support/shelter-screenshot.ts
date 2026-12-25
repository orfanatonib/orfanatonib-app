import { expect, type Page } from "@playwright/test";

export async function shelterScreenshot(page: Page, screen: string, state: string, role: string, fullPage = true, campaign: "abrigos" | "users" = "abrigos") {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("Viewport obrigatório");
  const { width, height } = viewport;
  const mode = width === 375 ? "mobile" : "desktop";
  await expect(page.locator(".MuiSkeleton-root:visible, .MuiCircularProgress-root:visible")).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(image => image.loading !== "lazy" || image.complete)
      .map(image => image.decode().catch(() => image.currentSrc)));
    await Promise.allSettled(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished));
  });
  const directory = process.env.CAMPAIGN_DIR ?? `../doc/e2e-campaign/${campaign}/screenshots`;
  await page.screenshot({
    path: `${directory}/${screen}__${state}__${role}__${mode}-${width}x${height}.png`,
    fullPage, animations: "disabled", scale: "css",
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}
