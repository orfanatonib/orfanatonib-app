import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect } from "@playwright/test";

const execute = promisify(execFile);

export async function auditEventId(requestId: string) {
  expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
  let eventId = "";
  await expect
    .poll(
      async () => {
        eventId = await queryAudit(requestId, "Items[0].eventId.S");
        return eventId;
      },
      { timeout: 20000 },
    )
    .toMatch(/^[0-9a-f-]{36}$/);
  return eventId;
}

async function queryAudit(requestId: string, query: string) {
  expect(requestId).toMatch(/^[0-9a-f-]{36}$/);
  const { stdout } = await execute(
    "aws",
    [
      "--endpoint-url",
      "http://localhost:4566",
      "--region",
      "us-east-1",
      "dynamodb",
      "query",
      "--table-name",
      "orfanatonib-log-records-local",
      "--index-name",
      "gsi1-request",
      "--key-condition-expression",
      "gsi1pk = :request",
      "--filter-expression",
      "recordType = :audit",
      "--expression-attribute-values",
      JSON.stringify({
        ":request": { S: `REQUEST#${requestId}` },
        ":audit": { S: "audit" },
      }),
      "--projection-expression",
      "eventId, occurrenceCount, actionName",
      "--query",
      query,
      "--output",
      "text",
    ],
    {
      timeout: 10000,
      env: {
        PATH: process.env.PATH,
        AWS_ACCESS_KEY_ID: "test",
        AWS_SECRET_ACCESS_KEY: "test",
        AWS_EC2_METADATA_DISABLED: "true",
        NO_PROXY: "localhost",
      },
    },
  );

  return stdout.trim();
}

export async function userUpdateOccurrences(requestIds: string[]) {
  const counts = await Promise.all(
    requestIds.map(async (id) => {
      const value = await queryAudit(
        id,
        "Items[?actionName.S=='UserModule.UserController.update'].occurrenceCount.N",
      );
      return value === "" ? 0 : Number(value);
    }),
  );
  return counts.reduce((sum, count) => sum + count, 0);
}
