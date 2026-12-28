import { test } from "node:test";
import assert from "node:assert/strict";
import { migrationDatabaseUrl } from "./migration-database-url.mjs";

test("Neon migrations use the direct endpoint and retain database and TLS options", () => {
  const input = "postgresql://user:fake%40password@ep-example-pooler.c-3.us-east-2.aws.neon.tech/db?sslmode=require&channel_binding=require&schema=custom&pgbouncer=true";
  const actual = new URL(migrationDatabaseUrl(input));
  assert.equal(actual.hostname, "ep-example.c-3.us-east-2.aws.neon.tech");
  assert.equal(actual.username, "user");
  assert.equal(actual.password, "fake%40password");
  assert.equal(actual.pathname, "/db");
  assert.equal(actual.searchParams.get("sslmode"), "require");
  assert.equal(actual.searchParams.get("channel_binding"), "require");
  assert.equal(actual.searchParams.get("schema"), "custom");
  assert.equal(actual.searchParams.has("pgbouncer"), false);
});
test("other providers and existing direct URLs are unchanged", () => {
  for (const input of ["postgresql://user:pass@ep-example.c-3.us-east-2.aws.neon.tech/db?sslmode=require", "postgresql://user:pass@ep-example-pooler.example.com/db?pgbouncer=true", "postgresql://localhost/db"]) {
    assert.equal(migrationDatabaseUrl(input), input);
  }
  assert.throws(() => migrationDatabaseUrl(undefined));
});
