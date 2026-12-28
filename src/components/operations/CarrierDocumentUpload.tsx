"use client";
import {useState,useRef,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import {attachmentTypes,attachmentAccept,attachmentFileName,MAX_ATTACHMENT_BYTES} from "@/lib/attachment-types";
export default function CarrierDocumentUpload({carrierId}:{carrierId:string}){
 const router=useRouter(),formRef=useRef<HTMLFormElement>(null);
 const [pending,setPending]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(pending)return;
  const data=new FormData(e.currentTarget),file=data.get("file");
  setError("");setSuccess("");
  if(!(file instanceof File)||!file.size||file.size>MAX_ATTACHMENT_BYTES||!attachmentFileName(file.name)){setError("Choose a supported file of 3 MB or less.");return;}
  setPending(true);
  try{
   const response=await fetch("/api/carriers/"+encodeURIComponent(carrierId)+"/documents",{method:"POST",body:data});
   if(response.status===413)throw new Error("Files must be 3 MB or smaller.");
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||"Upload failed.");
   formRef.current?.reset();setSuccess("Document uploaded.");router.refresh();
  }catch(err){setError(err instanceof Error?err.message:"Upload failed.");}finally{setPending(false);}
 }
 const input="w-full min-w-0 rounded-lg border border-[#D8DCD8] bg-white px-3 py-2 text-sm font-normal";
 return <form ref={formRef} onSubmit={submit} className="mb-4 rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] p-4">
  <fieldset disabled={pending} className="grid gap-3 md:grid-cols-2">
   <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Attachment Type<select name="type" defaultValue="Document" className={input}>{attachmentTypes.map(t=><option key={t}>{t}</option>)}</select></label>
   <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Choose File<input name="file" type="file" accept={attachmentAccept} required className={input}/></label>
   <label className="grid gap-1.5 text-sm font-semibold md:col-span-2">Notes (optional)<input name="notes" maxLength={1000} className={input}/></label>
   <div className="flex flex-wrap items-center gap-3 md:col-span-2"><button type="submit" className="cw-primary" disabled={pending}>{pending?"Uploading...":"Upload Document"}</button><span className="text-xs text-[#5F6B66]">PDF, images, Word, Excel and text files · 3 MB maximum per file</span></div>
  </fieldset>
  {error&&<p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
  {success&&<p className="mt-2 text-sm text-[#0F6B31]" role="status">{success}</p>}
 </form>;
}
