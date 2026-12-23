import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { carrierDisplayName } from "@/lib/shipment-references";
import { shipmentMode, shipmentTypeOptions } from "@/lib/shipment-modes";
import ShipmentTypeFilter from "@/components/operations/ShipmentTypeFilter";
import { ShipmentStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { matchesOperationQueue, operationQueue, operationsToday } from "@/lib/operations-queues";

const stageFilters: Record<string, { label: string; where: Prisma.ShipmentWhereInput }> = {
  open: { label: "Active Shipments", where: { status: { in: [ShipmentStatus.BOOKED, ShipmentStatus.DISPATCHED, ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT, ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.DELIVERED] } } },
  booked: { label: "Booked Shipments", where: { status: ShipmentStatus.BOOKED } },
  dispatched: { label: "Dispatched Shipments", where: { status: ShipmentStatus.DISPATCHED } },
  "in-transit": { label: "In Transit Shipments", where: { status: { in: [ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT] } } },
  "out-for-delivery": { label: "Out for Delivery", where: { status: ShipmentStatus.OUT_FOR_DELIVERY } },
  delivered: { label: "Delivered Shipments", where: { status: ShipmentStatus.DELIVERED } },
  completed: { label: "Completed Shipments", where: { status: { notIn: [ShipmentStatus.BOOKED, ShipmentStatus.DISPATCHED, ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT, ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.DELIVERED, ShipmentStatus.CANCELLED] } } },
  "billing-candidates": { label: "Ready for Billing — Candidates", where: { status: ShipmentStatus.DELIVERED, buyRate: { not: null }, sellRate: { not: null } } },
};

const money = (value: unknown) => value == null ? "—" : Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });
const statusLabels: Record<string, string> = {
  BOOKED: "Booked", DISPATCHED: "Dispatched", PICKED_UP: "In Transit",
  IN_TRANSIT: "In Transit", OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered", COMPLETED: "Completed", CANCELLED: "Cancelled",
};
export default async function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; mode?: string; stage?: string; queue?: string }>;
}) {
  const params = await searchParams;
  const statusFilter = params.status ?? "active";
  const selected = shipmentMode(params.mode);
  const queue = operationQueue(params.queue);
  const stageKey = queue?.stage ?? params.stage;
  const stage = stageKey && Object.hasOwn(stageFilters, stageKey) ? stageFilters[stageKey] : undefined;
  const modeHref = (status: string, stage?: string) => "/dashboard/shipments?" + new URLSearchParams({ status, ...(stage ? { stage } : {}), ...(selected && params.mode ? { mode: params.mode } : {}) }).toString();

  const booked = await prisma.shipment.findMany({
    where: {
      ...(statusFilter === "cancelled" ? { status: "CANCELLED" as const } : statusFilter === "all" ? {} : stageFilters.open.where),
      ...(selected ? { serviceType: { in: selected.services } } : {}),
      ...(stage?.where ?? {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      customer: true,
      carrier: true,
      assignedTo: true,
      quote: true,
      documents: { where: { type: "POD" }, select: { id: true }, take: 1 },
    },
  });

  const today = operationsToday();
  const shipments = (queue ? booked.filter(record => matchesOperationQueue(queue, record, today)) : booked).map(record => ({ ...record, recordId: record.quoteId || record.id }));

  return (
    <div>
      <div className="mb-8">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">
          Shipments
        </p>

        <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">
          {selected ? selected.label + " Shipment Search" : "Shipment Management"}
        </h1>

        <p className="mt-3 text-lg text-[#5F6B66]">
          Manage booked freight, shipment status, carrier details, and delivery activity.
        </p>
      </div>

      {params.stage === "billing-candidates" && <p className="mb-4 text-sm text-[#5F6B66]">Delivered shipments with buy and sell rates recorded. Billing and invoice completion still require verification.</p>}
      {selected && selected.services.length === 0 && <p className="mb-4 text-sm text-[#5F6B66]">This shipment type is not yet configured.</p>}
      <div className="mb-8 flex flex-wrap items-center gap-4">
        {([
          { label: "All", status: "all", stage: undefined },
          { label: "Active", status: "active", stage: undefined },
          { label: "Booked", status: "active", stage: "booked" },
          { label: "In Transit", status: "active", stage: "in-transit" },
          { label: "Out for Delivery", status: "active", stage: "out-for-delivery" },
          { label: "Delivered", status: "active", stage: "delivered" },
          { label: "Completed", status: "active", stage: "completed" },
          { label: "Cancelled", status: "cancelled", stage: undefined },
        ]).map(filter => {
          const active = filter.stage ? stageKey === filter.stage : (!stage || stageKey === "open" && filter.status === "active") && statusFilter === filter.status;
          return <Link key={filter.label} href={modeHref(filter.status,filter.stage)} aria-current={active ? "page" : undefined} className={"rounded-xl px-4 py-2 text-sm font-bold " + (active ? "bg-[#0F6B31] text-white" : "border border-[#D8DCD8] bg-white text-[#111111]")}>{filter.label}</Link>;
        })}
        <Link href={"/dashboard/quotes" + (selected && params.mode ? "?" + new URLSearchParams({ mode: params.mode }).toString() : "")} className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-2 text-sm font-bold text-[#111111]">Quotes</Link>
        <Link href="/dashboard/shipments/new" className="rounded-xl bg-[#0F6B31] px-4 py-2 text-sm font-bold text-white">Create Shipment</Link>
        <ShipmentTypeFilter mode={selected ? params.mode ?? "" : ""} options={shipmentTypeOptions} pathname="/dashboard/shipments"/>
      </div>

      <div className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#D8DCD8] px-6 py-5">
          <h2 className="text-xl font-bold text-[#111111]">
            {queue ? queue.label : stage ? stage.label : statusFilter === "cancelled"
              ? "Cancelled Shipments"
              : statusFilter === "all"
              ? "All Shipments"
              : "Active Shipments"}
          </h2>

          <p className="text-sm font-semibold text-[#5F6B66]">
            {shipments.length} total
          </p>
        </div>

        <div className="cw-table-scroll">
          <table className="cw-table cw-record-list-table">
            <thead><tr>{["Shipment Number","Customer","Service","Pickup","Delivery","Carrier","Buy Rate","Sell Rate","Status",""].map(label => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>{shipments.map(shipment => <tr key={shipment.id}>
              <td><Link className="cw-text-link" href={"/dashboard/shipments/"+shipment.recordId}>{shipment.shipmentNumber}</Link></td>
              <td>{shipment.customer.name}</td>
              <td>{shipment.serviceType.replaceAll("_"," ")}</td>
              <td>{[shipment.originCity,shipment.originState,shipment.originZip].filter(Boolean).join(" ") || "—"}</td>
              <td>{[shipment.destinationCity,shipment.destinationState,shipment.destinationZip].filter(Boolean).join(" ") || "—"}</td>
              <td>{carrierDisplayName(shipment) || "—"}</td>
              <td>{money(shipment.buyRate)}</td>
              <td>{money(shipment.sellRate)}</td>
              <td>{statusLabels[shipment.status] || shipment.status.replaceAll("_"," ")}</td>
              <td><Link className="cw-primary" href={"/dashboard/shipments/"+shipment.recordId}>View Shipment</Link></td>
            </tr>)}</tbody>
          </table>
        </div>
        {!shipments.length && <p className="p-8 text-center text-[#5F6B66]">No shipments match this filter.</p>}
      </div>
    </div>
  );
}