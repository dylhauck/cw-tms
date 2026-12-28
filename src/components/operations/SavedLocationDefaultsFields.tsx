import {shipmentAccessorialGroups,shipmentAccessorialCatalog} from "@/lib/shipment-accessorials";
import {storedLocationAccessorials,storedLocationNotes} from "@/lib/location-defaults";
export default function SavedLocationDefaultsFields({location}:{location?:{openTime:string|null;closeTime:string|null;accessorials:unknown}}){
 const selected=storedLocationAccessorials(location?.accessorials);
 const notes=storedLocationNotes(location?.accessorials);
 return <section className="grid gap-4 border-t border-[#D8DCD8] pt-6">
  <div className="cw-reference-inputs cw-location-note-inputs">
   <label>Internal Location Notes<textarea name="internalNotes" rows={4} maxLength={10000} defaultValue={notes.internalNotes??""}/></label>
   <label>Location Instructions<textarea name="instructions" rows={4} maxLength={10000} defaultValue={notes.instructions??""}/></label>
  </div>
  <h2 className="text-xl font-bold">Location Hours</h2>
  <div className="cw-reference-inputs"><label>Open Time<input type="time" name="openTime" defaultValue={location?.openTime??""}/></label><label>Close Time<input type="time" name="closeTime" defaultValue={location?.closeTime??""}/></label></div>
  <p className="cw-muted">Local time at this location. Leave blank if hours vary or are unknown.</p>
  <h2 className="text-xl font-bold">Default Accessorials</h2>
  <p className="cw-muted">Pickup defaults apply at origin, delivery defaults at destination, and shipment defaults at either stop.</p>
  <div className="cw-grid-three">{shipmentAccessorialGroups().map(group=><fieldset key={group.group} className="cw-location-default-accessorials"><legend>{group.title}</legend>{group.keys.map(key=><label key={key}><input type="checkbox" name="locationAccessorial" value={key} defaultChecked={selected.includes(key)}/>{shipmentAccessorialCatalog[key].label}</label>)}</fieldset>)}</div>
 </section>;
}
