"use client";

import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {LinehaulEditProvider,type LinehaulValues} from "./LinehaulFields";
import {FreightCustomerProvider} from "./FreightCustomerContext";

export default function ShipmentEditForm({ action, returnHref, children, linehaul, customerId }: {
  action: (formData: FormData) => Promise<void>; returnHref: string; children: ReactNode; linehaul:LinehaulValues; customerId:string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      try {
        await action(data);
        router.push(returnHref);
        router.refresh();
      } catch {
        setError("Unable to save shipment. Check the fields and make sure delivery is not before pickup.");
      }
    });
  }
  return <form onSubmit={submit} className="cw-shipment-edit">
    <fieldset disabled={pending}>
      <FreightCustomerProvider initial={customerId}><LinehaulEditProvider initial={linehaul}>{children}</LinehaulEditProvider></FreightCustomerProvider>
      {error && <p role="alert" className="cw-alert">{error}</p>}
      <div className="cw-reference-inline-actions">
        <Link href={returnHref} className="cw-secondary">Cancel</Link>
        <button type="submit" disabled={pending} className="cw-primary">{pending ? "Saving..." : "Save Shipment"}</button>
      </div>
    </fieldset>
  </form>;
}
