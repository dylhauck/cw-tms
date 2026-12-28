"use client";
import {useId,useState} from "react";
import {locationRoles,type LocationRole} from "@/lib/location-defaults";
type Location={locationRole?:string;id:string;nickname:string|null;companyName:string|null;address:string;city:string;state:string;zip:string};
export default function SavedLocationPicker({name,value,placeholder,locations,onChange,onSelect}:{name:string;value:string;placeholder:string;locations:Location[];onChange:(value:string)=>void;onSelect:(id:string)=>void}){
 const id=useId();
 const [open,setOpen]=useState(false);
 const query=value.trim().toLowerCase();
 const matches=locations.filter(location=>[location.nickname,location.companyName,location.address,location.city,location.state,location.zip].filter(Boolean).join(" ").toLowerCase().includes(query));
 return <div className="cw-location-picker" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setOpen(false);}}>
  <input name={name} value={value} aria-label={placeholder} aria-expanded={open&&matches.length>0} aria-controls={id} autoComplete="off" placeholder={placeholder} className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3" onFocus={()=>setOpen(true)} onChange={e=>{onChange(e.target.value);setOpen(true);}} onKeyDown={e=>{if(e.key==="Escape")setOpen(false);if(e.key==="Enter"&&open&&matches.length){e.preventDefault();onSelect(matches[0].id);setOpen(false);}}}/>
  {open&&matches.length>0&&<div id={id} className="cw-location-picker-options" aria-label="Matching saved locations">{matches.map(location=><button type="button" key={location.id} onClick={()=>{onSelect(location.id);setOpen(false);}}><strong>{location.companyName||location.nickname||location.address} · {locationRoles[location.locationRole as LocationRole]||"Both"}</strong><span>{[location.nickname,location.address,location.city,location.state,location.zip].filter(Boolean).join(" · ")}</span></button>)}</div>}
 </div>;
}
