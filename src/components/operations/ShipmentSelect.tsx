"use client";

import {useEffect,useId,useRef,useState,type KeyboardEvent} from "react";
import {Check,ChevronDown} from "lucide-react";

type Option={value:string;label:string};
type Props={name?:string;label:string;options:Option[];value?:string;defaultValue?:string;required?:boolean;className?:string;onValueChange?:(value:string)=>void};

/** The native select remains the form control for validation, FormData and
 * bubbling change events. Only the visible menu is custom styled. */
export default function ShipmentSelect({name,label,options,value,defaultValue="",required=false,className="",onValueChange}:Props){
 const id=useId(),root=useRef<HTMLDivElement>(null),control=useRef<HTMLButtonElement>(null),native=useRef<HTMLSelectElement>(null),menu=useRef<HTMLDivElement>(null);
 const [local,setLocal]=useState(defaultValue),[open,setOpen]=useState(false),[above,setAbove]=useState(false),[invalid,setInvalid]=useState(false);
 const [maxHeight,setMaxHeight]=useState(260);
 const requested=value??local;
 const selected=options.find(option=>option.value===requested)??options[0];
 const current=selected?.value??"";
 function show(){
  const rect=control.current?.getBoundingClientRect();
  if(rect){const below=window.innerHeight-rect.bottom-12,top=rect.top-12;const up=below<260&&top>below;setAbove(up);setMaxHeight(Math.max(80,Math.min(260,up?top:below)));}
  setOpen(true);
 }
 function close(focus=false){setOpen(false);if(focus)control.current?.focus();}
 useEffect(()=>{
  if(!open)return;
  const active=menu.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')??menu.current?.querySelector<HTMLButtonElement>("button");
  active?.focus({preventScroll:true});active?.scrollIntoView({block:"nearest"});
  const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!root.current?.contains(event.target))setOpen(false);};
  document.addEventListener("pointerdown",outside);
  return()=>document.removeEventListener("pointerdown",outside);
 },[open]);
 function choose(next:string){
  if(native.current&&next!==current){
   native.current.value=next;
   native.current.dispatchEvent(new Event("change",{bubbles:true}));
  }
  close(true);
 }
 function keys(event:KeyboardEvent<HTMLDivElement>){
  if(!open)return;
  if(event.key==="Escape"){event.preventDefault();event.stopPropagation();close(true);return;}
  const buttons=Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('[role="option"]')??[]);
  const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
  if(["ArrowDown","ArrowUp","Home","End"].includes(event.key)){
   event.preventDefault();
   const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:event.key==="ArrowDown"?Math.min(index+1,buttons.length-1):Math.max(index-1,0);
   buttons[next]?.focus();return;
  }
  if(event.key.length===1&&event.key!==" "&&!event.ctrlKey&&!event.metaKey&&!event.altKey){
   const ordered=[...buttons.slice(index+1),...buttons.slice(0,index+1)];
   const match=ordered.find(button=>button.textContent?.trim().toLowerCase().startsWith(event.key.toLowerCase()));
   if(match){event.preventDefault();match.focus();}
  }
 }
 return <div ref={root} className={"cw-shipment-select "+className} onKeyDown={keys} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setOpen(false);}}>
  <button type="button" ref={control} className="cw-shipment-select-control" aria-label={label+": "+(selected?.label??"Select")} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} aria-invalid={invalid&&!current||undefined} aria-describedby={invalid&&!current?id+"-error":undefined} onClick={()=>open?close(true):show()} onKeyDown={event=>{if(!open&&(event.key==="ArrowDown"||event.key==="ArrowUp")){event.preventDefault();show();}}}>
   <span>{selected?.label??"Select"}</span><ChevronDown size={15} aria-hidden="true"/>
  </button>
  <select ref={native} className="cw-shipment-select-native" name={name} value={current} required={required} tabIndex={-1} aria-hidden="true" onChange={event=>{const next=event.target.value;setLocal(next);setInvalid(false);onValueChange?.(next);}} onInvalid={event=>{event.preventDefault();setInvalid(true);control.current?.focus();}}>
   {options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
  </select>
  {open&&<div ref={menu} id={id} className={"cw-attachment-options cw-shipment-select-options"+(above?" is-above":"")} style={{maxHeight}} role="listbox" aria-label={label}>
   {options.map(option=><button key={option.value} type="button" role="option" tabIndex={-1} aria-selected={option.value===current} onClick={()=>choose(option.value)}><span>{option.label}</span>{option.value===current&&<Check size={14} aria-hidden="true"/>}</button>)}
  </div>}
  {invalid&&!current&&<p id={id+"-error"} className="cw-shipment-select-error" role="alert">Select {label.toLowerCase()}.</p>}
 </div>;
}
