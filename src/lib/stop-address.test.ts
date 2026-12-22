import assert from "node:assert/strict";
import { test } from "node:test";
import { formatStopAddress, readStopAddress, stopLaneChanged, stopMapUrl, stopMatchesRatedAddress, stopUpdateData, type StopAddress } from "./stop-address";

const stop: StopAddress = { name: "Test Co", address: "100 Main St", address2: "Suite 4", city: "Blue Island", state: "IL", zip: "60406", country: "US" };
test("places USA beside the ZIP and keeps the map query separate", () => {
  assert.equal(formatStopAddress(stop), "Test Co\n100 Main St\nSuite 4\nBlue Island IL 60406 USA");
  assert.equal(formatStopAddress({ ...stop, country: "CA" }).split("\n").at(-1), "Blue Island IL 60406 CA");
  assert.match(stopMapUrl(stop), /google\.com\/maps\/search/);
  assert.equal(stopMapUrl({ name: "Company", address: null, address2: null, city: null, state: null, zip: null, country: "US" }), "");
});
test("reads address fields, normalizes country and preserves ZIP zeros", () => {
  const form = new FormData();
  for (const [key,value] of Object.entries({ ...stop, country: "USA", zip: "00501", state: "ny" })) form.set(key, value || "");
  const result = readStopAddress(form);
  assert.equal(result.country, "US");
  assert.equal(result.state, "NY");
  assert.equal(result.zip, "00501");
  assert.equal(stopUpdateData("origin", result).originZip, "00501");
  assert.equal(stopUpdateData("destination", result).destinationZip, "00501");
  form.delete("name");
  assert.throws(() => readStopAddress(form));
});
test("detects lane changes and stale API address without case-only differences", () => {
  assert.equal(stopLaneChanged(stop, { ...stop, city: "blue island", country: "USA" }), false);
  assert.equal(stopLaneChanged(stop, { ...stop, zip: "60407" }), true);
  const rated = { name: "Test Co", address: "100 Main St Suite 4", city: "Blue Island", state: "IL", zip: "60406", country: "US" };
  assert.equal(stopMatchesRatedAddress(stop, rated), true);
  assert.equal(stopMatchesRatedAddress({ ...stop, address: "200 Main St" }, rated), false);
});
