"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { revenuePeriods, type RevenuePeriod } from "@/lib/revenue-period";

export default function RevenuePeriodSelect({ period }: { period: RevenuePeriod }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <select
    className="cw-revenue-period"
    aria-label="Revenue date range"
    value={period}
    disabled={pending}
    onChange={event => {
      const params = new URLSearchParams(window.location.search);
      params.set("revenuePeriod", event.target.value);
      startTransition(() => router.replace("/dashboard?" + params.toString(), { scroll: false }));
    }}
  >
    {revenuePeriods.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
  </select>;
}
