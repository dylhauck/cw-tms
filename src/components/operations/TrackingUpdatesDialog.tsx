"use client";
import {useId,useRef,useState,useTransition,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {Truck,X,MapPin} from "lucide-react";
import {scheduleWholeNumber,type ScheduleDetails} from "@/lib/stop-schedule";
import {formatStopAddress,type StopAddress} from "@/lib/stop-address";

type StopContact={name?:string|null;phone?:string|null;email?:string|null};
type Event={id:string;status:string;location:string|null;description:string|null;eventTime:string};
const timeFormat=new Intl.DateTimeFormat("en-US",{dateStyle:"short",timeStyle:"short",timeZone:"America/Chicago"});
const statusText=(status:string)=>status.toLowerCase().replaceAll("_"," ").replace(/\b\w/g,c=>c.toUpperCase());
export default function TrackingUpdatesDialog({number,details,origin,destination,originContact,destinationContact,pro,pickup,events,version,readOnly=false,saveAction}:{number:string;details:ScheduleDetails;origin:StopAddress;destination:StopAddress;originContact:StopContact;destinationContact:StopContact;pro:string;pickup:string;events:Event[];version:string;readOnly?:boolean;saveAction:(form:FormData)=>Promise<void>}){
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
 type ScheduleKey=keyof ScheduleDetails;
 const field=(key:ScheduleKey,label:string,type:"date"|"time"|"number"|"text")=><label>{label}<input name={readOnly?undefined:key} type={type} defaultValue={details[key]??""} disabled={readOnly||pending} maxLength={type==="text"?150:undefined} min={type==="number"?0:undefined} max={type==="number"?999999999:undefined} step={type==="number"?(scheduleWholeNumber(key)?1:0.001):undefined}/></label>;
 const range=(title:string,startDate:ScheduleKey,startTime:ScheduleKey,endDate:ScheduleKey,endTime:ScheduleKey,actual=false)=><fieldset className="cw-tracking-range">
  <legend>{title}</legend>
  <div className="cw-tracking-range-grid">
   {field(startDate,actual?"Arrival Date":"From Date","date")}
   {field(startTime,actual?"Arrival Time":"From Time","time")}
   {field(endDate,actual?"Departure Date":"To Date","date")}
   {field(endTime,actual?"Departure Time":"To Time","time")}
  </div>
 </fieldset>;
 const locationCard=(stop:StopAddress,contact:StopContact)=><div className="cw-tracking-stop-address">
  <div className="cw-tracking-address-lines">{formatStopAddress(stop)||"Location not entered."}</div>
  <dl className="cw-tracking-contact">
   <div><dt>Contact</dt><dd>{contact.name||"—"}</dd></div>
   <div><dt>Phone</dt><dd>{contact.phone||"—"}</dd></div>
   <div><dt>Email</dt><dd>{contact.email||"—"}</dd></div>
  </dl>
 </div>;
 const fields=<>
  <div className="cw-tracking-stops">
   <section className="cw-tracking-stop">
    <h3><MapPin size={16} aria-hidden="true"/>Pickup</h3>
    {locationCard(origin,originContact)}
    <div className="cw-tracking-fields cw-tracking-stop-grid">
     {range("Pickup Date & Time","pickupDate","pickupReadyTime","pickupCloseDate","pickupCloseTime")}
     {range("Pickup Appointment Date & Time","pickupAppointmentDate","pickupAppointmentStartTime","pickupAppointmentCloseDate","pickupAppointmentEndTime")}
     {range("Actual Pickup Date & Time","actualPickup","pickupArrivalTime","pickupDepartureDate","pickupDepartureTime",true)}
     <div className="cw-tracking-stop-detail">
      {field("estimatedTransitDays","Estimated Transit Days","number")}
      {field("carrierPickupWeight","Carrier Pickup Weight (lbs)","number")}
      {field("carrierPickupPieces","Pieces Picked Up","number")}
     </div>
    </div>
    <p className="cw-muted">Times are local to the pickup location.</p>
   </section>
   <section className="cw-tracking-stop">
    <h3><MapPin size={16} aria-hidden="true"/>Delivery</h3>
    {locationCard(destination,destinationContact)}
    <div className="cw-tracking-fields cw-tracking-stop-grid">
     {range("Delivery Date & Time","deliveryDate","deliveryReadyTime","deliveryCloseDate","deliveryCloseTime")}
     {range("Delivery Appointment Date & Time","deliveryAppointmentDate","deliveryAppointmentStartTime","deliveryAppointmentCloseDate","deliveryAppointmentEndTime")}
     {range("Actual Delivery Date & Time","actualDelivery","deliveryArrivalTime","deliveryDepartureDate","deliveryDepartureTime",true)}
     <div className="cw-tracking-stop-detail">
      {field("deliverySignedBy","Signed By (POD)","text")}
      {field("carrierDeliveryWeight","Carrier Delivery Weight (lbs)","number")}
      {field("carrierDeliveryPieces","Pieces Delivered","number")}
     </div>
    </div>
    <p className="cw-muted">Times are local to the delivery location.</p>
   </section>
  </div>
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
