import { dynamo, queryRequest } from "../support/local-dynamo";
import { API_URL } from "../../../playwright.live.config";
import { authHeaders, expect, test } from "../support/live";
import { closeDb } from "../support/db";
import {
  adminSession,
  createAccount,
  loginAccount,
  removeAccounts,
  userRow,
} from "./support";

test("uma sessão só admite uma renovação por versão mesmo em duas abas", async ({
  request,
}) => {
  const admin = (await adminSession(request)).accessToken;
  const account = await createAccount(request, admin, "member");
  try {
    const session = await loginAccount(request, account);
    const rotate = () =>
      request.post(API_URL + "/auth/refresh", {
        data: { refreshToken: session.refreshToken },
      });
    const replies = await Promise.all([rotate(), rotate()]);
    const statuses = replies.map((r) => r.status()).sort();
    const saved = (await userRow(account.id)).refreshToken;
    const successful = await Promise.all(
      replies
        .filter((r) => r.ok())
        .map(
          async (r) =>
            ((await r.json()) as { refreshToken: string }).refreshToken,
        ),
    );
    expect(successful.filter((token) => token === saved)).toHaveLength(1);
    expect(statuses).toEqual([201, 401]);
    expect((await rotate()).status()).toBe(401);
  } finally {
    await removeAccounts(request, admin, [account.id]);
    await closeDb();
  }
});

test("DynamoDB audita login e logout sem expor segredos e silencia renovação bem-sucedida", async ({
  request,
}) => {
  const admin = (await adminSession(request)).accessToken;
  const account = await createAccount(request, admin, "member");
  try {
    const start = new Date(Date.now() - 300000).toISOString();
    const logins = async () => {
      const days = new Set([
        start.slice(0, 10),
        new Date().toISOString().slice(0, 10),
      ]);
      const counts = new Map<string, { count: number; raw: string }>();
      for (const day of days) {
        const result = await dynamo(
          "query",
          "--consistent-read",
          "--key-condition-expression",
          "pk = :p AND sk >= :start",
          "--filter-expression",
          "actionName = :a AND outcome = :o",
          "--expression-attribute-values",
          JSON.stringify({
            ":p": { S: "STREAM#audit#DAY#" + day },
            ":start": { S: start },
            ":a": { S: "AuthModule.AuthController.login" },
            ":o": { S: "succeeded" },
          }),
        );
        const { Items } = JSON.parse(result) as {
          Items: { eventId: { S: string }; occurrenceCount?: { N: string } }[];
        };
        for (const item of Items)
          counts.set(item.eventId.S, {
            count: Number(item.occurrenceCount?.N ?? 1),
            raw: JSON.stringify(item),
          });
      }
      return counts;
    };
    const before = await logins();
    const login = await request.post(API_URL + "/auth/login", {
      data: { email: account.email, password: account.password },
    });
    expect(login.status()).toBe(201);
    const session = (await login.json()) as {
      accessToken: string;
      refreshToken: string;
      user: Record<string, unknown>;
    };
    for (const key of ["password", "refreshToken"])
      expect(Object.keys(session.user)).not.toContain(key);
    const refresh = await request.post(API_URL + "/auth/refresh", {
      data: { refreshToken: session.refreshToken },
    });
    expect(refresh.status()).toBe(201);
    const next = (await refresh.json()) as {
      accessToken: string;
      refreshToken: string;
    };
    const secrets = [
      account.email,
      account.password,
      (await userRow(account.id)).password,
      session.accessToken,
      session.refreshToken,
      next.accessToken,
      next.refreshToken,
    ];
    const logout = await request.post(API_URL + "/auth/logout", {
      headers: authHeaders(next.accessToken),
    });
    expect(logout.status()).toBe(201);
    expect((await userRow(account.id)).refreshToken).toBeNull();
    const increments = async () =>
      [...(await logins())]
        .map(([id, item]) => ({
          ...item,
          delta: item.count - (before.get(id)?.count ?? 0),
        }))
        .filter((item) => item.delta !== 0);
    await expect
      .poll(async () => (await increments()).map((item) => item.delta))
      .toEqual([1]);
    const [added] = await increments();
    expect(secrets.some((value) => added.raw.includes(value))).toBe(false);
    for (const response of [logout, refresh]) {
      const rid = response.headers()["x-request-id"];
      expect(rid).toBeTruthy();
      const records = await queryRequest(rid);
      expect(records.some((record) => record.recordType.S === "audit")).toBe(
        response === logout,
      );
      expect(
        secrets.some((value) => JSON.stringify(records).includes(value)),
      ).toBe(false);
    }
  } finally {
    await removeAccounts(request, admin, [account.id]);
    await closeDb();
  }
});
