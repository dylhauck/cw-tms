"use client";
import {useState} from "react";
import {hazmatFields,packingGroups,type CommodityHazmat} from "@/lib/commodity-hazmat";

export default function CommodityHazmatFields({initial=null}:{initial?:CommodityHazmat|null}) {
  const [enabled,setEnabled]=useState(initial!==null);
  const [values,setValues]=useState<CommodityHazmat>(initial??{unNumber:"",hazardClass:"",packingGroup:"",emergencyContactCompany:"",emergencyContactNumber:""});
  const inputClass="w-full rounded-xl border border-[#D8DCD8] bg-white px-4 py-3 font-normal";
  return <fieldset className="grid gap-4 rounded-xl border border-[#D8DCD8] p-4">
    <legend className="px-2 text-lg font-bold">Hazardous Materials (Hazmat)</legend>
    <input type="hidden" name="hazmatFieldsPresent" value="1"/>
    <label className="flex items-center gap-2 text-sm font-semibold">
      <input type="checkbox" name="hazmat" checked={enabled} onChange={e=>setEnabled(e.target.checked)} className="h-4 w-4 accent-[#0F6B31]"/>
      Hazmat Commodity
    </label>
    {enabled&&<div className="grid gap-4 md:grid-cols-3">{hazmatFields.map(({key,label,placeholder})=><label key={key} className="grid gap-2 text-sm font-semibold">
      {label}
      {key==="packingGroup"?<select name={key} required value={values[key]} onChange={e=>setValues(old=>({...old,[key]:e.target.value}))} className={inputClass}>
        <option value="">Select packing group</option>
        {packingGroups.map(group=><option key={group} value={group}>{group==="N/A"?"Not Applicable":group}</option>)}
      </select>:<input name={key} type={key==="emergencyContactNumber"?"tel":"text"} required maxLength={250} value={values[key]} onChange={e=>setValues(old=>({...old,[key]:e.target.value}))} placeholder={placeholder} className={inputClass}/>}
    </label>)}</div>}
  </fieldset>;
}
