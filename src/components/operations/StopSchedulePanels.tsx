"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { Panel, Fields, display } from "./RecordView";
import { scheduleFields, populatedScheduleFields, scheduleWholeNumber, type ScheduleDetails, type ScheduleSide } from "@/lib/stop-schedule";

type SaveAction = (side:ScheduleSide,form:FormData)=>Promise<void>;

function SchedulePanel({side,details,fullEdit,saveAction}:{side:ScheduleSide;details:ScheduleDetails;fullEdit:boolean;saveAction?:SaveAction}) {
  const [editing,setEditing]=useState(false);
  const [pending,startTransition]=useTransition();
  const [error,setError]=useState("");
  const title=side==="pickup"?"Pickup Information":"Delivery Information";
  const fields=scheduleFields[side];
  const visibleFields=populatedScheduleFields(side,details);
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(!saveAction||pending)return;
    const data=new FormData(event.currentTarget);
    setError("");
    startTransition(async()=>{
      try{await saveAction(side,data);setEditing(false);}
      catch{setError("Unable to save. Check the dates and times, including closing and departure times.");}
    });
  }
  const pencil=!fullEdit&&saveAction?<button type="button" className="cw-customer-edit cw-reference-pencil" aria-label={(editing?"Cancel editing ":"Edit ")+title} title={(editing?"Cancel editing ":"Edit ")+title} aria-expanded={editing} disabled={pending} onClick={()=>{setError("");setEditing(v=>!v);}}><Pencil size={15} aria-hidden="true"/></button>:null;
  const inputs=<div className="cw-reference-inputs cw-schedule-inputs">
    {fields.map(field=><label key={field.key}>{field.label}<input name={field.key} type={field.type} defaultValue={details[field.key]||""} maxLength={field.type==="text"?150:undefined} min={field.type==="number"?0:undefined} max={field.type==="number"?999999999:undefined} step={field.type==="number"?(scheduleWholeNumber(field.key)?1:0.001):undefined}/></label>)}
  </div>;
  return <Panel title={title} icon="dates" action={pencil} className="cw-schedule-panel">
    {fullEdit?inputs:editing?<form className="cw-reference-inline-form" onSubmit={submit}><fieldset disabled={pending}>
      {inputs}{error&&<p className="cw-alert" role="alert">{error}</p>}
      <div className="cw-reference-inline-actions"><button type="button" className="cw-secondary" onClick={()=>setEditing(false)}>Cancel</button><button type="submit" className="cw-primary">{pending?"Saving...":"Save"}</button></div>
    </fieldset></form>:visibleFields.length ? <Fields columns={4} items={visibleFields.map(field=>{
      const value=details[field.key];
      const formatted=field.type==="date"&&value?value.slice(5,7)+"/"+value.slice(8,10)+"/"+value.slice(0,4):value;
      return [field.label,display(formatted)];
    })}/> : <p className="cw-muted">No schedule information entered.</p>}
    {(fullEdit || editing || visibleFields.some(field=>field.type==="time")) && <p className="cw-muted cw-schedule-note">Times are local to the {side} location.</p>}
  </Panel>;
}

export default function StopSchedulePanels({details,fullEdit=false,saveAction,only}:{details:ScheduleDetails;fullEdit?:boolean;saveAction?:SaveAction;only?:ScheduleSide}) {
  if(only) return <SchedulePanel side={only} details={details} fullEdit={fullEdit} saveAction={saveAction}/>;
  return <div className="cw-grid-two cw-schedule-panels">
    <SchedulePanel side="pickup" details={details} fullEdit={fullEdit} saveAction={saveAction}/>
    <SchedulePanel side="delivery" details={details} fullEdit={fullEdit} saveAction={saveAction}/>
  </div>;
}
