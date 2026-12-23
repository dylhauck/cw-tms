import assert from "node:assert/strict";
import { test } from "node:test";
import { parseRevenuePeriod, revenueStart } from "./revenue-period";

test("revenue dates support all requested rolling ranges", () => {
  const now = new Date("2026-12-23T12:30:00Z");
  const cases = [
    ["7d","2026-12-16"], ["14d","2026-12-09"], ["30d","2026-11-23"],
    ["60d","2026-10-24"], ["90d","2026-09-24"], ["1y","2025-12-23"],
    ["2y","2024-12-23"], ["5y","2021-12-23"],
  ] as const;
  for (const [period, date] of cases) assert.equal(revenueStart(period, now)?.toISOString(), date+"T12:30:00.000Z");
  assert.equal(revenueStart("all",now),undefined);
  assert.equal(parseRevenuePeriod("invalid"),"all");
  assert.equal(parseRevenuePeriod(undefined),"all");
  assert.equal(revenueStart("1y",new Date("2024-02-29T10:00:00Z"))?.toISOString(),"2023-02-28T10:00:00.000Z");
});
