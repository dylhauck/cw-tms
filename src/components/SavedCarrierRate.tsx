import { savedRatingSchema, accessorials } from "@/lib/rating/types";

export default function SavedCarrierRate({ details }: { details: unknown }) {
  const parsed = savedRatingSchema.safeParse(details);
  if (!parsed.success) return null;
  const { input, rate } = parsed.data;
  return <section className="my-5 rounded-2xl border border-[#D8DCD8] bg-white p-5 shadow-sm">
    <h2 className="text-xl font-bold text-[#111111]">Carrier Rate Reference</h2>
    <p className="mt-2 text-sm"><strong>{rate.carrier}</strong> · {rate.service} · Quote #{rate.quoteNumber}</p>
    <p className="mt-2 text-sm">Pickup: {input.pickupDate} · Transit: {rate.transit || "Not provided"} · Estimated delivery: {rate.deliveryDate || "Not provided"}</p>
    {rate.expirationDate && <p className="mt-1 text-sm">Rate expires: {rate.expirationDate}</p>}
    <p className="mt-1 text-sm">Accessorials: {input.accessorials.map(key => accessorials[key]).join(", ") || "None selected"}</p>
    <p className="mt-2 text-xs text-[#5F6B66]">This is a carrier quote, not a dispatch or guaranteed booking. Recheck rate validity before tendering.</p>
  </section>;
}
