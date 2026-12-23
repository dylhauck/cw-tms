"use client";

import { useId, useRef, useState } from "react";
import type { FilterOption } from "@/lib/record-search-filters";

type Props = {
  name: string;
  label: string;
  placeholder: string;
  options: FilterOption[];
  selected: string[];
  multiple?: boolean;
};

export default function SearchableFilterField({name,label,placeholder,options,selected,multiple=false}:Props) {
  const id=useId();
  const inputRef=useRef<HTMLInputElement>(null);
  const [values,setValues]=useState(selected);
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const allOptions=multiple?options:[{value:"",label:placeholder},...options];
  const summary=values.length===0?placeholder:values.length===1?(allOptions.find(option=>option.value===values[0])?.label??values[0]):values.length+" selected";
  const normalized=query.trim().toLowerCase();
  const matches=allOptions.filter(option=>option.label.toLowerCase().includes(normalized));
  function close() {
    setOpen(false);
    setQuery("");
  }
  function choose(value:string) {
    if(multiple) {
      setValues(previous=>previous.includes(value)?previous.filter(item=>item!==value):[...previous,value]);
      setQuery("");
      inputRef.current?.focus();
    } else {
      setValues(value?[value]:[]);
      close();
    }
  }
  function commitTypedMatch() {
    if(!multiple&&normalized) {
      const exact=matches.filter(option=>option.label.toLowerCase()===normalized);
      const match=exact.length===1?exact[0]:matches.length===1?matches[0]:undefined;
      if(match) setValues(match.value?[match.value]:[]);
    }
    close();
  }
  return <div className="cw-search-field">
    <label htmlFor={id}>{label}</label>
    <div className="cw-search-combobox" onBlur={event=>{
      if(!event.currentTarget.contains(event.relatedTarget as Node|null)) commitTypedMatch();
    }}>
      {(multiple?values:[values[0]??""]).map(value=><input key={value} type="hidden" name={name} value={value}/>)}
      <div className="cw-search-combobox-control">
        <input ref={inputRef} id={id} type="text" autoComplete="off" role="combobox" aria-expanded={open} aria-controls={id+"-options"} aria-autocomplete="list"
          value={open?query:values.length?summary:""} placeholder={summary}
          onFocus={()=>setOpen(true)}
          onClick={()=>setOpen(true)}
          onChange={event=>{setQuery(event.target.value);setOpen(true);}}
          onKeyDown={event=>{
            if(event.key==="Escape") {event.preventDefault();close();}
            if(event.key==="ArrowDown") {
              event.preventDefault();
              if(!open) setOpen(true);
              else document.getElementById(id+"-options")?.querySelector<HTMLButtonElement>("button")?.focus();
            }
            if(event.key==="Enter"&&open) {
              event.preventDefault();
              const exact=matches.find(option=>option.label.toLowerCase()===normalized);
              const first=exact??matches[0];
              if(first) choose(first.value);
            }
          }}/>
        <button type="button" className="cw-search-combobox-toggle" aria-label={(open?"Close ":"Open ")+label+" options"} aria-expanded={open} onMouseDown={event=>event.preventDefault()} onClick={()=>{if(open)close();else{setOpen(true);inputRef.current?.focus();}}}>▾</button>
      </div>
      {open&&<div id={id+"-options"} className="cw-search-alert-options cw-search-combobox-options" role="listbox" aria-label={label} aria-multiselectable={multiple||undefined}
        onKeyDown={event=>{
          if(event.key==="Escape"){event.preventDefault();inputRef.current?.focus();close();}
          if(event.key==="ArrowDown"||event.key==="ArrowUp"){
            event.preventDefault();
            const buttons=Array.from(event.currentTarget.querySelectorAll("button"));
            const index=buttons.indexOf(document.activeElement as HTMLButtonElement);
            const next=index+(event.key==="ArrowDown"?1:-1);
            if(next<0) inputRef.current?.focus();
            else buttons[next]?.focus();
          }
        }}>
        {multiple&&<p>Match any selected option. Clear all selections to show all.</p>}
        {matches.length===0&&<p>No matching options</p>}
        {matches.map(option=>{
          const checked=multiple?values.includes(option.value):(values[0]??"")===option.value;
          return <button key={option.value} type="button" role="option" aria-selected={checked}
            className="cw-search-combobox-option" onMouseDown={event=>event.preventDefault()} onClick={()=>{if(!multiple)inputRef.current?.focus();choose(option.value);}}>
            {multiple&&<span aria-hidden="true" className="cw-search-combobox-check">{checked?"✓":""}</span>}
            {option.label}{!multiple&&checked&&<span aria-hidden="true" className="cw-search-combobox-selected">✓</span>}
          </button>;
        })}
      </div>}
    </div>
  </div>;
}
