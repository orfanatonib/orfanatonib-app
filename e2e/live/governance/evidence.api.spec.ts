import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import { API_URL } from "../../../playwright.live.config";
import { authHeaders, loginAs, test, expect } from "../support/live";
import { closeDb, queryOne } from "../support/db";
import { RUN_TAG } from "../support/factory";
const table = "orfanatonib-log-records-local";
async function dynamo(command: string, ...args: string[]) {
  const { stdout } = await promisify(execFile)(
    "aws",
    [
      "--endpoint-url",
      "http://localhost:4566",
      "--region",
      "us-east-1",
      "dynamodb",
      command,
      "--table-name",
      table,
      ...args,
      "--output",
      "json",
    ],
    {
      env: {
        PATH: process.env.PATH,
        AWS_ACCESS_KEY_ID: "test",
        AWS_SECRET_ACCESS_KEY: "test",
        AWS_EC2_METADATA_DISABLED: "true",
        NO_PROXY: "localhost",
      },
    },
  );
  return stdout;
}
async function queryRequest(requestId: string) {
  const stdout = await dynamo(
    "query",
    "--index-name",
    "gsi1-request",
    "--key-condition-expression",
    "gsi1pk = :key",
    "--expression-attribute-values",
    JSON.stringify({ ":key": { S: "REQUEST#" + requestId } }),
  );
  return (JSON.parse(stdout) as { Items: Record<string, { S?: string }>[] })
    .Items;
}
test.afterAll(async () => {
  await closeDb();
});
for (const provider of ["openai", "gemini"]) {
  test(
    provider + " grava chave sintética cifrada e não a devolve",
    async ({ request }) => {
      const { accessToken } = await loginAs(request, "admin");
      const headers = authHeaders(accessToken);
      const endpoint =
        API_URL + "/api/v1/lessons/providers/" + provider + "/settings";
      const get = async () =>
        (await (await request.get(endpoint, { headers })).json()) as {
          hasApiKey: boolean;
        };
      expect(
        (await get()).hasApiKey,
        "usar perfil local sem chave prévia",
      ).toBe(false);
      const fake = "sk-" + RUN_TAG + "-" + randomUUID();
      try {
        const put = await request.put(endpoint, {
          headers,
          data: { apiKey: fake },
        });
        expect(put.status()).toBe(200);
        const saved = await queryOne<{ encrypted: number; cleartext: number }>(
          "SELECT (settings->>'$.apiKey' LIKE 'enc:v2:%') AS encrypted, (settings->>'$.apiKey'=?) AS cleartext FROM ai_provider_settings WHERE provider=?",
          [fake, provider],
        );
        expect(saved).toEqual({ encrypted: 1, cleartext: 0 });
        const current = await get();
        expect(current.hasApiKey).toBe(true);
        const raw = JSON.stringify(current) + (await put.text());
        expect(raw.includes(fake) || raw.includes("enc:v")).toBe(false);
        const rid = put.headers()["x-request-id"];
        expect(rid).toBeTruthy();
        await expect
          .poll(async () => (await queryRequest(rid)).length)
          .toBeGreaterThan(0);
        const logs = JSON.stringify(await queryRequest(rid));
        expect(logs.includes(fake) || logs.includes(accessToken)).toBe(false);
      } finally {
        expect(
          (await request.put(endpoint, { headers, data: { apiKey: "" } })).ok(),
        ).toBe(true);
        expect((await get()).hasApiKey).toBe(false);
      }
    },
  );
}
test("evento real no GSI, filtros e retenção por item e intervalo", async ({
  request,
}) => {
  const { accessToken } = await loginAs(request, "admin");
  const headers = authHeaders(accessToken);
  const key = RUN_TAG.toLowerCase() + "-gov";
  const canary = randomUUID();
  const from = new Date(Date.now() - 60000).toISOString();
  const res = await request.post(API_URL + "/feature-flags", {
    headers: { ...headers, Cookie: "session=" + canary },
    data: { key, name: "Teste " + RUN_TAG, targetRoles: ["leader"] },
  });
  expect(res.status()).toBe(201);
  try {
    const requestId = res.headers()["x-request-id"];
    const lookup = async () =>
      (await queryRequest(requestId)).find((r) => r.recordType.S === "audit");
    await expect.poll(async () => Boolean(await lookup())).toBe(true);
    const record = await lookup();
    if (!record) throw new Error("GSI sem evento de auditoria");
    const raw = JSON.stringify(record);
    expect(raw.includes(accessToken) || raw.includes(canary)).toBe(false);
    const eventId = record.eventId.S!;
    const occurredAt = record.occurredAt.S!;
    expect(record.actorRole.S).toBe("admin");
    const uri = API_URL + "/log-records/audit";
    const params = {
      from,
      to: new Date(Date.now() + 1000).toISOString(),
      actorId: record.actorId.S!,
      actorRole: "admin",
      sourceType: "http",
      actionName: "FlagsController",
      outcome: "succeeded",
      requestId,
    };
    const found = await request.get(uri, { headers, params });
    expect(found.status()).toBe(200);
    expect((await found.json()).data).toEqual([
      expect.objectContaining({ eventId, requestId }),
    ]);
    for (const path of [
      uri + "/" + eventId + "?occurredAt=" + encodeURIComponent(occurredAt),
      uri +
        "?" +
        new URLSearchParams({
          from: occurredAt,
          to: new Date(Date.parse(occurredAt) + 1).toISOString(),
        }),
    ]) {
      const denied = await request.delete(path, { headers });
      expect(denied.status()).toBe(409);
      expect(await denied.text()).toContain("LOG_9102");
      expect((await lookup())?.eventId.S).toBe(eventId);
    }
  } finally {
    expect(
      (
        await request.delete(API_URL + "/feature-flags/" + key, { headers })
      ).ok(),
    ).toBe(true);
  }
});
test("janela máxima de consulta e código de erro", async ({ request }) => {
  const headers = authHeaders((await loginAs(request, "admin")).accessToken);
  const to = new Date().toISOString();
  for (const stream of ["observability", "audit"]) {
    const res = await request.get(API_URL + "/log-records/" + stream, {
      headers,
      params: {
        to,
        from: new Date(Date.parse(to) - 32 * 86400000).toISOString(),
      },
    });
    expect(res.status()).toBe(400);
    expect(await res.text()).toContain("VAL_4005");
  }
  const invalid = await request.get(API_URL + "/log-records/observability", {
    headers,
    params: {
      to,
      from: new Date(Date.parse(to) - 60000).toISOString(),
      errorCode: "invalido!",
    },
  });
  expect(invalid.status()).toBe(400);
});
for (const stream of ["audit", "observability"]) {
  test(
    stream + " remove apenas fixtures antigas por ID e intervalo",
    async ({ request }) => {
      const headers = authHeaders(
        (await loginAs(request, "admin")).accessToken,
      );
      const uri = API_URL + "/log-records/" + stream;
      const from = new Date(
        Date.UTC(2001, 0, 1) + Math.floor(Math.random() * 31536000000),
      ).toISOString();
      const to = new Date(Date.parse(from) + 1).toISOString();
      const pk = { S: "STREAM#" + stream + "#DAY#" + from.slice(0, 10) };
      const keys = [randomUUID(), randomUUID()].map((eventId) => ({
        pk,
        sk: { S: from + "#" + eventId },
      }));
      const ids = keys.map((k) => k.sk.S.split("#")[1]);
      const inRange = async () => {
        const result = await dynamo(
          "query",
          "--consistent-read",
          "--key-condition-expression",
          "pk = :pk AND sk BETWEEN :a AND :b",
          "--expression-attribute-values",
          JSON.stringify({
            ":pk": pk,
            ":a": { S: from },
            ":b": { S: to + "#~" },
          }),
          "--projection-expression",
          "sk",
        );
        return (
          JSON.parse(result) as { Items: { sk: { S: string } }[] }
        ).Items.map((i) => i.sk.S).sort();
      };
      expect(await inRange()).toEqual([]);
      const created = [];
      try {
        for (const [i, key] of keys.entries()) {
          await dynamo(
            "put-item",
            "--condition-expression",
            "attribute_not_exists(pk)",
            "--item",
            JSON.stringify({
              ...key,
              eventId: { S: ids[i] },
              occurredAt: { S: from },
              recordType: { S: stream },
            }),
          );
          created.push(key);
        }
        expect(await inRange()).toEqual(keys.map((k) => k.sk.S).sort());
        for (const [path, remaining] of [
          [
            uri + "/" + ids[0] + "?occurredAt=" + encodeURIComponent(from),
            [keys[1].sk.S],
          ],
          [uri + "?" + new URLSearchParams({ from, to }), []],
        ] as const) {
          const response = await request.delete(path, { headers });
          expect(response.status()).toBe(200);
          expect(await response.json()).toMatchObject({ deleted: 1 });
          expect(await inRange()).toEqual(remaining);
        }
      } finally {
        for (const key of created)
          await dynamo("delete-item", "--key", JSON.stringify(key));
      }
    },
  );
}

test("incluir membro no público de usuários não concede administração", async ({
  request,
}) => {
  const admin = authHeaders((await loginAs(request, "admin")).accessToken);
  const headers = authHeaders((await loginAs(request, "member")).accessToken);
  const uri = API_URL + "/feature-flags/user_management";
  const original = await request.get(uri, { headers: admin });
  expect(original.status()).toBe(200);
  const { enabled, targetRoles } = (await original.json()) as {
    enabled: boolean;
    targetRoles: string[];
  };
  expect(Array.isArray(targetRoles)).toBe(true);
  try {
    expect(
      (
        await request.patch(uri, {
          headers: admin,
          data: { enabled: true, targetRoles: ["admin", "member"] },
        })
      ).ok(),
    ).toBe(true);
    const map = await request.get(API_URL + "/feature-flags/map", { headers });
    expect((await map.json()).user_management).toBe(true);
    const blocked = await request.get(API_URL + "/users", { headers });
    expect(blocked.status()).toBe(403);
    expect(await blocked.text()).not.toContain("FEATURE_DISABLED");
  } finally {
    expect(
      (
        await request.patch(uri, {
          headers: admin,
          data: { enabled, targetRoles },
        })
      ).ok(),
    ).toBe(true);
  }
});
