import { API_URL } from '../../../playwright.live.config';
import { authHeaders, expect, loginAs, test } from '../support/live';
import { closeDb, queryOne } from '../support/db';
import { massCount } from '../support/keep-data';
import { create } from '../contacts/support';
import { createAccount, loginAccount, removeAccounts } from '../auth/support';
const url = API_URL + '/notifications/me';
test.afterAll(async () => {
  await closeDb();
});
test('contato público, filtros, leitura e exclusão isoladas por destinatário', async ({ request, adminToken }) => {
  const account = await createAccount(request, adminToken, 'admin');
  try {
    const headers = authHeaders((await loginAccount(request, account)).accessToken);
    const other = authHeaders((await loginAs(request, 'leader')).accessToken);
    const ids: string[] = [];
    const size = massCount();
    for (let k = 0; k < size; k++) {
      const contact = await create(request, { name: 'Contato Central' });
      const row = () =>
        queryOne<{ id: string }>(
          'SELECT id FROM inbox_notifications WHERE recipientId=? AND targetId=? AND type=?',
          [account.id, contact.id, 'CONTACT_RECEIVED'],
        );
      await expect.poll(row).toBeTruthy();
      ids.push((await row())!.id);
    }
    const id = ids[0];
    const state = () =>
      queryOne<{ readAt: string | null }>('SELECT readAt FROM inbox_notifications WHERE id=?', [id]);
    expect((await request.patch(url + '/' + id + '/unread', { headers: other })).status()).toBe(404);
    expect((await request.delete(url + '/' + id, { headers: other })).status()).toBe(404);
    expect(
      (await (await request.post(url + '/bulk-status', { headers: other, data: { ids, read: true } })).json())
        .updatedCount,
    ).toBe(0);
    expect(
      (await (await request.post(url + '/bulk-delete', { headers: other, data: { ids } })).json()).deletedCount,
    ).toBe(0);
    expect((await state())?.readAt).toBeNull();
    expect((await request.post(url + '/bulk-status', { headers, data: { ids: [], read: false } })).status()).toBe(
      400,
    );
    expect(
      (await (await request.post(url + '/bulk-status', { headers, data: { ids, read: true } })).json())
        .updatedCount,
    ).toBe(size);
    expect((await state())?.readAt).toBeTruthy();
    const list = async (search: string) =>
      (
        await request.get(url, { headers, params: { search, status: 'READ', source: 'PUBLIC_INTERACTION' } })
      ).json();
    expect((await list('contato')).total).toBe(size);
    expect((await list('%')).total).toBe(0);
    expect((await request.patch(url + '/' + id + '/unread', { headers })).ok()).toBeTruthy();
    expect((await state())?.readAt).toBeNull();
    expect((await (await request.delete(url + '/read', { headers })).json()).deletedCount).toBe(size - 1);
    expect(
      (await (await request.post(url + '/bulk-delete', { headers, data: { ids } })).json()).deletedCount,
    ).toBe(1);
    expect(await state()).toBeNull();
  } finally {
    await removeAccounts(request, adminToken, [account.id]);
  }
});
