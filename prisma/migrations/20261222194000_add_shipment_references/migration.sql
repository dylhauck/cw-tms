-- Optional customer references; preserve all existing shipment identifiers.
ALTER TABLE "Quote" ADD COLUMN "shipperReference" TEXT,
ADD COLUMN "poNumber" TEXT,
ADD COLUMN "loadReleaseNumber" TEXT;

ALTER TABLE "Shipment" ADD COLUMN "shipperReference" TEXT,
ADD COLUMN "loadReleaseNumber" TEXT;
