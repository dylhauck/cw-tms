ALTER TABLE "Shipment" ADD COLUMN "requestedById" TEXT,
ADD COLUMN "lengthIn" DECIMAL(65,30),
ADD COLUMN "widthIn" DECIMAL(65,30),
ADD COLUMN "heightIn" DECIMAL(65,30),
ADD COLUMN "accessorials" JSONB;

ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

UPDATE "Shipment" AS s SET "requestedById" = q."requestedById", "lengthIn" = q."lengthIn", "widthIn" = q."widthIn", "heightIn" = q."heightIn", "accessorials" = CASE WHEN jsonb_typeof(q."carrierRateDetails"->'input'->'accessorials') = 'array' THEN q."carrierRateDetails"->'input'->'accessorials' ELSE NULL END FROM "Quote" AS q WHERE s."quoteId" = q."id";
