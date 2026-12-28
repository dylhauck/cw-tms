ALTER TABLE "CustomerLocation" ADD COLUMN "openTime" TEXT, ADD COLUMN "closeTime" TEXT, ADD COLUMN "accessorials" JSONB, ADD COLUMN "locationRole" TEXT NOT NULL DEFAULT 'BOTH';
