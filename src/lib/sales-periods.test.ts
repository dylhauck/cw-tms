import assert from "node:assert/strict";
import { test } from "node:test";
import { salesPeriods, percentChange } from "./sales-periods";

test("Central Time calendar ranges and comparison periods", () => {
  const p = salesPeriods(new Date("2026-12-23T16:45:00Z"));
  assert.equal(p.thisMonth.gte.toISOString(), "2026-12-01T06:00:00.000Z");
  assert.equal(p.lastMonth.gte.toISOString(), "2026-11-01T05:00:00.000Z");
  assert.equal(p.lastMonth.lt.toISOString(), p.thisMonth.gte.toISOString());
  assert.equal(p.last7.gte.toISOString(), "2026-12-17T06:00:00.000Z");
  assert.equal(p.previous7.lt.toISOString(), p.last7.gte.toISOString());
  assert.equal(p.priorMonthToDate.lt.toISOString(), "2026-11-23T16:45:00.000Z");
  assert.equal(p.prior12.gte.toISOString(), "2025-12-01T06:00:00.000Z");
  assert.equal(p.current12.gte.toISOString(), "2026-01-01T06:00:00.000Z");
  assert.equal(salesPeriods(new Date("2026-03-31T15:00:00Z")).priorMonthToDate.lt.toISOString(), "2026-03-01T06:00:00.000Z");
  assert.equal(percentChange(10,0),null);
  assert.equal(percentChange(5,10),-50);
  assert.equal(percentChange(-5,-10),50);
});
