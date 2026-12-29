import Link from "next/link";
import { ArrowLeft, Package, Ruler } from "lucide-react";
import CommodityHazmatFields from "@/components/operations/CommodityHazmatFields";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { createCustomerCommodity } from "../../../actions";

const pieceTypes = [
  "BASKETS",
  "BOXES",
  "BUNDLES",
  "CARTONS",
  "CASES",
  "CRATES",
  "DRUMS",
  "JERRYCANS",
  "OTHER",
  "PAILS",
  "PALLETS",
  "ROLLS",
  "TOTES",
  "UNITS",
];

export default async function NewCustomerCommodityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
  });

  if (!customer) {
    notFound();
  }

  const createCustomerCommodityWithId = createCustomerCommodity.bind(
    null,
    customer.id
  );

  return (
    <div className="cw-command cw-account-workspace">
      <header className="cw-command-heading"><h1>Add Saved Commodity</h1><span>{customer.name} · Save reusable freight information for faster quoting.</span></header>
      <div className="cw-account-navigation"><Link href={`/dashboard/customers/${customer.id}/commodities`} className="cw-secondary"><ArrowLeft size={15} aria-hidden="true"/>Return to Commodities</Link></div>
      <form action={createCustomerCommodityWithId} className="cw-account-form">
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Package size={19} aria-hidden="true"/>Commodity Information</h2><p>Description, freight classification and packaging details.</p></div></header>
          <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Commodity Description<textarea name="description"  required rows={3} placeholder="Commodity Description" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
          <div className="grid gap-6 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Freight Class<input name="freightClass"   placeholder="Freight Class" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">NMFC #<input name="nmfc"   placeholder="NMFC #" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Piece Type<select name="pieceType"  className="w-full rounded-lg border border-[#D8DCD8] bg-white px-4 py-3 text-sm font-normal"><option value="">Select Piece Type</option>{pieceTypes.map(type=><option key={type} value={type}>{type.replaceAll("_"," ")}</option>)}</select></label>
          </div>
        </section>
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Ruler size={19} aria-hidden="true"/>Weight &amp; Dimensions</h2><p>Saved freight measurements in pounds and inches.</p></div></header>
          <div className="grid gap-6 md:grid-cols-4">
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Weight (lbs)<input name="weightLbs"  type="number" step="0.01" placeholder="Weight lbs" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Length (in)<input name="lengthIn"  type="number" step="0.01" placeholder="Length in" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Width (in)<input name="widthIn"  type="number" step="0.01" placeholder="Width in" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Height (in)<input name="heightIn"  type="number" step="0.01" placeholder="Height in" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
          </div>
        </section>
        <section className="cw-command-section cw-account-form-section"><CommodityHazmatFields/></section>
        <div className="cw-command-section cw-account-form-footer">
          <Link href={`/dashboard/customers/${customer.id}`} className="cw-secondary">Cancel</Link>
          <button type="submit" className="cw-primary">Save Commodity</button>
        </div>
      </form>
    </div>
  );
}
