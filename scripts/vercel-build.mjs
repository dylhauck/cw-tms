import { spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: process.platform === "win32" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
run("npx", ["--no-install", "prisma", "generate"]);
run("npm", ["run", "test:rating"]);
run("npx", ["--no-install", "tsx", "--test", "src/lib/shipment-references.test.ts"]);
run("npm", ["run", "build"]);

// Only the explicitly configured production environment may migrate its database.
// Do not run migrations during previews or against an unconfigured database.
if (process.env.VERCEL_ENV === "production" && process.env.CW_AUTO_MIGRATE === "true") {
  if (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET) {
    throw new Error("Production database and authentication environment must be configured.");
  }
  run("npx", ["--no-install", "prisma", "migrate", "deploy"]);
}
