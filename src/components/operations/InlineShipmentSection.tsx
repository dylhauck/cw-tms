"use client";
import {useState,useTransition,type ReactNode,type FormEvent} from "react";
import {Pencil} from "lucide-react";
import {Panel} from "./RecordView";
export function InlineShipmentSection({title,freight,version,saveAction,view,fields}:{title:string;freight?:boolean;version:string;saveAction?:(form:FormData)=>Promise<void>;view:ReactNode;fields:ReactNode}){
 const [editing,setEditing]=useState(false),[pending,startTransition]=useTransition(),[error,setError]=useState("");
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=new FormData(e.currentTarget);setError("");startTransition(async()=>{try{await saveAction?.(form);setEditing(false);}catch{setError("Unable to save. Check your entries or reload the shipment.");}});}
 return <Panel title={title} icon={freight?"freight":undefined} action={saveAction?<button type="button" className="cw-customer-edit cw-reference-pencil" aria-label={(editing?"Cancel editing ":"Edit ")+title} aria-expanded={editing} disabled={pending} onClick={()=>{setError("");setEditing(v=>!v);}}><Pencil size={15}/></button>:undefined}>{editing?<form className="cw-reference-inline-form" onSubmit={submit}><input type="hidden" name="version" value={version}/><fieldset disabled={pending}>{fields}{error&&<p className="cw-alert" role="alert">{error}</p>}<div className="cw-reference-inline-actions"><button type="button" className="cw-secondary" onClick={()=>setEditing(false)}>Cancel</button><button type="submit" className="cw-primary">{pending?"Saving...":"Save"}</button></div></fieldset></form>:view}</Panel>;
}
