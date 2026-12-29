"use client";
import {useId,useRef,useState,useTransition,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Truck,X,MapPin} from "lucide-react";
import {scheduleFields,type ScheduleDetails} from "@/lib/stop-schedule";

type Event={id:string;status:string;location:string|null;description:string|null;eventTime:string};
const timeFormat=new Intl.DateTimeFormat("en-US",{dateStyle:"short",timeStyle:"short",timeZone:"America/Chicago"});
const statusText=(status:string)=>status.toLowerCase().replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
export default function TrackingUpdatesDialog({number,details,pro,pickup,events,version,readOnly=false,saveAction}:{number:string;details:ScheduleDetails;pro:string;pickup:string;events:Event[];version:string;readOnly?:boolean;saveAction:(form:FormData)=>Promise<void>}){
 const ref=useRef<HTMLDialogElement>(null),heading=useId(),router=useRouter();
 const [open,setOpen]=useState(false),[pending,startTransition]=useTransition(),[error,setError]=useState("");
 const latest=events.find(event=>event.location?.trim());
 function show(){setError("");setOpen(true);if(ref.current&&!ref.current.open)ref.current.showModal();}
 function close(){if(!pending)ref.current?.close();}
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(pending||readOnly)return;
  const data=new FormData(event.currentTarget);
  setError("");startTransition(async()=>{try{await saveAction(data);ref.current?.close();router.refresh();}catch{setError("Unable to save. Check the dates, times and references, or reopen the popup if the shipment changed.");}});
 }
 const fields=<>
  <div className="cw-tracking-stops">{(["pickup","delivery"] as const).map(side=><section className="cw-tracking-stop" key={side}>
   <h3><MapPin size={16} aria-hidden="true"/>{side==="pickup"?"Pickup":"Delivery"}</h3>
   <div className="cw-tracking-fields">{scheduleFields[side].map(field=><label key={field.key}>{field.label}<input name={readOnly?undefined:field.key} type={field.type} defaultValue={details[field.key]??""} disabled={readOnly||pending} maxLength={field.type==="text"?150:undefined} min={field.type==="number"?0:undefined} max={field.type==="number"?999999999:undefined} step={field.type==="number"?(field.key==="estimatedTransitDays"?1:0.001):undefined}/></label>)}</div>
   <p className="cw-muted">Times are local to this stop.</p>
  </section>)}</div>
  <section className="cw-tracking-fields cw-tracking-references">
   <label>PRO Number<input name={readOnly?undefined:"proNumber"} defaultValue={pro} maxLength={150} disabled={readOnly||pending}/></label>
   <label>Carrier Pickup Number<input name={readOnly?undefined:"linehaulPickupNumber"} defaultValue={pickup} maxLength={150} disabled={readOnly||pending}/></label>
   <label>Location<input name={readOnly?undefined:"location"} placeholder="Address, city, state or ZIP code..." maxLength={300} disabled={readOnly||pending}/></label>
   <label>Last Location<input value={latest?timeFormat.format(new Date(latest.eventTime))+" CT · "+latest.location:"No recorded location"} readOnly className="cw-tracking-last-location" /></label>
   <label className="cw-tracking-wide">Additional Notes<textarea name={readOnly?undefined:"additionalNotes"} rows={3} maxLength={10000} disabled={readOnly||pending} placeholder="Enter additional tracking information..."/></label>
  </section>
 </>;
 return <>
  <button type="button" className="cw-workspace-activity-button" aria-haspopup="dialog" onClick={show}>Tracking Updates</button>
  <dialog ref={ref} aria-labelledby={heading} className="cw-record-activity-dialog cw-tracking-dialog" onClose={()=>setOpen(false)} onClick={event=>{if(event.target===event.currentTarget)close();}} onCancel={event=>{if(pending)event.preventDefault();}}>
   {open&&<div className="cw-record-activity-content">
    <header className="cw-record-activity-header"><div><h2 id={heading}><Truck size={20} aria-hidden="true"/>Tracking Updates — {number}</h2><p>Update pickup, delivery, references and shipment location.</p></div><button type="button" className="cw-secondary cw-record-activity-close" aria-label="Close tracking updates" disabled={pending} onClick={close}><X size={18}/></button></header>
    {readOnly?<div className="cw-tracking-form"><p className="cw-muted">Read only. Save or cancel open shipment edits before making tracking changes.</p>{fields}</div>:<form className="cw-tracking-form" onSubmit={submit}>
     <input type="hidden" name="version" value={version}/>
     {fields}
     {error&&<p className="cw-alert" role="alert">{error}</p>}
     <div className="cw-record-activity-footer"><button type="button" className="cw-secondary" disabled={pending} onClick={close}>Cancel</button><button type="submit" className="cw-primary" disabled={pending}>{pending?"Saving...":"Save Tracking Update"}</button></div>
    </form>}
    <section className="cw-tracking-history"><h3>Tracking History</h3>
     {events.length?<div className="cw-record-activity-scroll"><table className="cw-table cw-record-activity-table"><thead><tr><th>Date &amp; Time (CT)</th><th>Status</th><th>Location</th><th>Notes</th></tr></thead><tbody>{events.map(event=><tr key={event.id}><td>{timeFormat.format(new Date(event.eventTime))}</td><td>{statusText(event.status)}</td><td>{event.location||"—"}</td><td>{event.description||"—"}</td></tr>)}</tbody></table></div>:<p className="cw-muted">No tracking updates recorded.</p>}
    </section>
    <footer className="cw-record-activity-footer"><button type="button" className="cw-secondary" disabled={pending} onClick={close}>Close</button></footer>
   </div>}
  </dialog>
 </>;
}
