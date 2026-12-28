import { spawnSync } from "node:child_process";
import { migrationDatabaseUrl } from "./migration-database-url.mjs";
import { referenceMigrationPending, completedMigrationPending, locationDefaultsMigrationPending } from "./reference-migration.mjs";

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: process.platform === "win32", env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
function deployMigrations() {
  // Only this subprocess uses the direct connection. Runtime pooling is unchanged.
  run("npx", ["--no-install", "prisma", "migrate", "deploy"], {
    ...process.env, DATABASE_URL: migrationDatabaseUrl(process.env.DATABASE_URL),
  });
}
run("node", ["--test", "scripts/migration-database-url.test.mjs"]);
run("npx", ["--no-install", "prisma", "generate"]);
run("npm", ["run", "test:rating"]);
run("npx", ["--no-install", "tsx", "--test", "src/lib/shipment-references.test.ts", "src/lib/stop-address.test.ts", "src/lib/shipment-edit.test.ts", "src/lib/stop-schedule.test.ts", "src/lib/revenue-period.test.ts", "src/lib/operations-queues.test.ts", "src/lib/sales-periods.test.ts", "src/lib/search-statuses.test.ts", "src/lib/location-defaults.test.ts"]);
run("npm", ["run", "build"]);

// Only the explicitly configured production environment may migrate its database.
// Do not run migrations during previews or against an unconfigured database.
if (process.env.VERCEL_ENV === "production" && process.env.CW_APPLY_REFERENCE_MIGRATION === "true") {
  if (await referenceMigrationPending()) {
    deployMigrations();
  }
} else if (process.env.VERCEL_ENV === "production" && process.env.CW_AUTO_MIGRATE === "true") {
  if (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET) {
    throw new Error("Production database and authentication environment must be configured.");
  }
  deployMigrations();
}

if (process.env.VERCEL_ENV === "production" && process.env.CW_APPLY_COMPLETED_MIGRATION === "true") {
  if (await completedMigrationPending()) deployMigrations();
}

if (process.env.VERCEL_ENV === "production" && process.env.CW_APPLY_LOCATION_DEFAULTS_MIGRATION === "true") {
  if (await locationDefaultsMigrationPending()) deployMigrations();
}
