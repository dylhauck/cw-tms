import Link from "next/link";
import { Panel } from "./RecordView";

export default function CustomerNotesPanel({ notes, customerId, suggested = "", editable = false }: {
  notes: string | null; customerId?: string; suggested?: string; editable?: boolean;
}) {
  return <Panel title="Customer Notes" icon="notes" action={editable && customerId ? <Link className="cw-secondary" href={`/dashboard/customers/${customerId}/edit#customer-notes`}>Edit Notes</Link> : undefined}>
    <p className="cw-preline break-words">{notes || (notes === null && suggested ? suggested : "No customer notes added.")}</p>
    {notes === null && suggested && <p className="mt-2 text-sm text-[#5F6B66]">Existing shipment notes. Review and save as customer notes to share across the account.</p>}
  </Panel>;
}
