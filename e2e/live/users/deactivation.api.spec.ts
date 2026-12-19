import { expect, test } from "../support/live";
import { queryOne } from "../support/db";
import { createActor, removeActors, send } from "./support";

for (const role of ["member", "leader"] as const) {
  test(`desativar ${role} revoga acesso e renovação da sessão existente`, async ({
    request,
    adminToken,
  }) => {
    const actor = await createActor(
      request,
      adminToken,
      role,
      "deactivate-" + role,
    );
    try {
      expect(
        (await send(request, "GET", "/auth/me", actor.token)).status(),
      ).toBe(200);
      const update = await send(
        request,
        "PUT",
        "/users/" + actor.id,
        adminToken,
        { active: false },
      );
      expect(update.status()).toBe(200);
      const stored = await queryOne<{ active: number; revoked: number }>(
        "SELECT active, refreshToken IS NULL AS revoked FROM users WHERE id = ?",
        [actor.id],
      );
      expect(stored?.active).toBe(0);
      const me = await send(request, "GET", "/auth/me", actor.token);
      const refresh = await send(request, "POST", "/auth/refresh", undefined, {
        refreshToken: actor.refreshToken,
      });
      expect({
        me: me.status(),
        refresh: refresh.status(),
        revoked: stored?.revoked,
      }).toEqual({ me: 401, refresh: 401, revoked: 1 });
    } finally {
      await removeActors(request, adminToken, [actor.id]);
    }
  });
}
