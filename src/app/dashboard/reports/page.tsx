import Link from "next/link";
import { reportLinks } from "@/lib/report-navigation";

export default function ReportsPage() {
  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">Reports</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">Reports</h1>
    </div>
    <section className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
      {reportLinks.map(report => <Link key={report.slug} href={report.href} className="block border-b border-[#D8DCD8] px-6 py-4 text-sm font-semibold text-[#0F6B31] hover:bg-[#F6F8F6] last:border-b-0">{report.name}</Link>)}
    </section>
  </div>;
}
