"use client";
import ShipmentSelect from "./ShipmentSelect";
import {hazmatFields,packingGroups,type CommodityHazmat} from "@/lib/commodity-hazmat";
const blank:CommodityHazmat={unNumber:"",hazardClass:"",packingGroup:"",emergencyContactCompany:"",emergencyContactNumber:""};
export default function FreightHazmatFields({value,onChange,named=false}:{value:CommodityHazmat|null;onChange:(v:CommodityHazmat|null)=>void;named?:boolean}){
 return <fieldset className="cw-stop-wide grid gap-3 rounded-lg border border-[#D8DCD8] p-3">
  <legend className="px-2 font-semibold">Hazardous Materials (Hazmat)</legend>
  {named&&<input type="hidden" name="hazmatFieldsPresent" value="1"/>}
  <label className="flex items-center gap-2"><input type="checkbox" name={named?"hazmat":undefined} checked={value!==null} onChange={e=>onChange(e.target.checked?{...blank}:null)} style={{width:16,height:16,accentColor:"#0F6B31"}}/> Hazmat Commodity</label>
  {value&&<div className="grid gap-3 md:grid-cols-3">{hazmatFields.map(({key,label,placeholder})=><label key={key} className="grid gap-1 text-sm">{label}
    {key==="packingGroup"?(named?<ShipmentSelect name={key} label={label} required value={value[key]} onValueChange={next=>onChange({...value,[key]:next})} options={[{value:"",label:"Select packing group"},...packingGroups.map(group=>({value:group,label:group==="N/A"?"Not Applicable":group}))]}/>:<select name={named?key:undefined} required value={value[key]} onChange={e=>onChange({...value,[key]:e.target.value})} className="rounded-lg border border-[#D8DCD8] bg-white px-3 py-2"><option value="">Select packing group</option>{packingGroups.map(group=><option key={group} value={group}>{group==="N/A"?"Not Applicable":group}</option>)}</select>):<input name={named?key:undefined} type={key==="emergencyContactNumber"?"tel":"text"} required maxLength={250} value={value[key]} onChange={e=>onChange({...value,[key]:e.target.value})} placeholder={placeholder} className="rounded-lg border border-[#D8DCD8] bg-white px-3 py-2"/>}
  </label>)}</div>}
 </fieldset>;
}
