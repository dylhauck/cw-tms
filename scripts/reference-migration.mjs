import { readdir, readFile } from "node:fs/promises";
import { Client } from "pg";
import { migrationDatabaseUrl } from "./migration-database-url.mjs";

// Only deploy reviewed, additive SQL. Prisma deploy applies every pending
// migration, so validate the entire pending set before invoking it.
const target = "20261223014000_shipment_declared_value";
const expected = "ALTER TABLE \"Shipment\" ADD COLUMN \"declaredValue\" DECIMAL(12,2);";
async function reviewedMigrationPending(target, expected, prerequisites = {}) {
  if (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET)
    throw new Error("Production database and authentication environment must be configured.");
  const reviewed = new Map([[target, expected], ...Object.entries(prerequisites)]);
  for (const [name, expectedSql] of reviewed) {
    const sql = (await readFile("prisma/migrations/" + name + "/migration.sql", "utf8")).replace(/^--.*$/gm, "").replace(/\s+/g, " ").trim();
    if (sql !== expectedSql) throw new Error("Migration differs from reviewed additive SQL: " + name);
  }
  const folders = (await readdir("prisma/migrations", { withFileTypes: true })).filter(e => e.isDirectory()).map(e => e.name);
  const connectionString = migrationDatabaseUrl(process.env.DATABASE_URL);
  const url = new URL(connectionString);
  const schema = url.searchParams.get("schema") || "public";
  const quoted = '"' + schema.replaceAll('"', '""') + '"';
  const client = new Client({ connectionString, connectionTimeoutMillis: 15000, query_timeout: 15000 });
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
    console.log(target + " migration already applied.");
    return false;
  }
  const pending = folders.filter(name => !applied.has(name)).sort();
  if (!pending.includes(target) || pending.some(name => !reviewed.has(name)))
    throw new Error("Unexpected pending migrations; no automatic migration attempted. Pending: " + pending.join(", "));
  console.log("Verified migration history and reviewed SQL; applying: " + pending.join(", ") + ".");
  if (target === "20261228170000_saved_location_notes") await reportNotesMigrationLock(connectionString);
  return true;
}

export function referenceMigrationPending() { return reviewedMigrationPending(target, expected); }
export function completedMigrationPending() {
  return reviewedMigrationPending("20261223160000_shipment_completed_status", "ALTER TYPE \"ShipmentStatus\" ADD VALUE IF NOT EXISTS 'COMPLETED';");
}

export function locationDefaultsMigrationPending() {
  return reviewedMigrationPending("20261228170000_saved_location_notes", "ALTER TABLE \"CustomerLocation\" ADD COLUMN \"internalNotes\" TEXT, ADD COLUMN \"instructions\" TEXT;", {
    "20261228161000_saved_location_defaults": "ALTER TABLE \"CustomerLocation\" ADD COLUMN \"openTime\" TEXT, ADD COLUMN \"closeTime\" TEXT, ADD COLUMN \"accessorials\" JSONB, ADD COLUMN \"locationRole\" TEXT NOT NULL DEFAULT 'BOTH';",
    // Older additive migration for the existing Completed shipment status.
    // No records are changed; Prisma must apply pending migrations in order.
    "20261223160000_shipment_completed_status": "ALTER TYPE \"ShipmentStatus\" ADD VALUE IF NOT EXISTS 'COMPLETED';",
  });
}

/** Read-only diagnostics for the lock left by the failed pooled migration. */
async function reportNotesMigrationLock(connectionString) {
  const client = new Client({ connectionString, connectionTimeoutMillis: 15000, query_timeout: 15000 });
  try {
    await client.connect();
    const { rows } = await client.query(`
      SELECT l.granted, a.state, a.xact_start IS NULL AS no_transaction,
        extract(epoch FROM clock_timestamp() - a.state_change)::integer AS idle_seconds
      FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid
      WHERE l.locktype = 'advisory' AND l.classid = 0 AND l.objid = 72707369
        AND l.objsubid = 1 AND l.database = (SELECT oid FROM pg_database WHERE datname = current_database())
        AND a.pid <> pg_backend_pid()
    `);
    if (rows.length) console.log("Prisma advisory lock is held; normal migration lock acquisition will be attempted:", JSON.stringify(rows));
  } finally { await client.end().catch(() => {}); }
}
