"use client";
import {useId,useRef} from "react";
import {Clock,X} from "lucide-react";
import type {RecordActivityEntry} from "@/lib/record-activity";

const timestamp=new Intl.DateTimeFormat("en-US",{year:"numeric",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",second:"2-digit",timeZone:"America/Chicago",timeZoneName:"short"});
const actionLabel=(action:string)=>action.split("_").map(word=>word==="API"?"API":word.charAt(0)+word.slice(1).toLowerCase()).join(" ");

export default function RecordActivityDialog({number,entries}:{number:string;entries:RecordActivityEntry[]}){
 const dialog=useRef<HTMLDialogElement>(null);
 const headingId=useId();
 return <>
  <button type="button" className="cw-workspace-activity-button" aria-haspopup="dialog" onClick={()=>{if(dialog.current&&!dialog.current.open)dialog.current.showModal();}}>Activity Log</button>
  <dialog ref={dialog} aria-labelledby={headingId} className="cw-record-activity-dialog" onClick={event=>{if(event.target===event.currentTarget)dialog.current?.close();}}>
   <div className="cw-record-activity-content">
    <header className="cw-record-activity-header">
     <div><h2 id={headingId}><Clock size={20} aria-hidden="true"/>Activity Log — {number}</h2><p>{entries.length.toLocaleString("en-US")} recorded {entries.length===1?"event":"events"} · Newest first · Central time</p></div>
     <button type="button" className="cw-secondary cw-record-activity-close" aria-label="Close activity log" onClick={()=>dialog.current?.close()}><X size={18} aria-hidden="true"/></button>
    </header>
    {entries.length?<div className="cw-record-activity-scroll" tabIndex={0} aria-label="Activity history">
     <table className="cw-table cw-record-activity-table"><thead><tr><th scope="col">Date &amp; Time</th><th scope="col">Performed By</th><th scope="col">Action</th><th scope="col">Activity</th></tr></thead>
      <tbody>{entries.map(entry=><tr key={entry.id}><td><time dateTime={entry.occurredAt}>{timestamp.format(new Date(entry.occurredAt))}</time></td><td>{entry.actor}</td><td>{actionLabel(entry.action)}</td><td>{entry.message}</td></tr>)}</tbody>
     </table>
    </div>:<p className="cw-record-activity-empty">No activity has been recorded for this load yet.</p>}
    <footer className="cw-record-activity-footer"><button type="button" className="cw-secondary" onClick={()=>dialog.current?.close()}>Close</button></footer>
   </div>
  </dialog>
 </>;
}
