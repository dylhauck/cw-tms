import { strict as assert } from "node:assert";
import { test } from "node:test";
import { calculateLinearFeet } from "./linear-feet";

test("packs standard pallets side by side and rounds occupied length up", () => {
  assert.equal(calculateLinearFeet([{ pallets: 2, lengthIn: 48, widthIn: 40 }]), 4);
  assert.equal(calculateLinearFeet([{ pallets: 3, lengthIn: 48, widthIn: 40 }]), 7);
  assert.equal(calculateLinearFeet([{ pallets: 2, lengthIn: 48, widthIn: 48 }]), 4);
  assert.equal(calculateLinearFeet([{ pallets: 1, lengthIn: 120, widthIn: 48 }]), 10);
});
test("two matching pallets occupy the same space whether on one or two lines", () => {
  const a = { pallets: "1", lengthIn: "48", widthIn: "40" };
  assert.equal(calculateLinearFeet([a, a]), 4);
  assert.equal(calculateLinearFeet([a, { pallets: 1, lengthIn: 40, widthIn: 48 }]), 4);
  assert.equal(calculateLinearFeet([{ ...a, pallets: "3" }, a]), 7);
});
test("different footprints are estimated separately and rounded after summing", () => {
  assert.equal(calculateLinearFeet([{ pallets: 1, lengthIn: 120, widthIn: 48 }, { pallets: 2, lengthIn: 48, widthIn: 48 }]), 14);
});
test("does not report an estimate for missing or oversized freight", () => {
  assert.equal(calculateLinearFeet([]), null);
  assert.equal(calculateLinearFeet([{ pallets: 2, lengthIn: "", widthIn: 40 }]), null);
  assert.equal(calculateLinearFeet([{ pallets: 1, lengthIn: 100, widthIn: 100 }]), null);
  assert.equal(calculateLinearFeet([{ pallets: 1.5, lengthIn: 48, widthIn: 40 }]), null);
});
