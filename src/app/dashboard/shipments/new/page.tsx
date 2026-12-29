import Link from "next/link";
import { redirect } from "next/navigation";
import { shipmentMode } from "@/lib/shipment-modes";

export default async function NewShipmentPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const { mode } = await searchParams;
  const selected = shipmentMode(mode);
  if (!mode || selected?.services.length === 1) {
    const params = new URLSearchParams({ createShipment: "1" });
    if (selected) params.set("serviceType", selected.services[0]);
    redirect("/dashboard/quotes/new?" + params.toString());
  }
  return <div className="cw-command cw-account-workspace">
    <header className="cw-command-heading"><h1>Create {selected?.label || ""} Shipment</h1><span>This shipment type is not yet configured for creation.</span></header>
    <section className="cw-command-section"><Link href="/dashboard/shipments" className="cw-secondary">Return to Shipment Search</Link></section>
  </div>;
}
