"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Fields, Panel, display } from "./RecordView";
import { stopDetailFields, stopDetailTitle, type StopDetails } from "@/lib/stop-details";
import type { StopKind } from "@/lib/stop-address";

type SaveAction = (kind: StopKind, section: "notes", form: FormData) => Promise<void>;

export function StopContactInformation({ kind, details, editing = false }: {
  kind: StopKind; details: StopDetails; editing?: boolean;
}) {
  const fields = stopDetailFields(kind, "contact");
  return <div className="cw-stop-contact">
    {editing ? <div className="cw-reference-inputs cw-location-contact-inputs">
      {fields.map(field => <label key={field.key}>{field.label}<input name={field.key} type={field.type} maxLength={field.max} defaultValue={details[field.key] || ""}/></label>)}
    </div> : <Fields columns={3} items={fields.map(field => [field.label, display(details[field.key])])}/>}
  </div>;
}

function StopNotesPanel({ kind, details, fullEdit, saveAction }: {
  kind: StopKind; details: StopDetails; fullEdit: boolean; saveAction?: SaveAction;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const title = stopDetailTitle(kind, "instructions");
  const fields = (["internal", "instructions"] as const).flatMap(section =>
    stopDetailFields(kind, section).map(field => ({...field, label: stopDetailTitle(kind, section)})));
  const active = fullEdit || editing;
  const pencil = !fullEdit && saveAction ? <button type="button" className="cw-customer-edit cw-reference-pencil"
    title={editing ? "Cancel editing" : "Edit " + title} aria-label={(editing ? "Cancel editing " : "Edit ") + title}
    aria-expanded={editing} disabled={pending} onClick={()=>{setError("");setEditing(v=>!v);}}><Pencil size={15} aria-hidden="true"/></button> : null;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!saveAction || pending) return;
    const data = new FormData(event.currentTarget);
    setError("");
    startTransition(async ()=>{
      try { await saveAction(kind,"notes",data); setEditing(false); }
      catch { setError("Unable to save location notes. Check the fields and try again."); }
    });
  }
  const inputs = <div className="cw-reference-inputs cw-location-note-inputs">
    {fields.map(field=><label key={field.key}>{field.label}<textarea name={field.key} rows={3} maxLength={field.max} defaultValue={details[field.key] || ""}/></label>)}
  </div>;
  return <Panel title={title} icon="notes" action={pencil} className="cw-location-detail">
    {active ? fullEdit ? inputs : <form onSubmit={submit} className="cw-reference-inline-form"><fieldset disabled={pending}>
      {inputs}{error && <p role="alert" className="cw-alert">{error}</p>}
      <div className="cw-reference-inline-actions"><button className="cw-secondary" type="button" onClick={()=>setEditing(false)}>Cancel</button><button className="cw-primary" type="submit">{pending ? "Saving..." : "Save"}</button></div>
    </fieldset></form> : <div className="cw-stop-notes">{fields.map((field,index)=><div key={field.key}>
      <h3 className="cw-field-label">{field.label}</h3>
      <p className="cw-preline">{details[field.key] || (index === 0 ? "No internal notes added." : "No instructions added.")}</p>
    </div>)}</div>}
  </Panel>;
}

export default function StopDetailPanels({ details, fullEdit = false, saveAction, revision, only }: {
  details: StopDetails; fullEdit?: boolean; saveAction?: SaveAction; revision?:Record<StopKind,number>; only?:StopKind;
}) {
  if(only) return <StopNotesPanel key={only+"-"+(revision?.[only]??0)} kind={only} details={details} fullEdit={fullEdit} saveAction={saveAction}/>;
  return <div className="cw-grid-two">
    <StopNotesPanel key={"origin-"+(revision?.origin??0)} kind="origin" details={details} fullEdit={fullEdit} saveAction={saveAction}/>
    <StopNotesPanel key={"destination-"+(revision?.destination??0)} kind="destination" details={details} fullEdit={fullEdit} saveAction={saveAction}/>
  </div>;
}
