import Link from "next/link";
import { CircleDollarSign, Users, Truck, Wallet, TrendingUp } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { salesPeriods, percentChange } from "@/lib/sales-periods";
import type { ReactNode } from "react";

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const count = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const money = (value: number | null) => value === null ? "—" : currency.format(value);
type Range = { gte: Date; lt: Date };

async function shipmentMetrics(createdAt: Range) {
  const where = { createdAt, status: { not: "CANCELLED" as const } };
  const [booked, rated] = await Promise.all([
    prisma.shipment.aggregate({ where, _sum: { sellRate: true }, _count: { _all: true } }),
    prisma.shipment.aggregate({ where: { ...where, buyRate: { not: null }, sellRate: { not: null } }, _sum: { buyRate: true, sellRate: true }, _count: { _all: true } }),
  ]);
  return {
    shipments: booked._count._all,
    revenue: Number(booked._sum.sellRate ?? 0),
    margin: booked._count._all === 0 ? 0 : rated._count._all === 0 ? null : Number(rated._sum.sellRate?.minus(rated._sum.buyRate ?? 0) ?? 0),
  };
}
function Change({ value }: { value: number | null }) {
  if (value === null) return null;
  const rounded = Math.round(value);
  return <span className={"cw-sales-change " + (rounded < 0 ? "is-down" : rounded > 0 ? "is-up" : "")}>{rounded > 0 ? "↑ " : rounded < 0 ? "↓ " : ""}({rounded > 0 ? "+" : ""}{rounded}%)</span>;
}
function Metric({ label, value, change, note }: { label: string; value: string; change?: number | null; note?: string }) {
  return <div className="cw-sales-metric">
    <span>{label}</span>
    <strong>{value}{change !== undefined && <Change value={change}/>}</strong>
    {note && <small>{note}</small>}
  </div>;
}
function Panel({ title, icon, children, note }: { title: string; icon: ReactNode; children: ReactNode; note?: string }) {
  return <section className="cw-ops-card">
    <header className="cw-ops-panel-heading"><h2>{icon}{title}</h2></header>
    {children}
    {note && <p className="cw-sales-note">{note}</p>}
  </section>;
}
const divide = (value: number | null, divisor: number) => value === null ? null : value / divisor;

export default async function SalesDashboardPage() {
  const dates = salesPeriods(new Date());
  const [last, current, week, prior, priorMtd, priorWeek, prior12, current12, prior52, quoteLast, quoteCurrent, quoteWeek, customers] = await Promise.all([
    shipmentMetrics(dates.lastMonth), shipmentMetrics(dates.thisMonth), shipmentMetrics(dates.last7),
    shipmentMetrics(dates.previousMonth), shipmentMetrics(dates.priorMonthToDate), shipmentMetrics(dates.previous7),
    shipmentMetrics(dates.prior12), shipmentMetrics(dates.current12), shipmentMetrics(dates.prior52Weeks),
    prisma.quote.count({ where: { createdAt: dates.lastMonth } }),
    prisma.quote.count({ where: { createdAt: dates.thisMonth } }),
    prisma.quote.count({ where: { createdAt: dates.last7 } }),
    prisma.customer.groupBy({ by: ["isActive"], _count: { _all: true } }),
  ]);
  const active = customers.find(row => row.isActive)?._count._all ?? 0;
  const inactive = customers.find(row => !row.isActive)?._count._all ?? 0;
  const total = active + inactive;
  const activePct = total ? active / total * 100 : 0;
  return <div className="cw-ops-dashboard">
    <div className="cw-ops-heading"><p>Sales</p><h1>Sales Dashboard</h1></div>
    <div className="cw-sales-layout">
      <div className="cw-sales-column">
        <Panel title="Collections Dashboard" icon={<Wallet size={16}/>} note="Accounts receivable balances are not available until invoicing and payments are connected.">
          <div className="cw-sales-metrics cw-sales-two">
            <Metric label="AR Open Amount" value="—"/>
            <Metric label="AR Past Due" value="—"/>
          </div>
        </Panel>
        <Panel title="Margin Dashboard" icon={<CircleDollarSign size={16}/>} note="Booked sell rates and estimated gross margin (sell minus buy where both rates are recorded). Cancelled shipments excluded. Changes compare equivalent prior periods.">
          <div className="cw-sales-metrics">
            <Metric label="Revenue - Last Month" value={money(last.revenue)}/>
            <Metric label="Revenue - This Month" value={money(current.revenue)}/>
            <Metric label="Revenue - Last 7 Days" value={money(week.revenue)}/>
            <Metric label="Margin - Last Month" value={money(last.margin)} change={percentChange(last.margin,prior.margin)}/>
            <Metric label="Margin - This Month" value={money(current.margin)} change={percentChange(current.margin,priorMtd.margin)}/>
            <Metric label="Margin - Last 7 Days" value={money(week.margin)} change={percentChange(week.margin,priorWeek.margin)}/>
            <Metric label="Average Monthly Margin" value={money(divide(prior12.margin,12))} note="Prior 12 complete months"/>
            <Metric label="Average Monthly Margin" value={money(divide(current12.margin,12))} note="12 months including this month"/>
            <Metric label="Average Weekly Margin" value={money(divide(prior52.margin,52))} note="Prior 52 weeks"/>
          </div>
        </Panel>
        <Panel title="Shipment Dashboard" icon={<Truck size={16}/>} note="Shipments counted by booking date, excluding cancellations. Quotes counted by creation date across all quote statuses. Calendar periods use Central Time.">
          <div className="cw-sales-metrics">
            <Metric label="Shipments - Last Month" value={count.format(last.shipments)} change={percentChange(last.shipments,prior.shipments)}/>
            <Metric label="Shipments - This Month" value={count.format(current.shipments)} change={percentChange(current.shipments,priorMtd.shipments)}/>
            <Metric label="Shipments - Last 7 Days" value={count.format(week.shipments)} change={percentChange(week.shipments,priorWeek.shipments)}/>
            <Metric label="Average Monthly Shipments" value={count.format(prior12.shipments/12)} note="Prior 12 complete months"/>
            <Metric label="Average Monthly Shipments" value={count.format(current12.shipments/12)} note="12 months including this month"/>
            <Metric label="Average Weekly Shipments" value={count.format(prior52.shipments/52)} note="Prior 52 weeks"/>
            <Metric label="Quotes - Last Month" value={count.format(quoteLast)}/>
            <Metric label="Quotes - This Month" value={count.format(quoteCurrent)}/>
            <Metric label="Quotes - Last 7 Days" value={count.format(quoteWeek)}/>
          </div>
        </Panel>
      </div>
      <div className="cw-sales-column">
        <Panel title="Customer Dashboard" icon={<Users size={16}/>}>
          <div className="cw-sales-customer">
            <div className="cw-sales-legend"><span><i className="cw-sales-active"/>Active: {count.format(active)}</span><span><i className="cw-sales-inactive"/>Inactive: {count.format(inactive)}</span></div>
            <div className="cw-sales-pie" role="img" aria-label={total ? count.format(active)+" active and "+count.format(inactive)+" inactive customers" : "No customers"} style={{background:total ? "conic-gradient(#0f6b31 0% "+activePct+"%, #a7c9b1 "+activePct+"% 100%)" : "#e9ecee"}}/>
            <div className="cw-sales-customer-total"><strong>{count.format(total)}</strong> total customers</div>
            <Link className="cw-text-link" href="/dashboard/customers">Source Data</Link>
          </div>
          <p className="cw-sales-note">Based on each company’s active account status.</p>
        </Panel>
        <Link href="/dashboard/sales/commissions" className="cw-sales-commission-link"><TrendingUp size={16}/> Commissions</Link>
      </div>
    </div>
  </div>;
}
