import Link from "next/link";
import { ArrowUpRight, DollarSign, ClipboardCheck, Scale, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ShipmentStatus } from "@/generated/prisma/enums";
import { shipmentModes } from "@/lib/shipment-modes";
import { parseRevenuePeriod, revenueStart } from "@/lib/revenue-period";
import RevenuePeriodSelect from "@/components/operations/RevenuePeriodSelect";
import OperationsPanelRows, { type OperationsRow } from "@/components/operations/OperationsPanelRows";
import { matchesOperationQueue, operationQueues, operationsToday } from "@/lib/operations-queues";

const modes = ["all", "ltl", "truckload", "intermodal", "parcel", "cartage", "drayage", "domestic", "international"] as const;
const stages: { label: string; statuses: ShipmentStatus[]; filter: string }[] = [
  { label: "Booked", statuses: [ShipmentStatus.BOOKED], filter: "booked" },
  { label: "Dispatched", statuses: [ShipmentStatus.DISPATCHED], filter: "dispatched" },
  { label: "In Transit", statuses: [ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT], filter: "in-transit" },
  { label: "Out for Delivery", statuses: [ShipmentStatus.OUT_FOR_DELIVERY], filter: "out-for-delivery" },
  { label: "Delivered", statuses: [ShipmentStatus.DELIVERED], filter: "delivered" },
  { label: "Completed", statuses: [ShipmentStatus.COMPLETED], filter: "completed" },
];
const countFormat = new Intl.NumberFormat("en-US");
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ revenuePeriod?: string }> }) {
  const period = parseRevenuePeriod((await searchParams).revenuePeriod);
  const now = new Date();
  const start = revenueStart(period, now);
  const [shipmentCounts, quoteCounts, revenue, billingCandidates, queueShipments] = await Promise.all([
    prisma.shipment.groupBy({ by: ["serviceType", "status"], _count: { _all: true }, where: { status: { not: "CANCELLED" } } }),
    prisma.quote.groupBy({ by: ["serviceType"], _count: { _all: true }, where: { status: "QUOTED", shipment: { is: null } } }),
    prisma.shipment.aggregate({ where: { status: { not: "CANCELLED" }, ...(start ? { createdAt: { gte: start, lte: now } } : {}) }, _sum: { sellRate: true } }),
    prisma.shipment.count({ where: { status: "DELIVERED", buyRate: { not: null }, sellRate: { not: null } } }),
    prisma.shipment.findMany({ where: { status: { in: ["BOOKED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"] } }, select: { serviceType: true, status: true, assignedToId: true, carrierNameOverride: true, carrier: { select: { name: true } }, proNumber: true, weightLbs: true, pickupDate: true, deliveryDate: true, actualPickup: true, actualDelivery: true, scheduleDetails: true, documents: { where: { type: "POD" }, select: { id: true }, take: 1 } } }),
  ]);

  const today = operationsToday(now);
  const queueCounts = new Map<string, number>();
  for (const shipment of queueShipments) {
    for (const queue of operationQueues) {
      if (!matchesOperationQueue(queue, shipment, today)) continue;
      const key = queue.key + ":" + shipment.serviceType;
      queueCounts.set(key, (queueCounts.get(key) ?? 0) + 1);
      queueCounts.set(queue.key, (queueCounts.get(queue.key) ?? 0) + 1);
    }
  }
  return <div className="cw-ops-dashboard">
    <div className="cw-ops-heading">
      <p>Dashboard</p>
      <h1>Operations Overview</h1>
    </div>

    <div className="cw-ops-finance">
      <section className="cw-ops-card cw-ops-finance-card">
        <div className="cw-revenue-header"><div className="cw-ops-finance-title"><DollarSign size={17} aria-hidden="true"/>Revenue</div><RevenuePeriodSelect period={period}/></div>
        <strong>{currency.format(Number(revenue._sum.sellRate ?? 0))}</strong>
        <span>Booked sell rates by booking date, excluding cancelled shipments</span>
      </section>
      <section className="cw-ops-card cw-ops-finance-card">
        <div className="cw-ops-finance-title"><ClipboardCheck size={17} aria-hidden="true"/>Ready for Billing</div>
        <strong>{countFormat.format(billingCandidates)}</strong>
        <span>Delivered with buy and sell rates; pending billing verification</span>
        <Link href="/dashboard/shipments?stage=billing-candidates">Review candidates <ArrowUpRight size={13}/></Link>
      </section>
      <section className="cw-ops-card cw-ops-finance-card">
        <div className="cw-ops-finance-title"><Scale size={17} aria-hidden="true"/>Variance</div>
        <strong>—</strong>
        <span>Invoice variance tracking is not configured</span>
      </section>
    </div>

    <div className="cw-ops-grid">
      {modes.map(key => {
        const mode = key === "all" ? null : shipmentModes[key];
        const label = mode?.label ?? "All";
        const configured = !mode || mode.services.length > 0;
        const modeQuery = key === "all" ? "" : "&mode=" + key;
        const shipments = shipmentCounts.filter(row => !mode || mode.services.includes(row.serviceType));
        const quotes = quoteCounts.filter(row => !mode || mode.services.includes(row.serviceType)).reduce((n,row) => n + row._count._all,0);
        const active = shipments.filter(row => row.status !== ShipmentStatus.COMPLETED).reduce((n,row) => n + row._count._all,0);
        const childrenFor = (stage: string) => operationQueues.filter(queue=>queue.stage===stage).map(queue=>({
          label:queue.label,
          count:configured ? (mode ? mode.services.reduce((n,service)=>n+(queueCounts.get(queue.key+":"+service)??0),0) : queueCounts.get(queue.key)??0) : null,
          href:"/dashboard/shipments?stage="+stage+"&queue="+queue.key+modeQuery,
          tone:queue.tone==="alert"?"alert":"normal",
        }));
        const rows: OperationsRow[] = [
          {key:"pending",label:"Pending Quotes",count:configured?quotes:null,href:"/dashboard/quotes?status=pending"+modeQuery,tone:"normal"},
          {key:"open",label:"Active Shipments",count:configured?active:null,href:"/dashboard/shipments?stage=open"+modeQuery,tone:"normal",children:childrenFor("open")},
          ...stages.map(stage => ({key:stage.filter,label:stage.label,count:configured?shipments.filter(row=>stage.statuses.includes(row.status)).reduce((n,row)=>n+row._count._all,0):null,href:"/dashboard/shipments?stage="+stage.filter+modeQuery,tone:stage.filter,children:childrenFor(stage.filter)})),
        ];
        return <section className="cw-ops-card" key={key}>
          <header className="cw-ops-panel-heading">
            <h2><Truck size={16} aria-hidden="true"/>{label} Operations</h2>
            {configured && <Link href={key === "all" ? "/dashboard/shipments" : "/dashboard/shipments?mode="+key} aria-label={"Open "+label+" shipments"}><ArrowUpRight size={15}/></Link>}
          </header>
          <OperationsPanelRows rows={rows}/>
        </section>;
      })}
    </div>
  </div>;
}
