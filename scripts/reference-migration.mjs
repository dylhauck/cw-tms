import { readdir, readFile } from "node:fs/promises";
import { Client } from "pg";

// This flag authorizes only the reviewed, additive references migration.
// Never silently run older, failed or unrelated pending migrations.
const target = "20261223000000_add_linehaul_pickup_and_manual_carrier";
const expected = "ALTER TABLE \"Quote\" ADD COLUMN \"carrierNameOverride\" TEXT, ADD COLUMN \"linehaulPickupNumber\" TEXT; ALTER TABLE \"Shipment\" ADD COLUMN \"carrierNameOverride\" TEXT, ADD COLUMN \"linehaulPickupNumber\" TEXT;";
export async function referenceMigrationPending() {
  if (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET)
    throw new Error("Production database and authentication environment must be configured.");
  const sql = (await readFile("prisma/migrations/" + target + "/migration.sql", "utf8")).replace(/^--.*$/gm, "").replace(/\s+/g, " ").trim();
  if (sql !== expected) throw new Error("Reference migration differs from the reviewed additive SQL.");
  const folders = (await readdir("prisma/migrations", { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name);
  const url = new URL(process.env.DATABASE_URL);
  const schema = url.searchParams.get("schema") || "public";
  const quoted = '"' + schema.replaceAll('"', '""') + '"';
  const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 15000, query_timeout: 15000 });
  let rows;
  try {
    await client.connect();
    const result = await client.query('SELECT migration_name, finished_at, rolled_back_at FROM ' + quoted + '."_prisma_migrations"');
    rows = result.rows;
  } catch {
    throw new Error("Could not verify database migration history. No migration was attempted.");
  } finally { await client.end().catch(() => {}); }
  if (rows.some(r => !r.finished_at && !r.rolled_back_at)) throw new Error("Unresolved migration history; no automatic migration attempted.");
  const applied = new Set(rows.filter(r => r.finished_at && !r.rolled_back_at).map(r => r.migration_name));
  if (applied.has(target)) {
    console.log("Linehaul reference migration already applied.");
    return false;
  }
  const pending = folders.filter(name => !applied.has(name));
  if (pending.length !== 1 || pending[0] !== target)
    throw new Error("Unexpected pending migrations; no automatic migration attempted.");
  console.log("Verified migration history; applying only the reviewed additive linehaul reference migration.");
  return true;
}
