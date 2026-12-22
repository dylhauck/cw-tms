import assert from "node:assert/strict";
import { test } from "node:test";
import { readShipmentEdit, shipmentDateInput, updateScheduledDate } from "./shipment-edit";

function form() {
  const result = new FormData();
  for (const [key,value] of Object.entries({ serviceType:"LTL", carrierId:"", assignedToId:"", pickupDate:"2026-12-23", deliveryDate:"2026-12-24", pieces:"4", pallets:"1", weightLbs:"1764.25", pieceType:"PALLETS", freightClass:"85", nmfc:"44500-03", description:"Test freight", notes:"" })) result.set(key,value);
  return result;
}
test("shipment editing validates details and preserves decimals", () => {
  const data = readShipmentEdit(form());
  assert.equal(data.weightLbs,"1764.25");
  assert.equal(data.pallets,1);
  assert.equal(data.notes,null);
  const bad = form(); bad.set("pieces","-1");
  assert.throws(() => readShipmentEdit(bad));
});
test("invalid dates or reversed schedule are rejected", () => {
  const bad = form(); bad.set("deliveryDate","2026-12-22");
  assert.throws(() => readShipmentEdit(bad));
  bad.set("deliveryDate","2027-02-30");
  assert.throws(() => readShipmentEdit(bad));
});
test("unchanged scheduled date retains its original timestamp", () => {
  const prior = new Date("2026-12-23T21:45:00Z");
  assert.equal(shipmentDateInput(prior),"2026-12-23");
  assert.equal(updateScheduledDate("2026-12-23",prior),prior);
  assert.equal(updateScheduledDate("",prior),null);
});
