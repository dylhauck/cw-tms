import Link from "next/link";
import { ArrowUpRight, DollarSign, ClipboardCheck, Scale, Truck, FileText, Activity, CalendarClock, AlertTriangle, ShieldCheck, ListChecks, ChevronDown } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ShipmentStatus } from "@/generated/prisma/enums";
import { shipmentModes, shipmentTypeOptions } from "@/lib/shipment-modes";
import { parseRevenuePeriod, revenueStart } from "@/lib/revenue-period";
import RevenuePeriodSelect from "@/components/operations/RevenuePeriodSelect";
import { OperationsMatrix, type OperationsColumn } from "@/components/operations/OperationsMatrix";
import type { OperationsRow } from "@/components/operations/OperationsPanelRows";
import { matchesOperationQueue, operationQueues, operationsToday, outForDeliveryQueueKey } from "@/lib/operations-queues";

const modes = ["all", ...shipmentTypeOptions.map(option=>option.value)];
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
  const columns: OperationsColumn[] = modes.map(key => {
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
    return {key,label,configured,href:key==="all"?"/dashboard/shipments":"/dashboard/shipments?mode="+key,rows};
  });
  const all = columns[0].rows;
  const groups = [
    {title:"Urgent",caption:"Schedule failures & freight exceptions",tone:"urgent",Icon:AlertTriangle,keys:["pickup-past","delivery-past","delayed","refused","osd","pickup-third","pickup-second"]},
    {title:"Action Required",caption:"Assignments, documents & corrections",tone:"action",Icon:ListChecks,keys:["unassigned","no-carrier","no-pro","weight-different","no-pod"]},
    {title:"Upcoming",caption:"Today's appointments & movements",tone:"upcoming",Icon:CalendarClock,keys:["appointment-requested","pickup-today","delivery-today"]},
    {title:"Special Handling",caption:"Service commitments & volume freight",tone:"special",Icon:ShieldCheck,keys:["pickup-guaranteed","delivery-guaranteed","volume"]},
  ];
  return <div className="cw-command">
    <header className="cw-command-heading">
      <p>CW WORLDWIDE, INC.</p>
      <h1>CW Operations Command Center</h1>
      <span>Shipment progress, financial performance and operational priorities in one place.</span>
    </header>
    <div className="cw-command-metrics">
      <section className="cw-command-metric cw-command-revenue">
        <div className="cw-command-metric-top"><h2><DollarSign size={17} aria-hidden="true"/>Revenue</h2><RevenuePeriodSelect period={period}/></div>
        <strong>{currency.format(Number(revenue._sum.sellRate ?? 0))}</strong>
        <p>Booked sell rates, excluding cancelled shipments</p>
      </section>
      <Link className="cw-command-metric cw-command-metric-link" href={all[0].href}>
        <div className="cw-command-metric-top"><h2><FileText size={17} aria-hidden="true"/>Pending Quotes</h2><ArrowUpRight size={15}/></div>
        <strong>{countFormat.format(all[0].count??0)}</strong><p>Quotes awaiting booking</p>
      </Link>
      <Link className="cw-command-metric cw-command-metric-link" href={all[1].href}>
        <div className="cw-command-metric-top"><h2><Truck size={17} aria-hidden="true"/>Active Shipments</h2><ArrowUpRight size={15}/></div>
        <strong>{countFormat.format(all[1].count??0)}</strong><p>Booked through delivered</p>
      </Link>
      <Link className="cw-command-metric cw-command-metric-link" href="/dashboard/shipments?stage=billing-candidates">
        <div className="cw-command-metric-top"><h2><ClipboardCheck size={17} aria-hidden="true"/>Ready for Billing</h2><ArrowUpRight size={15}/></div>
        <strong>{countFormat.format(billingCandidates)}</strong><p>Delivered with buy and sell rates; review required</p>
      </Link>
      <section className="cw-command-metric">
        <div className="cw-command-metric-top"><h2><Scale size={17} aria-hidden="true"/>Variance</h2></div>
        <strong>—</strong><p>Invoice variance tracking is not configured</p>
      </section>
    </div>
    <section className="cw-command-section">
      <header className="cw-command-section-heading"><div><h2><Activity size={19} aria-hidden="true"/>Shipment Lifecycle</h2><p>Follow freight through each stage. Select a stage to open its shipments.</p></div></header>
      <div className="cw-command-flow">
        {all.slice(2).map(row=><div className="cw-command-flow-step" key={row.key}>
          <Link href={row.href} className="cw-command-stage">
            <span className="cw-command-stage-label">{row.label}</span>
            <strong>{countFormat.format(row.count??0)}</strong><ArrowUpRight size={15} className="cw-command-stage-arrow" aria-hidden="true"/>
          </Link>
          {!!row.children?.length&&<details className="cw-command-stage-details"><summary>Stage details <ChevronDown size={13} aria-hidden="true"/></summary><div>{row.children.map(child=><Link key={child.href} href={child.href}><span>{child.label}</span><b className={child.tone==="alert"&&child.count?"cw-command-alert-number":""}>{countFormat.format(child.count??0)}</b></Link>)}</div></details>}
        </div>)}
      </div>
    </section>
    <section className="cw-command-section">
      <header className="cw-command-section-heading"><div><h2><AlertTriangle size={19} aria-hidden="true"/>Exception Center</h2><p>Prioritize freight needing attention. A shipment may appear in more than one queue.</p></div></header>
      <div className="cw-command-exceptions">
        {groups.map(({title,caption,tone,Icon,keys})=><div className={"cw-command-exception cw-command-"+tone} key={tone}>
          <header><Icon size={18} aria-hidden="true"/><div><h3>{title}</h3><p>{caption}</p></div></header>
          <div className="cw-command-exception-rows">{keys.map(key=>{
            const queue=operationQueues.find(item=>item.key===key);if(!queue)return null;
            const count=queueCounts.get(key)??0;
            const label=key==="pickup-guaranteed"?"Guaranteed — Pickup":key==="delivery-guaranteed"?"Guaranteed — Delivery":queue.label;
            const deliveryKey=outForDeliveryQueueKey(key);
            if(deliveryKey){
              const deliveryCount=queueCounts.get(deliveryKey)??0;
              return <div key={key} className="cw-command-exception-pair">
                <span>{label}</span>
                <div className="cw-command-exception-pair-links">
                  <Link href={"/dashboard/shipments?stage="+queue.stage+"&queue="+queue.key} aria-label={label+" — In Transit: "+count} title="In Transit"><small>Transit</small><b className={count?"has-count":""}>{countFormat.format(count)}</b></Link>
                  <Link href={"/dashboard/shipments?stage=out-for-delivery&queue="+deliveryKey} aria-label={label+" — Out for Delivery: "+deliveryCount} title="Out for Delivery"><small>OFD</small><b className={deliveryCount?"has-count":""}>{countFormat.format(deliveryCount)}</b></Link>
                </div>
              </div>;
            }
            return <Link key={key} href={"/dashboard/shipments?stage="+queue.stage+"&queue="+queue.key}><span>{label}</span><b className={count?"has-count":""}>{countFormat.format(count)}</b></Link>;
          })}</div>
        </div>)}
      </div>
    </section>
    <OperationsMatrix columns={columns}/>
  </div>;
}
