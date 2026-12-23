import Link from "next/link";

export default function CommissionsPage() {
  return <div className="cw-ops-dashboard">
    <div className="cw-ops-heading"><p>Sales</p><h1>Commissions</h1></div>
    <section className="cw-ops-card">
      <header className="cw-ops-panel-heading"><h2>Sales Commissions</h2></header>
      <div className="p-6 text-sm text-[#5F6B66]">
        Commission rates, salesperson assignments, and payment rules have not been established.
        <div className="mt-4"><Link href="/dashboard/sales" className="cw-text-link">Sales Dashboard</Link></div>
      </div>
    </section>
  </div>;
}
