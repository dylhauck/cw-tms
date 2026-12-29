import {additionalReferenceFields,storedAdditionalReferences} from "./shipment-references";
import {scheduleFields,scheduleDateInput,quoteSchedule} from "./stop-schedule";
import {hazmatFields,itemHazmat,recordHazmat} from "./commodity-hazmat";
import {storedOperationFlags,operationFlags} from "./operations-queues";
import {shipmentAccessorialCatalog,isShipmentAccessorial} from "./shipment-accessorials";
import {storedQuoteAccessorials} from "./location-defaults";
import {pricingRows} from "./shipment-pricing";

type Obj=Record<string,unknown>;
const obj=(value:unknown):Obj=>value&&typeof value==="object"&&!Array.isArray(value)?value as Obj:{};
const title=(value:unknown)=>String(value??"").replaceAll("_"," ").toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
const text=(value:unknown)=>value===null||value===undefined?"":String(value);
const numeric=(value:unknown)=>{const s=text(value);return /^-?\d+(?:\.\d+)?$/.test(s)?s.replace(/(\.\d*?)0+$/,"$1").replace(/\.$/,"").replace(/^(-?)0+(?=\d)/,"$1"):s;};
const money=(value:unknown)=>{const s=numeric(value);return s&&Number.isFinite(Number(s))?Number(s).toLocaleString("en-US",{style:"currency",currency:"USD"}):s;};
const name=(value:unknown)=>[obj(value).firstName,obj(value).lastName].filter(Boolean).join(" ");
const shown=(s:string)=>s?JSON.stringify(s):"(blank)";
type Values=Record<string,string>;
function compare(before:Values,after:Values,prefix=""):string[]{
 return [...new Set([...Object.keys(before),...Object.keys(after)])].flatMap(key=>{
  const a=before[key]??"",b=after[key]??"";
  return a===b?[]:["Changed "+prefix+key+" from "+shown(a)+" to "+shown(b)+"."];
 });
}
const freightFields=[["pallets","Handling Units"],["pieces","Pieces"],["pieceType","Piece Type"],["weightLbs","Total Weight (lbs)"],["freightClass","Freight Class"],["nmfc","NMFC"],["lengthIn","Length (in)"],["widthIn","Width (in)"],["heightIn","Height (in)"],["description","Description"]] as const;
function freightValues(row:Obj,hazmat:ReturnType<typeof itemHazmat>):Values{
 const values:Values={};
 for(const [key,label] of freightFields)values[label]=key==="pieceType"?title(row[key]):["pallets","pieces","weightLbs","lengthIn","widthIn","heightIn","freightClass"].includes(key)?numeric(row[key]):text(row[key]);
 values["Hazmat"]=hazmat?"Yes":"No";
 for(const {key,label} of hazmatFields)values[label]=text(hazmat?.[key]);
 return values;
}
function freightRows(record:Obj):Values[]{
 return Array.isArray(record.freightItems)&&record.freightItems.length?record.freightItems.map(row=>freightValues(obj(row),itemHazmat(row))):[freightValues(record,recordHazmat(record.scheduleDetails))];
}
function chargeRows(record:Obj):Values[]{
 return pricingRows(record.pricingDetails,text(record.buyRate),text(record.sellRate)).map(row=>({"Charge":text(row.label),"Quantity":numeric(row.qty),"Buy":money(row.buy),"Sell":money(row.sell)}));
}
const signature=(row:Values)=>JSON.stringify(row);
const describe=(row:Values)=>Object.entries(row).filter(([,v])=>v!=="").map(([k,v])=>k+": "+v).join("; ");
/** Match unchanged rows first so deleting an item does not look like editing every following item. */
function rowChanges(before:Values[],after:Values[],label:string):string[]{
 const used=new Set<number>(),matched=new Set<number>();
 for(let i=0;i<Math.min(before.length,after.length);i++)if(signature(before[i])===signature(after[i])){used.add(i);matched.add(i);}
 for(let i=0;i<before.length;i++){
  if(matched.has(i))continue;
  const sig=signature(before[i]);
  const j=after.findIndex((row,index)=>!used.has(index)&&signature(row)===sig);
  if(j>=0){used.add(j);matched.add(i);}
 }
 const old=before.map((row,i)=>({row,i})).filter(({i})=>!matched.has(i));
 const next=after.map((row,i)=>({row,i})).filter(({i})=>!used.has(i));
 const changes:string[]=[];
 for(let i=0;i<Math.max(old.length,next.length);i++){
  const a=old[i],b=next[i];
  if(a&&b)changes.push(...compare(a.row,b.row,label+" "+(a.i+1)+(a.i!==b.i?" (now "+(b.i+1)+")":"")+" — "));
  else if(a)changes.push("Removed "+label+" "+(a.i+1)+" ("+describe(a.row)+").");
  else if(b)changes.push("Added "+label+" "+(b.i+1)+" ("+describe(b.row)+").");
 }
 // Record pure reorderings without inventing changes to the individual fields.
 if(!changes.length&&JSON.stringify(before)!==JSON.stringify(after))changes.push("Changed "+label+" order from "+before.map(describe).join(" | ")+" to "+after.map(describe).join(" | ")+".");
 return changes;
}
function snapshot(record:Obj):Values{
 const values:Values={};
 const details=record.scheduleDetails;
 const rateData=obj(record.carrierRateDetails??obj(record.quote).carrierRateDetails);
 const rate=obj(rateData.rate), input=obj(rateData.input);
 for(const [key,label] of Object.entries({shipperReference:"Shipper Reference",poNumber:"Purchase Order",loadReleaseNumber:"Load Release Number",linehaulPickupNumber:"Linehaul Pickup Number",proNumber:"PRO Number",bolNumber:"BOL Number",trackingNumber:"Tracking Number",containerNumber:"Container Number",notes:"Shipment Notes",cancellationReason:"Cancellation Reason"}))values[label]=text(record[key]);
 for(const [key,label] of Object.entries({declaredValue:"Declared Value",buyRate:"Total Buy",sellRate:"Total Sell",margin:"Margin",lostRate:"Rate Lost To",quotedAmount:"Quoted Amount"}))values[label]=money(record[key]);
 values.Status=title(record.status);
 values["Service Type"]=text(record.serviceType).replaceAll("_"," ");
 values.Customer=text(obj(record.customer).name);
 values["Customer Contact"]=name(record.requestedBy);
 values["Assigned Staff"]=Array.isArray(record.assignedNames)?record.assignedNames.join(", "):name(record.assignedTo);
 values.Carrier=text(record.carrierNameOverride??obj(record.carrier).name);
 values["Carrier Quote Number"]=text(record.carrierQuoteNumberOverride??rate.quoteNumber);
 values["Quote Expiration Date"]=text(record.carrierQuoteExpirationOverride??rate.expirationDate);
 values["Carrier Service"]=text(rate.service);
 values["Mileage"]=numeric(record.miles);
 for(const [kind,prefix] of [["origin","Pickup"],["destination","Delivery"]]){
  for(const [key,label] of Object.entries({Name:"Company",Address:"Address",Address2:"Address 2",City:"City",State:"State / Province",Zip:"ZIP / Postal Code",Country:"Country",ContactName:"Contact Name",ContactPhone:"Contact Phone",ContactEmail:"Contact Email",InternalNotes:"Internal Location Notes",Instructions:"Instructions"}))values[prefix+" "+label]=text(record[kind+key]);
 }
 const refs=storedAdditionalReferences(details);
 for(const {key,label} of additionalReferenceFields)values[label]=text(refs[key]);
 const schedule=quoteSchedule(details,{pickupDate:text(input.pickupDate),deliveryDate:text(rate.deliveryDate),transit:text(rate.transit)});
 for(const side of ["pickup","delivery"] as const)for(const field of scheduleFields[side]){
  const value=record[field.key];
  const v=value instanceof Date?scheduleDateInput(value):Object.hasOwn(record,field.key)&&value===null?"":schedule[field.key];
  values[title(side)+" — "+field.label]=field.type==="number"?numeric(v):text(v);
 }
 const accessorials=Array.isArray(record.accessorials)?record.accessorials:storedQuoteAccessorials(details)??(Array.isArray(input.accessorials)?input.accessorials:[]);
 for(const key of Object.keys(shipmentAccessorialCatalog).filter(isShipmentAccessorial))values["Accessorial — "+title(shipmentAccessorialCatalog[key].group)+" — "+shipmentAccessorialCatalog[key].label]=accessorials.includes(key)?"Selected":"Not selected";
 const flags=storedOperationFlags(details);
 for(const key of Object.keys(operationFlags) as (keyof typeof operationFlags)[])values["Alert — "+operationFlags[key]]=flags.includes(key)?"Selected":"Not selected";
 const first=Array.isArray(record.freightItems)?obj(record.freightItems[0]):{};
 values.Stackable=first.stackable===true?"Yes":"No";
 values["Linear Feet"]=numeric(first.linearFeet);
 return values;
}
export function recordActivityChanges(before:object,after:object):string[]{
 const a=obj(before),b=obj(after);
 return [...compare(snapshot(a),snapshot(b)),...rowChanges(freightRows(a),freightRows(b),"Line Item"),...rowChanges(chargeRows(a),chargeRows(b),"Pricing Line")];
}
