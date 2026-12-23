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
  return <div>
    <h1 className="text-3xl font-bold">Create {selected?.label || ""} Shipment</h1>
    <p className="mt-3 text-[#5F6B66]">This shipment type is not yet configured for creation.</p>
    <Link href="/dashboard/shipments" className="mt-4 inline-block text-[#0F6B31] font-semibold">Return to Shipment Search</Link>
  </div>;
}
