"use client";
import {useId,useRef,useState,useTransition} from "react";
import {useRouter} from "next/navigation";
import {Users,Bell,Search,Plus,X,Trash2,ChevronDown} from "lucide-react";

type Option={id:string;label:string};
export default function RecordSelectionDialog({number,category,selected,options,readOnly=false,readOnlyItems=[],changeAction}:{number:string;category:"assignment"|"alert";selected:Option[];options:Option[];readOnly?:boolean;readOnlyItems?:string[];changeAction:(operation:"add"|"remove",value:string)=>Promise<void>}){
 const ref=useRef<HTMLDialogElement>(null),heading=useId(),inputId=useId();
 const router=useRouter();
 const [browseAlerts,setBrowseAlerts]=useState(false);
 const optionsId=useId();
 const [query,setQuery]=useState(""),[error,setError]=useState(""),[pending,startTransition]=useTransition();
 const isAssignment=category==="assignment",title=isAssignment?"Staff Members":"Alerts",Icon=isAssignment?Users:Bell;
 const search=query.trim().toLowerCase();
 const automaticItems=readOnlyItems.filter(label=>!selected.some(item=>item.label.toLowerCase()===label.toLowerCase()));
 const browsing=!isAssignment&&browseAlerts;
 const matches=(search||browsing)?options.filter(option=>!selected.some(item=>item.id===option.id)&&option.label.toLowerCase().includes(search)&&!automaticItems.some(label=>label.toLowerCase()===option.label.toLowerCase())).sort((a,b)=>a.label.localeCompare(b.label)):[];
 const choices=browsing?matches:matches.slice(0,6);
 const showOptions=!!search||browsing;
 const alertLabels=[...new Set([...selected.map(item=>item.label),...automaticItems])];
 function change(operation:"add"|"remove",id:string){
  if(readOnly||pending)return;
  setError("");
  startTransition(async()=>{
   try{await changeAction(operation,id);setQuery("");router.refresh();}
   catch{setError("Unable to save this change. Refresh the record and try again.");}
  });
 }
 return <>
  <button type="button" className={isAssignment?"cw-workspace-activity-button":"cw-workspace-alert-strip"} aria-haspopup="dialog" onClick={()=>{setQuery("");setError("");setBrowseAlerts(false);if(ref.current&&!ref.current.open)ref.current.showModal();}}>
   {isAssignment?title:<><span className="cw-workspace-alert-label"><Bell size={16} aria-hidden="true"/>Alerts{!readOnly&&<Plus size={14} aria-hidden="true"/>}</span>{alertLabels.length?alertLabels.map(label=><span key={label} className="cw-workspace-alert-chip">{label}</span>):<span className="cw-muted">{readOnly?"No recorded alerts.":"Add an alert"}</span>}</>}
  </button>
  <dialog ref={ref} aria-labelledby={heading} className="cw-record-activity-dialog cw-record-selection-dialog" onClick={event=>{if(event.target===event.currentTarget&&!pending)ref.current?.close();}} onCancel={event=>{if(pending)event.preventDefault();}}>
   <div className="cw-record-activity-content">
    <header className="cw-record-activity-header"><div><h2 id={heading}><Icon size={20} aria-hidden="true"/>{title} — {number}</h2><p>{isAssignment?"Manage staff responsible for this load.":"Manage operational alerts for this load."}</p></div><button type="button" className="cw-secondary cw-record-activity-close" aria-label={"Close "+title} disabled={pending} onClick={()=>ref.current?.close()}><X size={18}/></button></header>
    {!readOnly?<div className="cw-record-selection-search">
     <label htmlFor={inputId}>{isAssignment?"Add staff member":"Add alert"}</label>
     <div className="cw-record-selection-input"><Search size={16} aria-hidden="true"/><input id={inputId} type="search" value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();if(choices.length===1)change("add",choices[0].id);}}} placeholder={isAssignment?"Type a name or Myself…":"Type an alert…"} disabled={pending} autoComplete="off"/>{!isAssignment&&<button type="button" className="cw-record-selection-browse" aria-label={browsing?"Collapse alert list":"Browse all available alerts"} aria-expanded={browsing} aria-controls={showOptions?optionsId:undefined} disabled={pending} onClick={()=>{if(!browsing)setQuery("");setBrowseAlerts(!browsing);}}><ChevronDown size={17} aria-hidden="true"/></button>}</div>
     {showOptions&&<div id={optionsId} className={"cw-record-selection-options"+(browsing?" cw-record-selection-browse-options":"")} aria-label={browsing?"Available alerts":"Matching "+title.toLowerCase()}>
      {choices.map(option=><button key={option.id} type="button" disabled={pending} onClick={()=>change("add",option.id)}><span>{option.label}</span><Plus size={15} aria-hidden="true"/></button>)}
      {!choices.length&&<p>No available matches.</p>}
      {matches.length>choices.length&&<p>Keep typing to narrow {matches.length} matches.</p>}
     </div>}
    </div>:<p className="cw-muted">Read only. Save or cancel any open shipment edits before changing selections.</p>}
    <section className="cw-record-selection-active"><h3>{isAssignment?"Assigned Staff Members":"Attached Alerts"} <span>{selected.length+automaticItems.length}</span></h3>
     {!selected.length&&!automaticItems.length&&<p className="cw-muted">{isAssignment?"No staff assigned.":"No recorded alerts."}</p>}
     {selected.map(item=><div className="cw-record-selection-row" key={item.id}><span><Icon size={15} aria-hidden="true"/>{item.label}</span>{!readOnly&&<button type="button" className="cw-record-selection-remove" aria-label={"Remove "+item.label} title={"Remove "+item.label} disabled={pending} onClick={()=>change("remove",item.id)}><Trash2 size={15}/></button>}</div>)}
     {automaticItems.map(item=><div className="cw-record-selection-row" key={item}><span><Icon size={15} aria-hidden="true"/>{item}</span><small>Automatic</small></div>)}
    </section>
    {error&&<p role="alert" className="cw-alert">{error}</p>}
    <footer className="cw-record-activity-footer"><span role="status">{pending?"Saving…":""}</span><button type="button" className="cw-secondary" disabled={pending} onClick={()=>ref.current?.close()}>Close</button></footer>
   </div>
  </dialog>
 </>;
}
