import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { authHeaders, loginAs, test, expect } from "../support/live";
import { RUN_TAG } from "../support/factory";
import { outboxFor } from "../auth/support";
import { closeDb } from "../support/db";

test.afterAll(async () => {
  await closeDb();
});
test("catálogo inteiro em texto e HTML, com chave-mestra, bloqueio individual e entrega local", async ({
  request,
}) => {
  const headers = authHeaders((await loginAs(request, "admin")).accessToken);
  const response = await request.get("/email-previews", { headers });
  expect(response.status()).toBe(200);
  const { templates } = (await response.json()) as {
    templates: { key: string }[];
  };
  const keys = templates.map((t) => t.key).sort();
  expect(new Set(keys).size).toBe(16);
  for (const key of keys) {
    for (const suffix of ["", "/text"]) {
      const res = await request.get("/email-previews/" + key + suffix, {
        headers,
      });
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain(
        suffix ? "text/plain" : "text/html",
      );
      const body = await res.text();
      expect(body.trim().length).toBeGreaterThan(10);
      expect(body).not.toMatch(/undefined|\{\{[^}]+\}\}|\$\{[^}]+\}/);
    }
  }
  const master = "email_delivery";
  const flags = keys.map(
    (key) => "email_" + key.replace(/^email-/, "").replaceAll("-", "_"),
  );
  const change = async (key: string, enabled: boolean) => {
    const reply = await request.patch("/feature-flags/" + key, {
      headers,
      data: { enabled },
    });
    expect(reply.status(), key).toBe(200);
  };
  for (const flag of [master, ...flags]) {
    const initial = await request.get("/feature-flags/" + flag, { headers });
    expect((await initial.json()).enabled, flag).toBe(false);
  }
  try {
    for (const mode of ["individual", "master", "allowed"]) {
      await change(master, mode !== "master");
      if (mode === "master") for (const key of flags) await change(key, true);
      const recipient = RUN_TAG + "-" + mode + "@orfanatonib.test";
      await promisify(execFile)(
        process.execPath,
        ["scripts/local-email-samples.cjs", recipient],
        { cwd: "../orfanatonib-api" },
      );
      const rows = async () =>
        (await outboxFor(recipient)).sort((a, b) =>
          a.templateKey.localeCompare(b.templateKey),
        );
      const expected = keys.map((templateKey) => ({
        templateKey,
        status: mode === "allowed" ? "sent" : "skipped",
      }));
      if (mode === "allowed") {
        // O worker de produção executa uma vez por minuto.
        await expect
          .poll(rows, { intervals: [1000, 3000], timeout: 75000 })
          .toEqual(expected);
      } else expect(await rows()).toEqual(expected);
    }
  } finally {
    await change(master, false);
    for (const key of flags) await change(key, false);
  }
});
