import { spawnSync } from "node:child_process";
import { referenceMigrationPending, completedMigrationPending, locationDefaultsMigrationPending } from "./reference-migration.mjs";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run("npx", ["--no-install", "prisma", "generate"]);
run("npm", ["run", "test:rating"]);
run("npx", ["--no-install", "tsx", "--test", "src/lib/shipment-references.test.ts", "src/lib/stop-address.test.ts", "src/lib/shipment-edit.test.ts", "src/lib/stop-schedule.test.ts", "src/lib/revenue-period.test.ts", "src/lib/operations-queues.test.ts", "src/lib/sales-periods.test.ts", "src/lib/search-statuses.test.ts", "src/lib/location-defaults.test.ts", "src/lib/customer-notes.test.ts", "src/lib/directory-search.test.ts", "src/lib/commodity-hazmat.test.ts", "src/lib/carrier-profile.test.ts", "src/lib/attachment-types.test.ts", "src/lib/customer-excel.test.ts", "src/lib/record-activity-diff.test.ts", "src/lib/record-assignments.test.ts", "src/lib/generated-shipment-pdf.test.ts"]);
run("npm", ["run", "build"]);

// Only the explicitly configured production environment may migrate its database.
// Do not run migrations during previews or against an unconfigured database.
if (process.env.VERCEL_ENV === "production" && process.env.CW_APPLY_REFERENCE_MIGRATION === "true") {
  if (await referenceMigrationPending()) {
    run("npx", ["--no-install", "prisma", "migrate", "deploy"]);
  }
} else if (process.env.VERCEL_ENV === "production" && process.env.CW_AUTO_MIGRATE === "true") {
  if (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET) {
    throw new Error("Production database and authentication environment must be configured.");
  }
  run("npx", ["--no-install", "prisma", "migrate", "deploy"]);
}

if (process.env.VERCEL_ENV === "production" && process.env.CW_APPLY_COMPLETED_MIGRATION === "true") {
  if (await completedMigrationPending()) run("npx", ["--no-install", "prisma", "migrate", "deploy"]);
}

if (process.env.VERCEL_ENV === "production" && process.env.CW_APPLY_LOCATION_DEFAULTS_MIGRATION === "true") {
  if (await locationDefaultsMigrationPending()) run("npx", ["--no-install", "prisma", "migrate", "deploy"]);
}
