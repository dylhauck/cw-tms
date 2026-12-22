ALTER TABLE "Quote" ADD COLUMN "carrierQuoteNumberOverride" TEXT,
ADD COLUMN "carrierQuoteExpirationOverride" TEXT;

ALTER TABLE "Shipment" ADD COLUMN "carrierQuoteNumberOverride" TEXT,
ADD COLUMN "carrierQuoteExpirationOverride" TEXT;
