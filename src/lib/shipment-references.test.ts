import assert from "node:assert/strict";
import { test } from "node:test";
import { readCustomerReferences, readReference, readCarrierReferenceOverrides, effectiveCarrierReference } from "./shipment-references";

test("reference values preserve leading zeros and trim whitespace", () => {
  const form = new FormData();
  form.set("shipperReference", " 0007 ");
  form.set("poNumber", "PO-42");
  form.set("loadReleaseNumber", " ");
  assert.deepEqual(readCustomerReferences(form), { shipperReference: "0007", poNumber: "PO-42", loadReleaseNumber: null });
  assert.equal(readReference(form, "proNumber"), null);
});

test("rejects references longer than the form limit", () => {
  const form = new FormData();
  form.set("shipperReference", "A".repeat(151));
  assert.throws(() => readCustomerReferences(form), /150/);
});


test("manual carrier references preserve leading zeros, validate dates and can be cleared", () => {
  const form = new FormData();
  form.set("carrierQuoteNumber", " 0009 ");
  form.set("carrierQuoteExpiration", "2027-01-03");
  assert.deepEqual(readCarrierReferenceOverrides(form), { carrierQuoteNumberOverride: "0009", carrierQuoteExpirationOverride: "2027-01-03" });
  form.set("carrierQuoteExpiration", "2027-02-30");
  assert.throws(() => readCarrierReferenceOverrides(form), /valid quote expiration/);
  form.set("carrierQuoteExpiration", "");
  form.set("carrierQuoteNumber", "");
  assert.equal(readCarrierReferenceOverrides(form).carrierQuoteNumberOverride, "");
  assert.equal(effectiveCarrierReference("", "API-123"), "");
  assert.equal(effectiveCarrierReference(null, "API-123"), "API-123");
});
