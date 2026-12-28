// Neon exposes a direct endpoint for the same database by removing the
// -pooler suffix from the endpoint label. Use it only for migration tooling.
// Prisma's session-level advisory lock must not pass through transaction pooling.
export function migrationDatabaseUrl(connectionString) {
  if (!connectionString) throw new Error("Production database must be configured.");
  const url = new URL(connectionString);
  if (/^ep-[a-z0-9-]+-pooler\.[a-z0-9.-]+\.neon\.tech$/i.test(url.hostname)) {
    url.hostname = url.hostname.replace(/-pooler\./i, ".");
    url.searchParams.delete("pgbouncer");
    return url.toString();
  }
  return connectionString;
}
