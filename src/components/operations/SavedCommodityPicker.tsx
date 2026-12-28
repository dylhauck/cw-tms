"use client";
import {useId,useState} from "react";
import type {CatalogCommodity} from "@/lib/commodity-hazmat";
export default function SavedCommodityPicker({name,value,items,onChange,onSelect,multiline=false}:{name?:string;value:string;items:CatalogCommodity[];onChange:(value:string)=>void;onSelect:(item:CatalogCommodity)=>void;multiline?:boolean}){
 const id=useId(),[open,setOpen]=useState(false);
 const terms=value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 const matches=items.filter(item=>terms.every(term=>[item.name,item.description,item.nmfc].filter(Boolean).join(" ").toLowerCase().includes(term)));
 return <div className="cw-location-picker" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setOpen(false);}}>
  {multiline?<textarea name={name} value={value} placeholder="Commodity description (type to search)" aria-label="Commodity description" autoComplete="off" aria-expanded={open&&matches.length>0} aria-controls={id} className="w-full rounded-xl border border-[#D8DCD8] bg-white px-4 py-3" onFocus={()=>setOpen(true)} onChange={e=>{onChange(e.target.value);setOpen(true);}} onKeyDown={e=>{if(e.key==="Escape")setOpen(false);if(e.key==="Enter"&&open&&matches.length&&!e.shiftKey){e.preventDefault();onSelect(matches[0]);setOpen(false);}}} rows={2} maxLength={2000}/>:<input name={name} value={value} placeholder="Commodity description (type to search)" aria-label="Commodity description" autoComplete="off" aria-expanded={open&&matches.length>0} aria-controls={id} className="w-full rounded-xl border border-[#D8DCD8] bg-white px-4 py-3" onFocus={()=>setOpen(true)} onChange={e=>{onChange(e.target.value);setOpen(true);}} onKeyDown={e=>{if(e.key==="Escape")setOpen(false);if(e.key==="Enter"&&open&&matches.length&&!e.shiftKey){e.preventDefault();onSelect(matches[0]);setOpen(false);}}} maxLength={2000}/>} 
  {open&&matches.length>0&&<div id={id} className="cw-location-picker-options" aria-label="Matching saved commodities">{matches.map(item=><button type="button" key={item.id} onClick={()=>{onSelect(item);setOpen(false);}}><strong>{item.description||item.name}{item.hazmat?" · Hazmat":""}</strong><span>{[item.nmfc&&"NMFC "+item.nmfc,item.freightClass&&"Class "+item.freightClass,item.hazmat?.unNumber].filter(Boolean).join(" · ")}</span></button>)}</div>}
 </div>;
}
