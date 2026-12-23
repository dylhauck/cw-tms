// Chicago calendar dates, represented as UTC date-only values for arithmetic.
const localDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit",
});
function calendarDate(now: Date) {
  const parts = localDate.formatToParts(now);
  const part = (type: string) => Number(parts.find(p => p.type === type)?.value);
  return new Date(Date.UTC(part("year"), part("month") - 1, part("day")));
}
function days(date: Date, n: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + n);
  return result;
}
function month(date: Date, n: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + n, 1));
}
const localClock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});
function midnight(date: Date) {
  // Find the UTC instant corresponding to midnight in Chicago, including DST.
  let guess = date.getTime();
  for (let i = 0; i < 3; i++) {
    const parts = localClock.formatToParts(new Date(guess));
    const part = (type: string) => Number(parts.find(p => p.type === type)?.value);
    const wallTime = Date.UTC(part("year"), part("month") - 1, part("day"), part("hour"), part("minute"), part("second"));
    guess += date.getTime() - wallTime;
  }
  return new Date(guess);
}
export function salesPeriods(now: Date) {
  const today = calendarDate(now);
  const thisMonth = month(today, 0);
  const lastMonth = month(today, -1);
  const previousMonth = month(today, -2);
  const last7 = days(today, -6);
  const range = (start: Date, end: Date) => ({ gte: midnight(start), lt: midnight(end) });
  return {
    lastMonth: range(lastMonth, thisMonth),
    thisMonth: { gte: midnight(thisMonth), lt: now },
    last7: { gte: midnight(last7), lt: now },
    previousMonth: range(previousMonth, lastMonth),
    // Compare month-to-date with the same calendar days in the previous month.
    priorMonthToDate: { gte: midnight(lastMonth), lt: new Date(Math.min(midnight(thisMonth).getTime(), midnight(days(lastMonth, today.getUTCDate() - 1)).getTime() + (now.getTime() - midnight(today).getTime()))) },
    previous7: range(days(last7, -7), last7),
    prior12: range(month(today, -12), thisMonth),
    current12: { gte: midnight(month(today, -11)), lt: now },
    prior52Weeks: range(days(today, -364), today),
  };
}
export function percentChange(current: number | null, previous: number | null) {
  if (current === null || previous === null || previous === 0) return null;
  return (current - previous) / Math.abs(previous) * 100;
}
