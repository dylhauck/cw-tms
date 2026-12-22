"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Fields, Panel, display } from "./RecordView";
import { stopDetailFields, stopDetailTitle, type StopDetails, type StopDetailSection } from "@/lib/stop-details";
import type { StopKind } from "@/lib/stop-address";

type SaveAction = (kind: StopKind, section: StopDetailSection, form: FormData) => Promise<void>;

function StopDetailPanel({ kind, section, details, fullEdit, saveAction }: {
  kind: StopKind; section: StopDetailSection; details: StopDetails; fullEdit: boolean; saveAction?: SaveAction;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const title = stopDetailTitle(kind, section);
  const fields = stopDetailFields(kind, section);
  const active = fullEdit || editing;
  const pencil = !fullEdit && saveAction ? <button type="button" className="cw-customer-edit cw-reference-pencil"
    title={editing ? "Cancel editing" : "Edit " + title} aria-label={(editing ? "Cancel editing " : "Edit ") + (kind === "origin" ? "pickup " : "delivery ") + title}
    aria-expanded={editing} disabled={pending} onClick={()=>{setError("");setEditing(v=>!v);}}><Pencil size={15} aria-hidden="true"/></button> : null;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!saveAction || pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async ()=>{
      try { await saveAction(kind,section,data); setEditing(false); }
      catch { setError("Unable to save location details. Check the fields and try again."); }
    });
  }
  const inputs = <div className={"cw-reference-inputs " + (section === "contact" ? "cw-location-contact-inputs" : "cw-location-note-inputs")}>
    {fields.map(field=><label key={field.key}>{field.label}
      {field.type === "textarea" ? <textarea name={field.key} rows={3} maxLength={field.max} defaultValue={details[field.key] || ""} aria-label={(kind === "origin" ? "Pickup " : "Delivery ") + field.label}/> :
        <input name={field.key} type={field.type} maxLength={field.max} defaultValue={details[field.key] || ""}/>}
    </label>)}
  </div>;
  return <Panel title={title} icon={section === "contact" ? "customer" : "notes"} action={pencil} className="cw-location-detail">
    {active ? fullEdit ? inputs : <form onSubmit={submit} className="cw-reference-inline-form"><fieldset disabled={pending}>
      {inputs}{error && <p role="alert" className="cw-alert">{error}</p>}
      <div className="cw-reference-inline-actions"><button className="cw-secondary" type="button" onClick={()=>setEditing(false)}>Cancel</button><button className="cw-primary" type="submit">{pending ? "Saving..." : "Save"}</button></div>
    </fieldset></form> : section === "contact" ? <Fields columns={3} items={fields.map(field=>[field.label,display(details[field.key])])}/> :
      <p className="cw-preline">{details[fields[0].key] || (section === "internal" ? "No internal notes added." : "No instructions added.")}</p>}
  </Panel>;
}

export default function StopDetailPanels({ details, fullEdit = false, saveAction }: {
  details: StopDetails; fullEdit?: boolean; saveAction?: SaveAction;
}) {
  return <div className="cw-location-detail-rows">
    {(["contact","internal","instructions"] as const).map(section=><div className="cw-grid-two" key={section}>
      <StopDetailPanel kind="origin" section={section} details={details} fullEdit={fullEdit} saveAction={saveAction}/>
      <StopDetailPanel kind="destination" section={section} details={details} fullEdit={fullEdit} saveAction={saveAction}/>
    </div>)}
  </div>;
}
