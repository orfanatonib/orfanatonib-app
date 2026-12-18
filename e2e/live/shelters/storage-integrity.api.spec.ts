import { test } from "../support/live";
import { closeDb } from "../support/db";
import { expectNoBrokenRefs, expectNoOrphans } from "../support/s3";

test.afterAll(async () => { await closeDb(); });

test("Abrigos | integridade global das referências de uploads após as jornadas", async () => {
  await test.step("Todo upload listado possui referência", () => expectNoOrphans());
  await test.step("Toda referência de upload corresponde a um objeto", () => expectNoBrokenRefs());
});
