import { Panel } from "./RecordView";

export default function CustomerNotesField({ notes = "", suggested = false }: { notes?: string; suggested?: boolean }) {
  return <div id="customer-notes">
    <Panel title="Customer Notes" icon="notes">
      <textarea name="customerNotes" aria-label="Customer Notes" rows={4} maxLength={10000} defaultValue={notes}
        className="w-full rounded-lg border border-[#D8DCD8] bg-white px-3 py-2 outline-none focus:border-[#0F6B31]" />
      <p className="mt-2 text-sm text-[#5F6B66]">{suggested ? "Prefilled from an existing shipment. Review and save to share these notes across this customer's quotes and shipments." : "Internal account notes shown on all quotes and shipments for this customer."}</p>
    </Panel>
  </div>;
}
