export const revenuePeriods = [
  { value: "7d", label: "Past 7 Days" },
  { value: "14d", label: "Past 14 Days" },
  { value: "30d", label: "Past 30 Days" },
  { value: "60d", label: "Past 60 Days" },
  { value: "90d", label: "Past 90 Days" },
  { value: "1y", label: "Past Year" },
  { value: "2y", label: "Past 2 Years" },
  { value: "5y", label: "Past 5 Years" },
  { value: "all", label: "All Time" },
] as const;

export type RevenuePeriod = typeof revenuePeriods[number]["value"];

export function parseRevenuePeriod(value: unknown): RevenuePeriod {
  return revenuePeriods.find(period => period.value === value)?.value ?? "all";
}

export function revenueStart(period: RevenuePeriod, now: Date): Date | undefined {
  if (period === "all") return undefined;
  const amount = Number.parseInt(period, 10);
  const start = new Date(now);
  if (period.endsWith("d")) {
    start.setUTCDate(start.getUTCDate() - amount);
  } else {
    // Clamp February 29 to February 28 in non-leap years.
    const month = start.getUTCMonth();
    const day = start.getUTCDate();
    start.setUTCDate(1);
    start.setUTCFullYear(start.getUTCFullYear() - amount);
    const lastDay = new Date(Date.UTC(start.getUTCFullYear(), month + 1, 0)).getUTCDate();
    start.setUTCDate(Math.min(day, lastDay));
  }
  return start;
}
