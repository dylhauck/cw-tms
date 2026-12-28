"use client";
import {useState,useRef,type FormEvent} from "react";
import {useRouter} from "next/navigation";
import type {ExcelKind} from "@/lib/customer-excel";
export default function CustomerExcelButtons({kind,customerId}:{kind:ExcelKind;customerId?:string}){
 const router=useRouter(),dialog=useRef<HTMLDialogElement>(null),form=useRef<HTMLFormElement>(null);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[errors,setErrors]=useState<string[]>([]),[failed,setFailed]=useState(false);
 const path="/api/customer-excel/"+kind,query=new URLSearchParams(customerId?{customerId}:{});
 const href=path+(query.size?"?"+query.toString():"");
 const template=path+"?"+new URLSearchParams({...Object.fromEntries(query),template:"1"}).toString();
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;
  const data=new FormData(event.currentTarget),file=data.get("file");setMessage("");setErrors([]);setFailed(false);
  if(!(file instanceof File)||!file.name.toLowerCase().endsWith(".xlsx")||file.size>2*1024*1024||!file.size){setFailed(true);setMessage("Choose an .xlsx file of 2 MB or less.");return;}
  setBusy(true);
  try{
   const response=await fetch(href,{method:"POST",body:data});
   const result=await response.json();
   if(!response.ok){setFailed(true);setMessage(result.error||"Import failed.");setErrors(Array.isArray(result.errors)?result.errors:[]);return;}
   setMessage("Import complete: "+result.added+" added, "+result.skipped+" matching records skipped.");form.current?.reset();router.refresh();
  }catch{setFailed(true);setMessage("Unable to complete import. Check the directory before retrying.");}finally{setBusy(false);}
 }
 return <div className="mb-4 flex flex-wrap justify-end gap-2">
  <button className="cw-secondary" type="button" onClick={()=>{setMessage("");setErrors([]);setFailed(false);dialog.current?.showModal();}}>Import Excel</button>
  <a href={href} className="cw-secondary">Export Excel</a>
  <dialog ref={dialog} aria-label="Import Excel" onCancel={e=>{if(busy)e.preventDefault();}} className="fixed inset-0 m-auto w-[92vw] max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#D8DCD8] bg-white p-6 shadow-xl backdrop:bg-black/40">
   <h2 className="text-xl font-bold text-[#0F6B31]">Import Excel</h2>
   <p className="mt-3 text-sm text-[#5F6B66]">Download the template, fill in the rows and upload your .xlsx file. Existing matching records are skipped, not overwritten. Maximum 250 rows and 2 MB per import.</p>
   <a className="cw-text-link my-4 inline-block" href={template}>Download Excel Template</a>
   <form ref={form} onSubmit={submit} className="grid gap-4">
    <label className="grid gap-2 text-sm font-semibold">Excel File<input type="file" name="file" accept=".xlsx" required disabled={busy} className="rounded-lg border border-[#D8DCD8] p-3"/></label>
    {message&&<p role={failed?"alert":"status"} className={failed?"text-red-700":"text-[#0F6B31]"}>{message}</p>}
    {errors.length>0&&<ul className="max-h-48 list-disc overflow-auto pl-5 text-sm text-red-700">{errors.map((error,i)=><li key={i}>{error}</li>)}</ul>}
    <div className="flex justify-end gap-3"><button type="button" disabled={busy} className="cw-secondary" onClick={()=>dialog.current?.close()}>Close</button><button type="submit" disabled={busy} className="cw-primary">{busy?"Importing...":"Import Records"}</button></div>
   </form>
  </dialog>
 </div>;
}
