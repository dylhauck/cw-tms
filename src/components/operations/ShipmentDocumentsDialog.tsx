"use client";
import {useId,useRef,useState,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {FileText,Upload,Download,X} from "lucide-react";
import {attachmentTypes,attachmentAccept,attachmentFileName,attachmentSize,MAX_ATTACHMENT_BYTES} from "@/lib/attachment-types";
type Doc={id:string;type:string;fileName:string;href:string;notes:string;size:number|null;uploadedAt:string;uploadedBy:string};
const dateFormat=new Intl.DateTimeFormat("en-US",{dateStyle:"short",timeStyle:"short",timeZone:"America/Chicago"});
export default function ShipmentDocumentsDialog({id,number,documents,readOnly=false}:{id:string;number:string;documents:Doc[];readOnly?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),heading=useId(),router=useRouter(),formRef=useRef<HTMLFormElement>(null);
 const [pending,setPending]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(pending||readOnly)return;
  const data=new FormData(event.currentTarget),file=data.get("file");
  setError("");setSuccess("");
  if(!(file instanceof File)||!file.size||file.size>MAX_ATTACHMENT_BYTES||!attachmentFileName(file.name)){setError("Choose a supported file of 3 MB or less.");return;}
  setPending(true);
  try{
   const response=await fetch("/api/shipments/"+encodeURIComponent(id)+"/documents",{method:"POST",body:data});
   if(response.status===413)throw new Error("Files must be 3 MB or smaller.");
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"Upload failed.");
   formRef.current?.reset();setSuccess("Document uploaded.");router.refresh();
  }catch(err){setError(err instanceof Error?err.message:"Upload failed.");}finally{setPending(false);}
 }
 return <>
  <button type="button" className="cw-workspace-activity-button" aria-haspopup="dialog" onClick={()=>{setError("");setSuccess("");if(ref.current&&!ref.current.open)ref.current.showModal();}}>Documents</button>
  <dialog ref={ref} aria-labelledby={heading} className="cw-record-activity-dialog cw-shipment-documents-dialog" onClick={event=>{if(event.target===event.currentTarget&&!pending)ref.current?.close();}} onCancel={event=>{if(pending)event.preventDefault();}}>
   <div className="cw-record-activity-content">
    <header className="cw-record-activity-header"><div><h2 id={heading}><FileText size={20} aria-hidden="true"/>Documents — {number}</h2><p>Manage attachments for this shipment.</p></div><button type="button" className="cw-secondary cw-record-activity-close" aria-label="Close documents" disabled={pending} onClick={()=>ref.current?.close()}><X size={18}/></button></header>
    {!readOnly?<form ref={formRef} onSubmit={submit} className="cw-tracking-stop cw-tracking-fields">
     <label>Attachment Type<select name="type" defaultValue="Document" disabled={pending}>{attachmentTypes.map(type=><option key={type}>{type}</option>)}</select></label>
     <label>Choose File<input name="file" type="file" accept={attachmentAccept} required disabled={pending}/></label>
     <label className="cw-tracking-wide">Notes (optional)<input name="notes" maxLength={1000} disabled={pending}/></label>
     <div className="cw-tracking-wide cw-document-upload-actions"><button type="submit" className="cw-primary" disabled={pending}><Upload size={15} aria-hidden="true"/>{pending?"Uploading...":"Upload Document"}</button><span className="cw-muted">PDF, images, Word, Excel and text · 3 MB maximum</span></div>
     {error&&<p className="cw-alert cw-tracking-wide" role="alert">{error}</p>}{success&&<p className="cw-tracking-wide cw-document-success" role="status">{success}</p>}
    </form>:<p className="cw-muted">Read only. Document upload is not available while editing or without permission.</p>}
    <section className="cw-tracking-history"><h3>Attached Documents ({documents.length})</h3>
     {documents.length?<div className="cw-record-activity-scroll"><table className="cw-table cw-record-activity-table"><thead><tr><th>Type</th><th>File Name</th><th>Uploaded</th><th>Uploaded By</th><th>Notes</th><th>File</th></tr></thead><tbody>{documents.map(doc=><tr key={doc.id}><td>{doc.type}</td><td>{doc.fileName}{doc.size!==null&&<div className="cw-muted">{attachmentSize(doc.size)}</div>}</td><td>{dateFormat.format(new Date(doc.uploadedAt))} CT</td><td>{doc.uploadedBy}</td><td>{doc.notes||"—"}</td><td>{doc.href?<a className="cw-secondary" href={doc.href} target={doc.href.startsWith("http")?"_blank":undefined} rel="noreferrer"><Download size={14} aria-hidden="true"/>Download</a>:"Unavailable"}</td></tr>)}</tbody></table></div>:<p className="cw-muted">No documents attached to this shipment.</p>}
    </section>
    <footer className="cw-record-activity-footer"><button type="button" className="cw-secondary" disabled={pending} onClick={()=>ref.current?.close()}>Close</button></footer>
   </div>
  </dialog>
 </>;
}
