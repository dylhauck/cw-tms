ALTER TABLE "Quote" ADD COLUMN "carrierNameOverride" TEXT,
ADD COLUMN "linehaulPickupNumber" TEXT;

ALTER TABLE "Shipment" ADD COLUMN "carrierNameOverride" TEXT,
ADD COLUMN "linehaulPickupNumber" TEXT;
