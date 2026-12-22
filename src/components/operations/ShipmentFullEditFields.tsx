import { countries } from "@/lib/countries";
import { normalizeCountry, type StopAddress } from "@/lib/stop-address";
import { shipmentAccessorialCatalog, shipmentAccessorialGroups, shipmentAccessorialColumns, type ShipmentAccessorial } from "@/lib/shipment-accessorials";
import { Panel } from "./RecordView";
import { StopContactInformation } from "./StopDetailPanels";
import type { StopDetails } from "@/lib/stop-details";
import type { StopKind } from "@/lib/stop-address";
export function StopFields({title,prefix,stop,details}:{title:string;prefix:StopKind;stop:StopAddress;details:StopDetails}) {
  const country=normalizeCountry(stop.country);
  return <Panel title={title} icon="stop"><div className="cw-reference-inputs cw-stop-inputs">
    {([["name","Company Name",150],["address","Address",250],["address2","Address 2",250],["city","City",100],["state","State / Province",100],["zip","ZIP / Postal Code",30]] as const).map(([key,label,max])=><label key={key} className={key==="name"?"cw-stop-wide":undefined}>{label}<input name={prefix+"_"+key} defaultValue={stop[key]||""} maxLength={max}/></label>)}
    <label>Country<select name={prefix+"_country"} defaultValue={country}><option value="">Select country</option>{country&&!countries.some(c=>c.value===country)&&<option value={country}>{country}</option>}{countries.map(c=><option key={c.value} value={c.value}>{c.value==="US"?"USA":c.label}</option>)}</select></label>
  </div><StopContactInformation kind={prefix} details={details} editing/></Panel>;
}
export function AccessorialFields({selected}:{selected:ShipmentAccessorial[]}) {
  const groups=shipmentAccessorialGroups();
  return <div className="cw-grid-three cw-accessorial-panels">{groups.map(group=><Panel key={group.title} title={group.title}><div className="cw-accessorial-columns">
    {shipmentAccessorialColumns(group.keys).map(column=><div className="cw-edit-accessorials" key={column[0]}>
      {column.map(k=><label key={k}><input type="checkbox" name="accessorial" value={k} defaultChecked={selected.includes(k)}/><span>{shipmentAccessorialCatalog[k].label}</span></label>)}
    </div>)}
  </div></Panel>)}</div>;
}
