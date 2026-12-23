import Link from "next/link";
import { ArrowUpRight, DollarSign, ClipboardCheck, Scale, Truck } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ShipmentStatus } from "@/generated/prisma/enums";
import { shipmentModes } from "@/lib/shipment-modes";
import { parseRevenuePeriod, revenueStart } from "@/lib/revenue-period";
import RevenuePeriodSelect from "@/components/operations/RevenuePeriodSelect";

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
  const [shipmentCounts, quoteCounts, revenue, billingCandidates] = await Promise.all([
    prisma.shipment.groupBy({ by: ["serviceType", "status"], _count: { _all: true }, where: { status: { not: "CANCELLED" } } }),
    prisma.quote.groupBy({ by: ["serviceType"], _count: { _all: true }, where: { status: "QUOTED", shipment: { is: null } } }),
    prisma.shipment.aggregate({ where: { status: { not: "CANCELLED" }, ...(start ? { createdAt: { gte: start, lte: now } } : {}) }, _sum: { sellRate: true } }),
    prisma.shipment.count({ where: { status: "DELIVERED", buyRate: { not: null }, sellRate: { not: null } } }),
  ]);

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
        const rows = [
          {label:"Pending Quotes", count:quotes, href:"/dashboard/quotes?status=pending"+modeQuery},
          {label:"Active Shipments", count:active, href:"/dashboard/shipments?stage=open"+modeQuery},
          ...stages.map(stage => ({label:stage.label,count:shipments.filter(row=>stage.statuses.includes(row.status)).reduce((n,row)=>n+row._count._all,0),href:"/dashboard/shipments?stage="+stage.filter+modeQuery})),
        ];
        return <section className="cw-ops-card" key={key}>
          <header className="cw-ops-panel-heading">
            <h2><Truck size={16} aria-hidden="true"/>{label} Operations</h2>
            {configured && <Link href={key === "all" ? "/dashboard/shipments" : "/dashboard/shipments?mode="+key} aria-label={"Open "+label+" shipments"}><ArrowUpRight size={15}/></Link>}
          </header>
          <div>
            {rows.map(row => configured
              ? <Link className="cw-ops-row" key={row.label} href={row.href}><span>{row.label}</span><b className={row.count ? "has-count" : ""}>{countFormat.format(row.count)}</b></Link>
              : <div className="cw-ops-row" key={row.label}><span>{row.label}</span><b>—</b></div>)}
          </div>
        </section>;
      })}
    </div>
  </div>;
}
