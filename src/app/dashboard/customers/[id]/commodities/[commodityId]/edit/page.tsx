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
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">
          Edit Saved Commodity
        </h1>
        <p className="mt-3 text-lg text-[#5F6B66]">
          Update reusable freight information for {customer.name}.
        </p>
      </div>

      <div className="rounded-2xl border border-[#D8DCD8] bg-white p-6 shadow-sm">
        <form action={updateCommodity} className="grid gap-6">
          <textarea
            name="description"
            defaultValue={commodity.description || commodity.name}
            required
            aria-label="Commodity Description"
            rows={3}
            placeholder="Commodity Description"
            className="rounded-xl border border-[#D8DCD8] px-4 py-3"
          />

          <div className="grid gap-6 md:grid-cols-3">
            <input
              name="freightClass"
              aria-label="Freight Class"
              defaultValue={commodity.freightClass ?? ""}
              placeholder="Freight Class"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <input
              name="nmfc"
              aria-label="NMFC Number"
              defaultValue={commodity.nmfc ?? ""}
              placeholder="NMFC #"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <select
              name="pieceType"
              aria-label="Piece Type"
              defaultValue={commodity.pieceType ?? ""}
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            >
              <option value="">Piece Type</option>
              {pieceTypes.map((type) => (
                <option key={type} value={type}>
                  {type.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            <input
              name="weightLbs"
              aria-label="Weight (lbs)"
              defaultValue={commodity.weightLbs?.toString() ?? ""}
              type="number"
              step="0.01"
              placeholder="Weight lbs"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <input
              name="lengthIn"
              aria-label="Length (in)"
              defaultValue={commodity.lengthIn?.toString() ?? ""}
              type="number"
              step="0.01"
              placeholder="Length in"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <input
              name="widthIn"
              aria-label="Width (in)"
              defaultValue={commodity.widthIn?.toString() ?? ""}
              type="number"
              step="0.01"
              placeholder="Width in"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <input
              name="heightIn"
              aria-label="Height (in)"
              defaultValue={commodity.heightIn?.toString() ?? ""}
              type="number"
              step="0.01"
              placeholder="Height in"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />
          </div>

          <CommodityHazmatFields initial={hazmat}/>

          <div className="flex justify-end gap-3 border-t border-[#D8DCD8] pt-6">
            <a
              href={`/dashboard/customers/${customer.id}/commodities`}
              className="rounded-xl border border-[#D8DCD8] px-5 py-3 text-sm font-bold"
            >
              Cancel
            </a>

            <button
              type="submit"
              className="rounded-xl bg-[#0F6B31] px-5 py-3 text-sm font-bold text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}