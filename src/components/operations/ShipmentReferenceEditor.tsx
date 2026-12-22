"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { display, Fields, Panel, ShipmentReferences } from "./RecordView";

type Props = {
  shipperReference?: string | null;
  poNumber?: string | null;
  loadReleaseNumber?: string | null;
  quoteNumber?: string | null;
  expirationDate?: string | null;
  carrier?: string | null;
  proNumber?: string | null;
  saveAction?: (formData: FormData) => Promise<void>;
};

export default function ShipmentReferenceEditor({ saveAction, ...references }: Props) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function toggleEditing() {
    setError("");
    setEditing(value => !value);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!saveAction || pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async () => {
      try {
        await saveAction(data);
        setEditing(false);
      } catch {
        setError("Unable to save references. Please try again.");
      }
    });
  }

  const pencil = saveAction ? (
    <button type="button" className="cw-customer-edit cw-reference-pencil"
      aria-label={editing ? "Cancel editing shipment references" : "Edit shipment references"}
      title={editing ? "Cancel editing" : "Edit shipment references"}
      aria-expanded={editing} onClick={toggleEditing} disabled={pending}>
      <Pencil size={15} aria-hidden="true" />
    </button>
  ) : null;

  if (!editing || !saveAction) return <ShipmentReferences {...references} action={pencil} />;

  return <Panel title="Shipment References" icon="references" action={pencil}>
    <form className="cw-reference-inline-form" onSubmit={submit}>
      <fieldset disabled={pending}>
        <div className="cw-reference-inputs">
          <label>Shipper Reference<input name="shipperReference" maxLength={150} defaultValue={references.shipperReference || ""} /></label>
          <label>Purchase Order<input name="poNumber" maxLength={150} defaultValue={references.poNumber || ""} /></label>
          <label>Load Release Number<input name="loadReleaseNumber" maxLength={150} defaultValue={references.loadReleaseNumber || ""} /></label>
        </div>
        <div className="cw-reference-edit-readonly"><Fields columns={3} items={[["Quote Number", display(references.quoteNumber)], ["Quote Expiration Date", display(references.expirationDate)]]} /></div>
        <div className="cw-reference-carrier cw-reference-inputs cw-reference-inline-carrier">
          <Fields columns={1} items={[["Carrier", display(references.carrier)]]} />
          <label>PRO Number<input name="proNumber" maxLength={150} defaultValue={references.proNumber || ""} /></label>
        </div>
        {error && <p role="alert" className="cw-alert">{error}</p>}
        <div className="cw-reference-inline-actions">
          <button type="button" className="cw-secondary" onClick={toggleEditing}>Cancel</button>
          <button type="submit" className="cw-primary">{pending ? "Saving..." : "Save"}</button>
        </div>
      </fieldset>
    </form>
  </Panel>;
}
