# CW TMS hosting

This is an internal staff-only application. Keep all deployments protected by Vercel Authentication (including production) while access controls are reviewed. Customer portal access is not enabled. The public repository previously contained a default login password; remove it from all active accounts and rotate any reused credentials before connecting real data. Removing the default from source does not remove it from Git history.

Configure environment variables directly in Vercel project settings, Production only. Do not commit credentials or use preview deployments with the production database.

- DATABASE_URL: PostgreSQL connection string for the intended development database. Back up before migrating.
- NEXTAUTH_SECRET: unique random secret, at least 32 bytes.
- NEXTAUTH_URL: canonical HTTPS production address.
- ABF_API_KEY, ABF_ACCOUNT_NUMBER, ABF_BILLING_MODE, ABF_COMPANY_NAME, ABF_BILLING_ZIP, ABF_BILLING_CITY, ABF_BILLING_STATE, ABF_BILLING_ADDRESS: existing ABF configuration. ABF_APP_ID may be omitted.
- CW_AUTO_MIGRATE: set to true only after confirming the target database and backup. The production build runs committed Prisma migrations after tests and build pass. Preview builds do not migrate.

Git-linked Vercel deployments build main automatically. Build uses npm install temporarily because clean Linux npm ci fails on transitive optional dependencies; normalize the lockfile before enforcing npm ci again. The build generates Prisma Client, runs unit tests and compiles Next.js. Do not turn off deployment protection or connect customer data until login and permission checks are validated. Verify the first deployment, login and database-backed pages; ABF price reconciliation is still outstanding.

The development setup does not yet have an independent customer portal or comprehensive staff permission enforcement. Do not make it generally accessible.
