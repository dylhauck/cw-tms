import assert from "node:assert/strict";
import { test } from "node:test";
import { readCustomerReferences, readReference } from "./shipment-references";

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
