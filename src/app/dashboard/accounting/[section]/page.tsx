import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { accountingGroups } from "@/lib/accounting-navigation";

export default async function AccountingSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const group = accountingGroups.find(item => item.links.some(link => link.slug === section));
  const link = group?.links.find(item => item.slug === section);
  if (!group || !link) notFound();
  if (section === "shipment-search") redirect("/dashboard/shipments?status=all");

  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">Accounting / {group.heading}</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">{link.name}</h1>
    </div>
    <section className="cw-panel">
      <div className="cw-panel-header"><h2>{link.name}</h2></div>
      <div className="cw-panel-body">
        <p className="text-sm text-[#5F6B66]">Accounting tools for this section are not yet available.</p>
        <Link href="/dashboard" className="cw-text-link mt-4 inline-block">Return to Dashboard</Link>
      </div>
    </section>
  </div>;
}
