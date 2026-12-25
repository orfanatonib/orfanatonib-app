import type { Page } from "@playwright/test";
import { API_URL } from "../../../playwright.live.config";
import { expect, test, loginAs, seedBrowserSession } from "../support/live";
import { cleanupData } from "../support/keep-data";
import { withFlagsOff } from "../support/flags";
import { RUN_TAG } from "../support/factory";
import { dayOffset } from "../attendance/flow-support";
import { create, eventRow, mediaCount, png, removeApi } from "./support";

const date = dayOffset(0).iso;
const tag = "Agenda " + RUN_TAG;
async function search(page: Page, count: number) {
  const first = page.waitForResponse((r) => r.url() === API_URL + "/events" && r.request().method() === "GET");
  await page.goto("/eventos");
  expect((await first).status()).toBe(200);
  const result = page.waitForResponse(
    (r) => r.url().startsWith(API_URL + "/events?") && new URL(r.url()).searchParams.get("search") === tag,
  );
  await page.getByPlaceholder("Buscar eventos...").fill(tag);
  expect(await (await result).json()).toHaveLength(count);
  await expect(page.getByTestId("events-calendar-day-" + date)).toBeVisible();
}
for (const [role, width, height, n] of [
  ["visitor", 360, 800, 1],
  ["member", 768, 1024, 2],
  ["leader", 1440, 900, 3],
  ["admin", 360, 800, 3],
] as const) {
  test("calendário, detalhes e cards por público " + role, async ({ page, request, adminToken }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height });
    const ids: string[] = [];
    try {
      for (const audience of ["all", "members", "leaders"] as const) {
        ids.push(
          (
            await create(request, adminToken, {
              title: tag + " " + audience,
              date: audience === "all" ? date : date + "T17:15:00.000Z",
              audience,
            })
          ).id,
        );
      }
      if (role !== "visitor") await seedBrowserSession(page, await loginAs(request, role));
      else {
        const upcoming = await request.get(API_URL + "/events/upcoming");
        expect(upcoming.status()).toBe(200);
        const visible = ((await upcoming.json()) as { id: string }[]).filter((event) => ids.includes(event.id));
        expect(visible.map((event) => event.id)).toEqual([ids[0]]);
      }
      await search(page, n);
      const day = page.getByTestId("events-calendar-day-" + date);
      await page.getByRole("button", { name: "Próximo mês" }).click();
      await page.getByRole("button", { name: "Mês anterior" }).click();
      const empty = page.getByTestId("events-calendar-day-" + date.slice(0, 8) + (date.endsWith("01") ? "02" : "01"));
      await empty.click();
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await day.press("Enter");
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("button", { name: "Detalhes" })).toHaveCount(n);
      if (process.env.CAMPAIGN_DIR)
        await page.screenshot({ path: process.env.CAMPAIGN_DIR + "/eventos-" + role + ".png" });
      await dialog.getByRole("button", { name: "Fechar" }).click();
      await page.getByRole("button", { name: "Cards", exact: true }).click();
      const details = page.getByRole("button", { name: "Ver Detalhes" });
      await expect(details).toHaveCount(n);
      await expect(page.getByRole("button", { name: "Adicionar evento" })).toHaveCount(role === "admin" ? 1 : 0);
      await details.first().click();
      await expect(dialog).toContainText("Local do E2E");
      await dialog.getByRole("button", { name: "Fechar" }).click();
      if (role === "admin")
        await withFlagsOff(request, adminToken, ["event_management"], async () => {
          await search(page, n);
          await page.getByRole("button", { name: "Cards", exact: true }).click();
          await expect(details).toHaveCount(n);
          await expect(page.getByRole("button", { name: /Adicionar evento|Editar|Excluir/i })).toHaveCount(0);
        });
    } finally {
      await cleanupData(async () => {
        for (const id of ids) await removeApi(request, adminToken, id);
      });
    }
  });
}
test("admin preserva hora local, imagem e pesquisa após edição e exclusão", async ({
  browser,
  request,
  adminToken,
}, info) => {
  test.setTimeout(180000);
  const page = await browser.newPage({ baseURL: info.project.use.baseURL, timezoneId: "America/Manaus" });
  let id = "";
  try {
    await seedBrowserSession(page, await loginAs(request, "admin"));
    await search(page, 0);
    await page.getByRole("button", { name: "Cards", exact: true }).click();
    await page.getByRole("button", { name: /Adicionar/i }).click();
    const form = page.getByRole("dialog");
    await form.getByLabel(/Título/).fill(tag);
    await form.locator("input[type=date]").fill(date);
    await form.locator("input[type=time]").fill("23:15");
    await form.getByLabel(/Local/).fill("Manaus");
    await form.getByLabel(/Descrição/).fill("Programação da noite");
    await form.locator("input[type=file]").setInputFiles(png("agenda.png"));
    const mutation = (method: string) =>
      page.waitForResponse((r) => r.url().startsWith(API_URL + "/events") && r.request().method() === method);
    const post = mutation("POST");
    await form.getByRole("button", { name: "Adicionar", exact: true }).click();
    const response = await post;
    expect(response.status()).toBe(201);
    id = (await response.json()).id;
    expect(await mediaCount(id)).toBe(1);
    const timestamp = new Date(date + "T23:15:00-04:00").toISOString();
    expect(await eventRow(id)).toMatchObject({ date: timestamp });
    await page.getByRole("button", { name: "Editar", exact: true }).click();
    await expect(form.locator("input[type=time]")).toHaveValue("23:15");
    await expect(form.locator("input[type=date]")).toHaveValue(date);
    await form.getByLabel(/Título/).fill(tag + " editado");
    const patch = mutation("PATCH");
    await form.getByRole("button", { name: "Salvar" }).click();
    expect((await patch).ok()).toBeTruthy();
    expect(await eventRow(id)).toMatchObject({ date: timestamp, title: tag + " editado" });
    expect(await mediaCount(id)).toBe(1);
    await page.getByRole("button", { name: "Excluir", exact: true }).click();
    await form.getByRole("button", { name: "Cancelar" }).click();
    await page.getByRole("button", { name: "Excluir", exact: true }).click();
    const deletion = mutation("DELETE");
    await form.getByRole("button", { name: "Excluir Evento" }).click();
    expect((await deletion).ok()).toBeTruthy();
    await expect(page.getByText("Nenhum evento encontrado", { exact: true })).toBeVisible();
    expect(await eventRow(id)).toBeFalsy();
    expect(await mediaCount(id)).toBe(0);
  } finally {
    await page.close();
    if (id && (await eventRow(id))) await cleanupData(() => removeApi(request, adminToken, id));
  }
});

test("admin expande eventos anteriores e futuros, valida obrigatórios e cancela sem gravar", async ({
  authenticatedPage: page,
  request,
  adminToken,
}) => {
  test.setTimeout(240000);
  const ids: string[] = [];
  try {
    for (const offset of [-8, -1, 1, 2, 3, 31]) {
      const event = await create(request, adminToken, {
        title: tag + " dia " + offset,
        date: dayOffset(offset).iso,
        audience: "leaders",
      });
      ids.push(event.id);
    }
    await search(page, 6);
    await page.getByRole("button", { name: "Cards", exact: true }).click();
    const more = page.getByRole("button", { name: /Mais Eventos Futuros \(3\)/ });
    const older = page.getByRole("button", { name: /Eventos Anteriores \(1\)/ });
    const card = (offset: number) => page.getByText(tag + " dia " + offset, { exact: true });
    for (const n of [-1, 1, 2, 3, 31]) await expect(card(n)).toBeVisible();
    await expect(card(-8)).toBeHidden();
    await more.click();
    await expect(card(31)).toBeHidden();
    await older.click();
    await expect(card(-8)).toBeVisible();
    await more.click();
    await expect(card(31)).toBeVisible();
    await page.getByRole("button", { name: "Adicionar evento" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Adicionar", exact: true }).click();
    await expect(page.getByText("Preencha todos os campos obrigatórios.", { exact: true })).toBeVisible();
    await dialog.getByLabel(/Título/).fill(tag + " cancelado");
    await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
    await expect(dialog).toBeHidden();
    await search(page, 6);
  } finally {
    await cleanupData(async () => {
      for (const id of ids) await removeApi(request, adminToken, id);
    });
  }
});
