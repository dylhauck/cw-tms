"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export default function ShipmentTypeFilter({ mode, options, pathname }: {
  mode: string;
  options: { value: string; label: string }[];
  pathname: "/dashboard/shipments" | "/dashboard/quotes";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <label className="cw-shipment-type-filter">
    <span>Shipment Type</span>
    <select value={mode} disabled={pending} onChange={event => {
      const params = new URLSearchParams(window.location.search);
      if (event.target.value) params.set("mode", event.target.value);
      else params.delete("mode");
      const query = params.toString();
      startTransition(() => router.push(pathname + (query ? "?" + query : ""), { scroll: false }));
    }}>
      <option value="">All Shipment Types</option>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  </label>;
}
