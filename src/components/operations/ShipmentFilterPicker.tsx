"use client";

import { useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { FilterOption } from "@/lib/record-search-filters";

type Props = {name:string;label:string;placeholder:string;options:FilterOption[];selected:string[];multiple?:boolean};

/**
 * Real, named form controls are the source of truth. The search and summary
 * enhance native radio/checkbox selection rather than replacing it with hidden
 * inputs and a focus-driven popup. The GET form also works before hydration.
 */
export default function ShipmentFilterPicker({name,label,placeholder,options,selected,multiple=false}:Props){
  const id=useId();
  const details=useRef<HTMLDetailsElement>(null);
  const [values,setValues]=useState(selected);
  const [query,setQuery]=useState("");
  const choices=multiple?options:[{value:"",label:placeholder},...options.filter(option=>option.value!=="")];
  const search=query.trim().toLowerCase();
  const summary=values.length===0?placeholder:values.length===1?(choices.find(option=>option.value===values[0])?.label??values[0]):values.length+" selected";
  return <div className="cw-search-field">
    <span id={id+"-label"}>{label}</span>
    <details ref={details} className="cw-shipment-native-picker">
      <summary aria-labelledby={id+"-label "+id+"-value"}><span id={id+"-value"}>{summary}</span><ChevronDown size={13} aria-hidden="true"/></summary>
      <div className="cw-shipment-native-options">
        <input type="search" className="cw-shipment-picker-search" aria-label={"Search "+label+" options"} placeholder={"Search "+label.toLowerCase()+"..."} value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==="Enter")event.preventDefault();}}/>
        {multiple&&<p>Check any matching options. Uncheck all to remove this filter.</p>}
        <div className="cw-shipment-native-list" role="group" aria-labelledby={id+"-label"}>
          {choices.map(option=>{
            const matches=!search||option.label.toLowerCase().includes(search)||option.value.toLowerCase().includes(search);
            const checked=multiple?selected.includes(option.value):(selected[0]??"")===option.value;
            return <label key={option.value} style={matches?undefined:{display:"none"}}>
              <input type={multiple?"checkbox":"radio"} name={name} value={option.value} defaultChecked={checked} onChange={event=>{
                const isChecked=event.currentTarget.checked;
                if(multiple){setValues(old=>isChecked?[...new Set([...old,option.value])]:old.filter(value=>value!==option.value));}
                else if(isChecked){setValues(option.value?[option.value]:[]);setQuery("");if(details.current)details.current.open=false;}
              }}/>
              <span>{option.label}</span>
            </label>;
          })}
          {!choices.some(option=>!search||option.label.toLowerCase().includes(search)||option.value.toLowerCase().includes(search))&&<p>No matching options.</p>}
        </div>
      </div>
    </details>
  </div>;
}
