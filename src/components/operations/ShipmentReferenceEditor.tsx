"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { display, Fields, Panel, ShipmentReferences } from "./RecordView";
import CarrierNameField from "./CarrierNameField";
import { additionalReferenceFields, type AdditionalReferences } from "@/lib/shipment-references";

type Props = {
  additionalReferences?:AdditionalReferences;
  shipperReference?: string | null;
  poNumber?: string | null;
  loadReleaseNumber?: string | null;
  quoteNumber?: string | null;
  expirationDate?: string | null;
  declaredValue?: string | null;
  carrier?: string | null;
  carrierOptions?: string[];
  linehaulPickupNumber?: string | null;
  proNumber?: string | null;
  saveAction?: (formData: FormData) => Promise<void>;
  editProNumber?: boolean;
};

export default function ShipmentReferenceEditor({ saveAction, editProNumber = true, carrierOptions, ...references }: Props) {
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
          {additionalReferenceFields.filter(({key})=>key!=="tariff").map(({key,label})=><label key={key}>{label}<input name={key} maxLength={150} defaultValue={references.additionalReferences?.[key]??""}/></label>)}
        </div>
        <div className="cw-reference-edit-readonly cw-reference-inputs">
          <label>Quote Number<input name="carrierQuoteNumber" maxLength={150} defaultValue={references.quoteNumber || ""} /></label>
          <label>Quote Expiration Date<input type="date" name="carrierQuoteExpiration" defaultValue={references.expirationDate || ""} /></label>
          {references.declaredValue !== undefined && <label>Declared Value ($)<input name="declaredValue" type="number" min="0" max="9999999999.99" step="0.01" defaultValue={references.declaredValue || ""}/></label>}
        </div>
        <div className="cw-reference-carrier cw-reference-inputs cw-reference-inline-carrier">
          <CarrierNameField name={references.carrier} options={carrierOptions}/>
          <label>Linehaul Pickup Number<input name="linehaulPickupNumber" maxLength={150} defaultValue={references.linehaulPickupNumber || ""}/></label>
          {editProNumber ? <label>PRO Number<input name="proNumber" maxLength={150} defaultValue={references.proNumber || ""} /></label> : <Fields columns={1} items={[["PRO Number", display(references.proNumber)]]} />}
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
