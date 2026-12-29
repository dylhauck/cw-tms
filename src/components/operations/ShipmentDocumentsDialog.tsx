"use client";
import {useEffect,useId,useRef,useState,type FormEvent,type KeyboardEvent} from "react";
import {useRouter} from "next/navigation";
import {FileText,Upload,Download,X,ChevronDown,Check,Paperclip} from "lucide-react";
import {attachmentTypes,attachmentAccept,attachmentFileName,attachmentSize,MAX_ATTACHMENT_BYTES,type AttachmentType} from "@/lib/attachment-types";
import {generatedShipmentDocuments,type GeneratedDocumentKind} from "@/lib/generated-document-types";
type Doc={id:string;type:string;fileName:string;href:string;notes:string;size:number|null;uploadedAt:string;uploadedBy:string};
const dateFormat=new Intl.DateTimeFormat("en-US",{dateStyle:"short",timeStyle:"short",timeZone:"America/Chicago"});
export default function ShipmentDocumentsDialog({id,number,documents,readOnly=false}:{id:string;number:string;documents:Doc[];readOnly?:boolean}){
 const ref=useRef<HTMLDialogElement>(null),heading=useId(),router=useRouter(),formRef=useRef<HTMLFormElement>(null);
 const [downloading,setDownloading]=useState<GeneratedDocumentKind|null>(null),[downloadError,setDownloadError]=useState("");
 const [pending,setPending]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const [attachmentType,setAttachmentType]=useState<AttachmentType>("Document"),[typeOpen,setTypeOpen]=useState(false),[fileName,setFileName]=useState("");
 const typeId=useId(),typeMenu=useRef<HTMLDivElement>(null),typeButton=useRef<HTMLButtonElement>(null),fileInput=useRef<HTMLInputElement>(null);
 useEffect(()=>{
  if(!typeOpen)return;
  const list=typeMenu.current?.querySelector('[role="listbox"]');
  list?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!typeMenu.current?.contains(event.target))setTypeOpen(false);};
  document.addEventListener("pointerdown",outside);
  return ()=>document.removeEventListener("pointerdown",outside);
 },[typeOpen]);
 function selectType(value:AttachmentType){setAttachmentType(value);setTypeOpen(false);typeButton.current?.focus();}
 function typeKeys(event:KeyboardEvent<HTMLDivElement>){
  if(!typeOpen)return;
  if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setTypeOpen(false);typeButton.current?.focus();return;}
  if(!["ArrowDown","ArrowUp","Home","End"].includes(event.key))return;
  event.preventDefault();
  const options=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'));
  const index=options.indexOf(document.activeElement as HTMLButtonElement);
  const next=event.key==="Home"?0:event.key==="End"?options.length-1:event.key==="ArrowDown"?Math.min(index+1,options.length-1):Math.max(index-1,0);
  options[next]?.focus();
 }
 async function downloadDocument(kind:GeneratedDocumentKind){
  if(downloading)return;
  setDownloading(kind);setDownloadError("");
  try{
   const response=await fetch("/api/shipments/"+encodeURIComponent(id)+"/generated-documents/"+kind);
   if(!response.ok){const result=await response.json();throw new Error(result.error||"Unable to download document.");}
   const blob=await response.blob(),url=URL.createObjectURL(blob),anchor=document.createElement("a");
   anchor.href=url;anchor.download=number.replace(/[^a-zA-Z0-9_-]/g,"_")+"-"+kind+".pdf";anchor.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(error){setDownloadError(error instanceof Error?error.message:"Unable to download document.");}finally{setDownloading(null);}
 }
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
   formRef.current?.reset();setAttachmentType("Document");setFileName("");setTypeOpen(false);setSuccess("Document uploaded.");router.refresh();
  }catch(err){setError(err instanceof Error?err.message:"Upload failed.");}finally{setPending(false);}
 }
 return <>
  <button type="button" className="cw-workspace-activity-button" aria-haspopup="dialog" onClick={()=>{setError("");setSuccess("");if(ref.current&&!ref.current.open)ref.current.showModal();}}>Documents</button>
  <dialog ref={ref} aria-labelledby={heading} className="cw-record-activity-dialog cw-shipment-documents-dialog" onClick={event=>{if(event.target===event.currentTarget&&!pending)ref.current?.close();}} onClose={()=>setTypeOpen(false)} onCancel={event=>{if(pending)event.preventDefault();}}>
   <div className="cw-record-activity-content">
    <header className="cw-record-activity-header"><div><h2 id={heading}><FileText size={20} aria-hidden="true"/>Documents — {number}</h2><p>Download shipment paperwork or manage existing attachments.</p></div><button type="button" className="cw-secondary cw-record-activity-close" aria-label="Close documents" disabled={pending} onClick={()=>ref.current?.close()}><X size={18}/></button></header>
    <section className="cw-generated-documents">
     <h3>Downloadable Documents</h3>
     <p className="cw-muted">PDFs generated from saved shipment information. Review before sending.</p>
     <div className="cw-generated-document-grid">{generatedShipmentDocuments.map(doc=><div key={doc.id} className="cw-generated-document-card">
      <div><h4><FileText size={16} aria-hidden="true"/>{doc.title}</h4><p>{doc.description}</p></div>
      <button type="button" className="cw-secondary" disabled={!!downloading} onClick={()=>downloadDocument(doc.id)}><Download size={14} aria-hidden="true"/>{downloading===doc.id?"Generating…":"Download PDF"}</button>
     </div>)}</div>
     {downloadError&&<p className="cw-alert" role="alert">{downloadError}</p>}
    </section>
    <h3 className="cw-attachment-heading">Upload Documents</h3>
    {!readOnly?<form ref={formRef} onSubmit={submit} className="cw-tracking-stop cw-tracking-fields">
     <div className="cw-attachment-field">
      <span id={typeId+"-label"} className="cw-attachment-label">Attachment Type</span>
      <div className="cw-attachment-select" ref={typeMenu} onKeyDown={typeKeys} onBlur={event=>{if(event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget as Node))setTypeOpen(false);}}>
       <input type="hidden" name="type" value={attachmentType}/>
       <button ref={typeButton} type="button" className="cw-attachment-control" aria-labelledby={typeId+"-label "+typeId+"-value"} aria-haspopup="listbox" aria-expanded={typeOpen} aria-controls={typeOpen?typeId+"-options":undefined} disabled={pending} onClick={()=>setTypeOpen(v=>!v)} onKeyDown={event=>{if(!typeOpen&&(event.key==="ArrowDown"||event.key==="ArrowUp")){event.preventDefault();setTypeOpen(true);}}}><span id={typeId+"-value"}>{attachmentType}</span><ChevronDown size={15} aria-hidden="true"/></button>
       {typeOpen&&<div id={typeId+"-options"} className="cw-attachment-options" role="listbox" aria-labelledby={typeId+"-label"}>{attachmentTypes.map(type=><button key={type} type="button" role="option" aria-selected={type===attachmentType} onClick={()=>selectType(type)}>{type}{type===attachmentType&&<Check size={14} aria-hidden="true"/>}</button>)}</div>}
      </div>
     </div>
     <div className="cw-attachment-field">
      <span className="cw-attachment-label">Choose File</span>
      <input ref={fileInput} name="file" type="file" accept={attachmentAccept} disabled={pending} hidden onChange={event=>setFileName(event.currentTarget.files?.[0]?.name??"")}/>
      <div className="cw-attachment-file"><button type="button" className="cw-secondary cw-attachment-file-button" disabled={pending} onClick={()=>fileInput.current?.click()}><Paperclip size={15} aria-hidden="true"/>Choose File</button><span className="cw-attachment-filename" aria-live="polite" title={fileName||undefined}>{fileName}</span></div>
     </div>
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
