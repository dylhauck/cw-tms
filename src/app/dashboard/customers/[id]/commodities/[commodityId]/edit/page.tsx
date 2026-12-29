import Link from "next/link";
import { ArrowLeft, Package, Ruler } from "lucide-react";
import {commodityHazmatWhere,storedCommodityHazmat} from "@/lib/commodity-hazmat";
import CommodityHazmatFields from "@/components/operations/CommodityHazmatFields";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { updateCustomerCommodity } from "../../../../actions";
import { PieceType } from "@/generated/prisma/enums";

const pieceTypes = Object.values(PieceType);

export default async function EditCustomerCommodityPage({
  params,
}: {
  params: Promise<{ id: string; commodityId: string }>;
}) {
  const { id, commodityId } = await params;
  const commodity = await prisma.commodity.findFirst({
    where: { id: commodityId, customerId: id },
    include: { customer: { select: { id: true, name: true } } },
  });
  if (!commodity) notFound();
  const customer = commodity.customer;
  const hazmatLog=await prisma.activityLog.findFirst({where:commodityHazmatWhere(customer.id,commodity.id),orderBy:[{createdAt:"desc"},{id:"desc"}],select:{metadata:true}});
  const hazmat=storedCommodityHazmat(hazmatLog?.metadata);
  const updateCommodity = updateCustomerCommodity.bind(null, customer.id, commodity.id);

  return (
    <div className="cw-command cw-account-workspace">
      <header className="cw-command-heading"><h1>Edit Saved Commodity</h1><span>{customer.name} · Update reusable freight information for faster quoting.</span></header>
      <div className="cw-account-navigation"><Link href={`/dashboard/customers/${customer.id}/commodities`} className="cw-secondary"><ArrowLeft size={15} aria-hidden="true"/>Return to Commodities</Link></div>
      <form action={updateCommodity} className="cw-account-form">
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Package size={19} aria-hidden="true"/>Commodity Information</h2><p>Description, freight classification and packaging details.</p></div></header>
          <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Commodity Description<textarea name="description" defaultValue={commodity.description || commodity.name} required rows={3} placeholder="Commodity Description" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
          <div className="grid gap-6 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Freight Class<input name="freightClass" defaultValue={commodity.freightClass ?? ""}  placeholder="Freight Class" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">NMFC #<input name="nmfc" defaultValue={commodity.nmfc ?? ""}  placeholder="NMFC #" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Piece Type<select name="pieceType" defaultValue={commodity.pieceType ?? ""} className="w-full rounded-lg border border-[#D8DCD8] bg-white px-4 py-3 text-sm font-normal"><option value="">Select Piece Type</option>{pieceTypes.map(type=><option key={type} value={type}>{type.replaceAll("_"," ")}</option>)}</select></label>
          </div>
        </section>
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Ruler size={19} aria-hidden="true"/>Weight &amp; Dimensions</h2><p>Saved freight measurements in pounds and inches.</p></div></header>
          <div className="grid gap-6 md:grid-cols-4">
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Weight (lbs)<input name="weightLbs" defaultValue={commodity.weightLbs?.toString() ?? ""} type="number" step="0.01" placeholder="Weight lbs" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Length (in)<input name="lengthIn" defaultValue={commodity.lengthIn?.toString() ?? ""} type="number" step="0.01" placeholder="Length in" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Width (in)<input name="widthIn" defaultValue={commodity.widthIn?.toString() ?? ""} type="number" step="0.01" placeholder="Width in" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
            <label className="grid gap-2 text-sm font-semibold text-[#29333c]">Height (in)<input name="heightIn" defaultValue={commodity.heightIn?.toString() ?? ""} type="number" step="0.01" placeholder="Height in" className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal"/></label>
          </div>
        </section>
        <section className="cw-command-section cw-account-form-section"><CommodityHazmatFields initial={hazmat}/></section>
        <div className="cw-command-section cw-account-form-footer">
          <Link href={`/dashboard/customers/${customer.id}/commodities`} className="cw-secondary">Cancel</Link>
          <button type="submit" className="cw-primary">Save Changes</button>
        </div>
      </form>
    </div>
  );
}
