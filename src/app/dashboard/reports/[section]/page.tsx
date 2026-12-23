import Link from "next/link";
import { notFound } from "next/navigation";
import { reportLinks } from "@/lib/report-navigation";

export default async function ReportPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const report = reportLinks.find(item => item.slug === section);
  if (!report) notFound();
  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">Reports</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">{report.name}</h1>
    </div>
    <section className="rounded-2xl border border-[#D8DCD8] bg-white p-6 shadow-sm">
      <p className="text-sm text-[#5F6B66]">Report generation is not yet available.</p>
      <Link href="/dashboard/reports" className="cw-text-link mt-4 inline-block">All Reports</Link>
    </section>
  </div>;
}
