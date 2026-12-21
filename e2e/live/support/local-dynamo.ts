import { execFile } from "node:child_process";
import { promisify } from "node:util";
const table = "orfanatonib-log-records-local";
export async function dynamo(command: string, ...args: string[]) {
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
export async function queryRequest(requestId: string) {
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
