import Link from "next/link";
import { notFound } from "next/navigation";
import { tariffLinks } from "@/lib/tariff-navigation";
import { shipmentAccessorialCatalog, shipmentAccessorialGroups } from "@/lib/shipment-accessorials";

export default async function TariffSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const item = tariffLinks.find(link => link.slug === section);
  if (!item || !section) notFound();
  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">Tariffs</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">{item.name}</h1>
    </div>
    {section === "accessorials" ? <div className="cw-grid-three">
      {shipmentAccessorialGroups().map(group => <section key={group.group} className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
        <div className="border-b border-[#D8DCD8] px-6 py-4"><h2 className="text-lg font-semibold">{group.title}</h2></div>
        <ul className="cw-table-scroll">{group.keys.map(key => <li key={key} className="border-b border-[#e5e8ea] px-6 py-2 text-sm last:border-b-0">{shipmentAccessorialCatalog[key].label}</li>)}</ul>
      </section>)}
    </div> : <section className="rounded-2xl border border-[#D8DCD8] bg-white p-6 shadow-sm">
      <p className="text-sm text-[#5F6B66]">This section is not yet configured.</p>
      <Link href="/dashboard/tariffs" className="cw-text-link mt-4 inline-block">Tariffs</Link>
    </section>}
  </div>;
}
