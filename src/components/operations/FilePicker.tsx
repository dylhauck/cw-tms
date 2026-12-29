"use client";
import {useEffect,useId,useRef,useState} from "react";
import {Paperclip} from "lucide-react";

/** All upload forms use a real file input for FormData, but display only
 * the CW button and the selected filename. The parent validates the file. */
export default function FilePicker({label="Choose File",name="file",accept,disabled=false}:{label?:string;name?:string;accept?:string;disabled?:boolean}){
 const input=useRef<HTMLInputElement>(null),labelId=useId(),buttonId=useId();
 const [fileName,setFileName]=useState("");
 useEffect(()=>{
  const form=input.current?.form;
  const reset=()=>setFileName("");
  form?.addEventListener("reset",reset);
  return ()=>form?.removeEventListener("reset",reset);
 },[]);
 return <div className="cw-attachment-field">
  <span id={labelId} className="cw-attachment-label">{label}</span>
  <input ref={input} name={name} type="file" accept={accept} disabled={disabled} hidden onChange={event=>setFileName(event.currentTarget.files?.[0]?.name??"")}/>
  <div className="cw-attachment-file">
   <button id={buttonId} type="button" className="cw-secondary cw-attachment-file-button" aria-labelledby={labelId+" "+buttonId} disabled={disabled} onClick={()=>input.current?.click()}><Paperclip size={15} aria-hidden="true"/>Choose File</button>
   <span className="cw-attachment-filename" aria-live="polite" title={fileName||undefined}>{fileName}</span>
  </div>
 </div>;
}
