# ABF LTL rating (first release)

Configure these server-only variables in the ignored local .env or hosting environment:
- ABF_API_KEY: active ArcBest API key (rotate any exposed key).
- ABF_BILLING_MODE: shipper (matches the documentation example) or third-party (broker billing). Confirm the correct mode and negotiated account with ABF before using operationally.
- ABF_ACCOUNT_NUMBER: required for third-party mode; optional for shipper mode.
- ABF_APP_ID: when assigned by ArcBest.
- ABF_COMPANY_NAME: optional third-party name; defaults to CW Worldwide.
- ABF_BILLING_ZIP: five-digit US ZIP of the CW account's billing location; required in third-party mode unless both city and state are provided.
- ABF_BILLING_CITY and ABF_BILLING_STATE: account billing city and two-letter state (recommended together with ZIP; required together if ZIP omitted).
- ABF_BILLING_ADDRESS: optional street address of the third-party billing account.

Use the billing location on file with ABF, not the shipment origin/destination. The adapter sends TPBZip and/or TPBCity/TPBState, plus TPBCountry=US. Error 17 indicates missing or invalid third-party city/state or ZIP.
- NEXTAUTH_SECRET: existing stable server secret for signed rate selections.

After checking out this branch, run npm ci, npx prisma migrate deploy against the intended database, npx prisma generate, npm run build, and npm run dev. Use a test database first.

In Quotes > New Quote, select LTL and a customer, enter US origin and destination, total weight, pallet count, per-pallet dimensions, freight class, pickup date and applicable accessorials. Click Get LTL Rates. Select a standard rate to fill Buy Rate, enter Sell Rate manually and save. The carrier and quote reference are saved; conversion assigns the selected carrier and pickup date. Standard charge already includes fuel and itemized accessorials. Guaranteed prices are displayed but selection is disabled pending BOL commitment support.

First release: US palletized single commodity with identical pallet dimensions only. No automatic dispatch, no guaranteed selection, no multi-commodity quote form, and no special services not listed. Use manual quoting for those cases. Existing internal margin calculations are unchanged; no margin column is added to rating results.

Verify with a Dallas TX 75201 to Tulsa OK 74104 lane, 3 pallets, 400 lb total, 48 x 48 x 48 inches each, class 50, a valid future pickup date. Compare against ArcBest portal using the same billing mode/account/date. Rates may change; do not expect a hardcoded sample amount. Confirm selected carrier and reference persist on quote edit and conversion. No credentials or real quote IDs are included in the repo.

Tests: npx tsx --test src/lib/rating/carriers/abf.test.ts
