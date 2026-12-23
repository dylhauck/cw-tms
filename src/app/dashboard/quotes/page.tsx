import Link from "next/link";
import { selectedSearchStatuses, quoteStatusOptions, type StatusQuery } from "@/lib/search-statuses";
import { prisma } from "@/lib/prisma";
import { shipmentMode, shipmentTypeOptions } from "@/lib/shipment-modes";
import RecordSearchFilters from "@/components/operations/RecordSearchFilters";
import { buildRecordFilterOptions, matchesRecordFilters, recordFilterHref, type SearchFilters } from "@/lib/record-search-filters";
import { recordSearchDirectory } from "@/lib/record-search-directory";
import { carrierDisplayName } from "@/lib/shipment-references";

export default async function QuotesPage({ searchParams }: { searchParams: Promise<SearchFilters & StatusQuery & { status?: string }> }) {
  const params = await searchParams;
  const fallback = params.status === "lost" ? "lost" : params.status === "pending" ? "pending" : "all";
  const selectedStatuses = selectedSearchStatuses(params,fallback,quoteStatusOptions);
  const filter = selectedStatuses.length===1?selectedStatuses[0]:"all";
  const mode = shipmentMode(params.mode);
  const href = (status:string) => recordFilterHref("/dashboard/quotes",params,{status});
  const [records,directory] = await Promise.all([prisma.quote.findMany({
    where: {
      shipment: { is: null },
      status: { in: filter === "pending" ? ["QUOTED"] : filter === "lost" ? ["LOST"] : ["QUOTED", "LOST"] },
      ...(mode ? { serviceType: { in: mode.services } } : {}),
    },
    include: { customer: true, carrier: true, assignedTo: true },
    orderBy: { createdAt: "desc" },
  }),recordSearchDirectory()]);
  const filterOptions=buildRecordFilterOptions(records,directory,params);
  const quotes=records.filter(record=>matchesRecordFilters(record,params));
  const money = (value: unknown) => value == null ? "—" : Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });
  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">Shipments</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">{mode ? mode.label + " Quotes" : "Quotes"}</h1>
      <p className="mt-3 text-lg text-[#5F6B66]">Pending and lost quotes. Won quotes move to Active Shipments when booked.</p>
    </div>
    <div className="mb-8 flex flex-wrap items-center gap-4">
      {([["all", "All Quotes"], ["pending", "Pending"], ["lost", "Lost"]] as const).map(([value,label]) =>
        <Link key={value} href={href(value)} className={"rounded-xl px-4 py-2 text-sm font-bold " + (filter === value ? "bg-[#0F6B31] text-white" : "border border-[#D8DCD8] bg-white text-[#111111]")}>{label}</Link>
      )}
      <Link href={recordFilterHref("/dashboard/shipments",params,{status:"active"})} className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-2 text-sm font-bold text-[#111111]">Active Shipments</Link>
      <Link href="/dashboard/quotes/new" className="rounded-xl bg-[#0F6B31] px-4 py-2 text-sm font-bold text-white">New Quote</Link>
    </div>
    <RecordSearchFilters key={href(filter)+"|"+selectedStatuses.join(",")} pathname="/dashboard/quotes" filters={params} base={{status:filter}} modes={shipmentTypeOptions} options={filterOptions} selectedStatuses={selectedStatuses}/>
    <div className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#D8DCD8] px-6 py-5">
        <h2 className="text-xl font-bold">{filter === "pending" ? "Pending Quotes" : filter === "lost" ? "Lost Quotes" : "Pending and Lost Quotes"}</h2>
        <span className="text-sm text-[#5F6B66]">{quotes.length} total</span>
      </div>
      <div className="cw-table-scroll">
        <table className="cw-table cw-record-list-table">
          <thead><tr>{["Quote Number","Customer","Service","Pickup","Delivery","Carrier","Buy Rate","Sell Rate","Status",""].map(label=><th key={label}>{label}</th>)}</tr></thead>
          <tbody>{quotes.map(quote=><tr key={quote.id}>
            <td><Link className="cw-text-link" href={"/dashboard/shipments/"+quote.id}>{quote.quoteNumber}</Link></td>
            <td>{quote.customer.name}</td><td>{quote.serviceType.replaceAll("_"," ")}</td>
            <td>{[quote.originCity,quote.originState,quote.originZip].filter(Boolean).join(" ") || "—"}</td>
            <td>{[quote.destinationCity,quote.destinationState,quote.destinationZip].filter(Boolean).join(" ") || "—"}</td>
            <td>{carrierDisplayName(quote) || "—"}</td><td>{money(quote.buyRate)}</td><td>{money(quote.sellRate)}</td>
            <td>{quote.status === "LOST" ? "Lost" : "Pending"}</td>
            <td><Link className="cw-primary" href={"/dashboard/shipments/"+quote.id}>View Quote</Link></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!quotes.length && <p className="p-8 text-center text-[#5F6B66]">No quotes match this filter.</p>}
    </div>
  </div>;
}
