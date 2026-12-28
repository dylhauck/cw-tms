import Link from "next/link";
import { Panel } from "./RecordView";

export default function CustomerNotesPanel({ notes, customerId, suggested = "", editable = false }: {
  notes: string | null; customerId?: string; suggested?: string; editable?: boolean;
}) {
  if (editable && customerId) return <section className="rounded-2xl border border-[#D8DCD8] bg-white p-6 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h2 className="text-xl font-bold text-[#111111]">Customer Notes</h2>
      <Link className="rounded-xl bg-[#0F6B31] px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-[#0B5527]" href={`/dashboard/customers/${customerId}/edit#customer-notes`}>Edit Notes</Link>
    </div>
    <div className="mt-5 rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] p-5 text-sm leading-6 text-[#5F6B66]">
      <p className="whitespace-pre-wrap break-words">{notes || (notes === null && suggested ? suggested : "No customer notes added.")}</p>
      {notes === null && suggested && <p className="mt-2 text-sm text-[#5F6B66]">Existing shipment notes. Review and save as customer notes to share across the account.</p>}
    </div>
  </section>;
  return <Panel title="Customer Notes" icon="notes">
    <p className="cw-preline break-words">{notes || (notes === null && suggested ? suggested : "No customer notes added.")}</p>
    {notes === null && suggested && <p className="mt-2 text-sm text-[#5F6B66]">Existing shipment notes. Review and save as customer notes to share across the account.</p>}
  </Panel>;
}
