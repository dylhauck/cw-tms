import { countries } from "@/lib/countries";
import { normalizeCountry, type StopAddress } from "@/lib/stop-address";
import { accessorials, type Accessorial } from "@/lib/rating/types";
import { Panel } from "./RecordView";
export function StopFields({title,prefix,stop}:{title:string;prefix:string;stop:StopAddress}) {
  const country=normalizeCountry(stop.country);
  return <Panel title={title} icon="stop"><div className="cw-reference-inputs cw-stop-inputs">
    {([["name","Company Name",150],["address","Address",250],["address2","Address 2",250],["city","City",100],["state","State / Province",100],["zip","ZIP / Postal Code",30]] as const).map(([key,label,max])=><label key={key} className={key==="name"?"cw-stop-wide":undefined}>{label}<input name={prefix+"_"+key} defaultValue={stop[key]||""} maxLength={max}/></label>)}
    <label>Country<select name={prefix+"_country"} defaultValue={country}><option value="">Select country</option>{country&&!countries.some(c=>c.value===country)&&<option value={country}>{country}</option>}{countries.map(c=><option key={c.value} value={c.value}>{c.value==="US"?"USA":c.label}</option>)}</select></label>
  </div></Panel>;
}
export function AccessorialFields({selected}:{selected:Accessorial[]}) {
  const keys=Object.keys(accessorials) as Accessorial[];
  const groups=[{title:"Pickup Accessorials",keys:keys.filter(k=>k.endsWith("Pickup"))},{title:"Shipment Accessorials",keys:keys.filter(k=>!k.endsWith("Pickup")&&!k.endsWith("Delivery")&&k!=="arrivalNotification")},{title:"Delivery Accessorials",keys:keys.filter(k=>k.endsWith("Delivery")||k==="arrivalNotification")}];
  return <div className="cw-grid-three">{groups.map(group=><Panel key={group.title} title={group.title}><div className="cw-edit-accessorials">{group.keys.map(k=><label key={k}><input type="checkbox" name="accessorial" value={k} defaultChecked={selected.includes(k)}/>{accessorials[k]}</label>)}</div></Panel>)}</div>;
}
