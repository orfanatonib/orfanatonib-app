import { s3Config } from '../support/env';
import { expectNoOrphans, objectExists } from '../support/s3';
import { create as createEvent } from '../events/support';
import { createAccount, loginAccount, removeAccounts } from '../auth/support';
import { randomUUID } from 'node:crypto';
import { authHeaders, expect, loginAs, seedBrowserSession, test } from '../support/live';
import { queryOne, closeDb } from '../support/db';
import { RUN_TAG } from '../support/factory';
import { createFeedSection, createGallery } from '../shelter-feed/feed-fixtures';
import { approveComment, commentBody, commentsUrl } from '../shelter-feed/comments-moderation-helpers';
import { buildFlowCast, createSchedule, dayOffset, disposeFlowCast } from '../attendance/flow-support';
import { ACTOR_PASSWORD } from '../users/support';
import { cleanupData } from '../support/keep-data';
import { ACCOUNT_PASSWORD, uniqueEmail, userByEmail } from '../auth/support';
import { API_URL } from '../../../playwright.live.config';
import {
  approve,
  submit,
  png,
  mediaRows as photoRows,
  createGallery as photoGallery,
} from '../image-sections/support';
import {
  createIdea,
  createIdeasPage,
  sectionBody,
  mediaRows,
  uploadMedia,
} from '../ideas-sections/ideas-sections.helpers';
import { keyFromUrl } from '../support/s3-invariants';

test.afterAll(async () => closeDb());
test('@responsive visitante envia contato e admin abre a central pelo sino', async ({ page, request }) => {
  await page.goto('/contato');
  const form = page.getByTestId('contact-form');
  await form.getByLabel('Nome').fill('Contato Central');
  await expect(page.getByTestId('notifications-button')).toHaveCount(0);
  await form.getByLabel('Email').fill('central@orfanatonib.test');
  await form.getByLabel('Telefone').fill('11987654321');
  await form.getByLabel('Mensagem').fill('Mensagem enviada pela central');
  const sent = page.waitForResponse((r) => r.url().endsWith('/contact') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Enviar Mensagem' }).click();
  const { id } = await (await sent).json();
  const admin = await loginAs(request);
  await expect
    .poll(() =>
      queryOne('SELECT id FROM inbox_notifications WHERE targetId=? AND recipientId=?', [id, admin.userId]),
    )
    .toBeTruthy();
  await seedBrowserSession(page, admin);
  await page.goto('/');
  await page.getByTestId('notifications-button').click();
  const previews = page.getByTestId('notifications-inbox-item');
  await expect(previews.first()).toContainText('Novo contato');
  expect(await previews.count()).toBeLessThanOrEqual(4);
  await page.getByTestId('notifications-view-all').click();
  await expect(page.getByTestId('notifications-center')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  await page.getByTestId('notifications-search').fill('contato');
  await expect(page).toHaveURL(/q=contato/);
  await page.getByTestId('notifications-status-unread').click();
  await expect(page).toHaveURL(/status=UNREAD/);
  await page.getByTestId('notifications-toggle-read').first().click();
  await expect
    .poll(() =>
      queryOne('SELECT id FROM inbox_notifications WHERE targetId=? AND recipientId=? AND readAt IS NOT NULL', [
        id,
        admin.userId,
      ]),
    )
    .toBeTruthy();
});
for (const role of ['member', 'leader'] as const)
  test(role + ' recebe retorno de moderação', async ({ page, request, adminToken }) => {
    const author = await loginAs(request, role);
    const gallery = await createGallery(request, adminToken, RUN_TAG + ' galeria', RUN_TAG + ' capa');
    const section = await createFeedSection(
      request,
      author.accessToken,
      adminToken,
      gallery.pageId,
      RUN_TAG + ' publicação',
      true,
    );
    const res = await request.post(commentsUrl(section), {
      headers: authHeaders(author.accessToken),
      data: commentBody(RUN_TAG + ' comentário', randomUUID()),
    });
    expect(res.status()).toBe(201);
    const { id } = await res.json();
    await expect
      .poll(() =>
        queryOne(
          "SELECT id FROM inbox_notifications WHERE targetId=? AND type='FEED_COMMENT_PENDING' AND actorId=?",
          [id, author.userId],
        ),
      )
      .toBeTruthy();
    expect((await approveComment(request, adminToken, id)).ok()).toBeTruthy();
    await expect
      .poll(() =>
        queryOne(
          "SELECT id FROM inbox_notifications WHERE targetId=? AND type='FEED_COMMENT_APPROVED' AND recipientId=?",
          [section, author.userId],
        ),
      )
      .toBeTruthy();
    await seedBrowserSession(page, author);
    await page.goto('/notificacoes');
    const item = page.getByTestId('notifications-center-item').filter({ hasText: 'Comentário aprovado' }).first();
    await item.getByTestId('notifications-open').click();
    await expect(page).toHaveURL(new RegExp('publicacao-feed-' + section));
  });
test('presença registrada pela central atualiza o sino sem recarregar', async ({ page, request }) => {
  const cast = await buildFlowCast(request, 'central');
  try {
    const schedule = await createSchedule(request, cast.adminToken, {
      teamId: cast.teamIds.one,
      visitNumber: 7,
      meetingDate: dayOffset(-4).iso,
      visitDate: dayOffset(-2).iso,
      lesson: RUN_TAG,
    });
    await page.goto('/login');
    await page.getByTestId('login-email').fill(cast.memberOne.email);
    await page.getByTestId('login-password').fill(ACTOR_PASSWORD);
    await page.getByTestId('login-submit').click();
    await expect(page).not.toHaveURL(/\/login/);
    await page.goto('/notificacoes');
    await expect(page.getByTestId('notifications-personal-attendance')).toContainText('(2)');
    await expect(page.getByTestId('notifications-center-loading')).toHaveCount(0);
    const count = page.getByTestId('notifications-count');
    const before = Number(await count.innerText());
    await page.getByTestId('notifications-personal-attendance').click();
    await page.getByTestId('attendance-pending-item').first().click();
    await page.getByTestId('attendance-pending-submit').click();
    await expect(page.getByTestId('notifications-personal-attendance')).toContainText('(1)');
    await expect(count).toHaveText(String(before - 1));
    expect(
      await queryOne('SELECT id FROM attendance_records WHERE member_id=? AND shelter_schedule_id=?', [
        cast.memberOne.id,
        schedule,
      ]),
    ).toBeTruthy();
  } finally {
    await cleanupData(() => disposeFlowCast(request, cast));
  }
});

test('isca não gera contato nem aviso e cadastro público chega aos administradores', async ({ page, request }) => {
  const email = uniqueEmail('central');
  const bot = await request.post(API_URL + '/contact', {
    data: {
      name: 'Contato',
      email,
      message: 'Mensagem automática',
      website: 'https://example.org',
      phone: '11999990000',
    },
  });
  expect(bot.status()).toBe(201);
  expect(await queryOne('SELECT id FROM contacts WHERE email=?', [email])).toBeNull();
  expect(
    await queryOne('SELECT id FROM inbox_notifications WHERE targetId=?', [(await bot.json()).id]),
  ).toBeNull();
  await page.goto('/cadastrar');
  await page.getByTestId('register-name').fill('Maria da Silva');
  await page.getByTestId('register-email').fill(email);
  await page.getByTestId('register-confirm-email').fill(email);
  await page.getByTestId('register-phone').fill('11999990000');
  await page.getByLabel('Você é').click();
  await page.getByTestId('register-role-member').click();
  await page.getByTestId('register-password').fill(ACCOUNT_PASSWORD);
  await page.getByTestId('register-confirm-password').fill(ACCOUNT_PASSWORD);
  await page.getByTestId('register-submit').click();
  await expect(page.getByTestId('register-success')).toBeVisible();
  const row = await userByEmail(email);
  expect(
    await queryOne(
      "SELECT n.id FROM inbox_notifications n JOIN users u ON n.recipientId=u.id WHERE n.targetId=? AND n.type='USER_REGISTRATION_PENDING' AND u.active=1 AND u.role='admin'",
      [row!.id],
    ),
  ).toBeTruthy();
});
test('arquivos no LocalStack, aprovação de ideia e decisões de fotos', async ({ request, adminToken, page }) => {
  test.setTimeout(120000);
  const author = await loginAs(request, 'member');
  const gallery = await photoGallery(request, adminToken, RUN_TAG + ' fotos');
  const mediaUrls: string[] = [];
  const notice = (id: string, type: string) =>
    queryOne('SELECT recipientId FROM inbox_notifications WHERE targetId=? AND type=?', [id, type]);
  for (const approved of [true, false]) {
    const photo = await submit(request, author.accessToken, {
      caption: RUN_TAG + ' imagem',
      media: [{ file: png('central.png') }],
    });
    expect(await notice(photo.id, 'FEED_PHOTO_PENDING')).toBeTruthy();
    const response = approved
      ? await approve(request, adminToken, photo, gallery)
      : await request.patch(API_URL + '/image-sections/' + photo.id + '/reject', {
          headers: authHeaders(adminToken),
          data: { reason: 'Enviar outra imagem' },
        });
    expect(response.ok(), await response.text()).toBeTruthy();
    mediaUrls.push(...(await photoRows(photo.id)).map((row) => row.url));
    expect(await notice(photo.id, approved ? 'FEED_PHOTO_APPROVED' : 'FEED_PHOTO_REJECTED')).toEqual({
      recipientId: author.userId,
    });
  }
  const title = RUN_TAG + ' ideia';
  const pageId = await createIdeasPage(request, adminToken, title);
  const idea = await createIdea(request, author.accessToken, title, {
    medias: [uploadMedia('a')],
    files: { a: png('ideia.png') },
  });
  expect(await notice(idea.id, 'IDEA_PENDING')).toBeTruthy();
  const rows = await mediaRows(idea.id);
  const attach = await request.patch(API_URL + '/ideas-sections/' + idea.id + '/attach/' + pageId, {
    headers: authHeaders(adminToken),
    multipart: {
      sectionData: sectionBody(
        title,
        rows.map((row) => ({ ...uploadMedia('x'), id: row.id })),
      ),
    },
  });
  expect(attach.status(), await attach.text()).toBe(200);
  expect(await notice(pageId, 'IDEA_APPROVED')).toEqual({ recipientId: author.userId });
  mediaUrls.push(...(await mediaRows(idea.id)).map((row) => row.url));
  expect(mediaUrls).toHaveLength(3);
  for (const url of mediaUrls) {
    const key = keyFromUrl(url, s3Config().bucket);
    expect(key).toBeTruthy();
    expect(await objectExists(key!)).toBeTruthy();
  }
  await expectNoOrphans();
  await seedBrowserSession(page, author);
  await page.goto('/notificacoes');
  await page
    .getByTestId('notifications-center-item')
    .filter({ hasText: 'Ideia publicada' })
    .first()
    .getByTestId('notifications-open')
    .click();
  await expect(page).toHaveURL(new RegExp('/ideias/' + pageId));
});

test('gestão individual e em lote nas três contas isoladas', async ({ browser, request, adminToken }) => {
  test.setTimeout(180000);
  const accounts: import('../auth/support').Account[] = [];
  try {
    for (const role of ['admin', 'member', 'leader'] as const)
      accounts.push(await createAccount(request, adminToken, role));
    const tag = 'Avisos' + Date.now();
    for (let i = 0; i < 4; i++) await createEvent(request, adminToken, { title: tag + ' ' + i });
    for (const account of accounts) {
      const total = async () =>
        Number(
          (
            await queryOne<{ n: number }>(
              'SELECT COUNT(*) n FROM inbox_notifications WHERE recipientId=? AND preview LIKE ?',
              [account.id, '%' + tag + '%'],
            )
          )?.n,
        );
      await expect.poll(total, { timeout: 20000 }).toBe(4);
      const page = await browser.newPage();
      await seedBrowserSession(page, await loginAccount(request, account));
      await page.goto('/');
      const ctrl = (id: string) => page.getByTestId('notifications-' + id);
      await ctrl('button').click();
      await ctrl('view-all').click();
      await ctrl('source-events').click();
      await ctrl('search').fill(tag);
      await expect(page).toHaveURL(new RegExp('q=' + tag));
      await ctrl('status-unread').click();
      await expect(ctrl('center-item')).toHaveCount(4);
      await ctrl('toggle-read').first().click();
      await expect(ctrl('center-item')).toHaveCount(3);
      await ctrl('status-read').click();
      await expect(ctrl('center-item')).toHaveCount(1);
      await ctrl('toggle-read').first().click();
      await expect(ctrl('center-empty')).toBeVisible();
      await ctrl('status-all').click();
      await expect(ctrl('center-item')).toHaveCount(4);
      await ctrl('select-page').click();
      await ctrl('bulk-read').click();
      await expect(ctrl('toggle-read').first()).toHaveText('Marcar como não lida');
      await ctrl('select-page').click();
      await ctrl('bulk-unread').click();
      await expect(ctrl('toggle-read').first()).toHaveText('Marcar como lida');
      await ctrl('delete').first().click();
      await ctrl('confirm-delete').click();
      await expect(ctrl('center-item')).toHaveCount(3);
      await ctrl('select-item').first().click();
      await ctrl('select-item').nth(1).click();
      await ctrl('bulk-delete').click();
      await ctrl('confirm-delete').click();
      await expect(ctrl('center-item')).toHaveCount(1);
      await ctrl('read-all').click();
      await ctrl('clear-read').click();
      await ctrl('confirm-delete').click();
      await expect.poll(total).toBe(0);
      await page.close();
    }
  } finally {
    await removeAccounts(
      request,
      adminToken,
      accounts.map((account) => account.id),
    );
  }
});
