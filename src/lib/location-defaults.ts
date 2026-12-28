import {isShipmentAccessorial,shipmentAccessorialCatalog,type ShipmentAccessorial} from "./shipment-accessorials";
import type {ScheduleDetails} from "./stop-schedule";

const validTime=(value:unknown):value is string=>typeof value==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export function storedLocationAccessorials(value:unknown):ShipmentAccessorial[] {
 return Array.isArray(value)?[...new Set(value.filter(isShipmentAccessorial))]:[];
}
export function readSelectedAccessorials(form:FormData,key="accessorial"):ShipmentAccessorial[]{
 const values=form.getAll(key);
 if(!values.every(isShipmentAccessorial))throw new Error("Invalid accessorial.");
 return [...new Set(values)] as ShipmentAccessorial[];
}
export function readLocationDefaults(form:FormData){
 const get=(key:string)=>{
  const value=form.get(key);
  if(value===null||value==="")return null;
  if(!validTime(value))throw new Error("Enter a valid local opening or closing time.");
  return value;
 };
 const openTime=get("openTime"),closeTime=get("closeTime");
 if(openTime&&closeTime&&openTime>closeTime)throw new Error("Closing time cannot precede opening time for a same-day window.");
 return {openTime,closeTime,accessorials:readSelectedAccessorials(form,"locationAccessorial")};
}
export type LocationDefaults={openTime?:string|null;closeTime?:string|null;accessorials?:ShipmentAccessorial[]};
export function applyLocationHours(schedule:ScheduleDetails,side:"pickup"|"delivery",location:LocationDefaults):ScheduleDetails{
 return side==="pickup"?{...schedule,pickupReadyTime:location.openTime||"",pickupCloseTime:location.closeTime||""}:{...schedule,deliveryReadyTime:location.openTime||"",deliveryCloseTime:location.closeTime||""};
}
export function locationAccessorialsForSide(location:LocationDefaults,side:"pickup"|"delivery"){
 return (location.accessorials??[]).filter(key=>shipmentAccessorialCatalog[key].group===side||shipmentAccessorialCatalog[key].group==="shipment");
}
export function storedQuoteAccessorials(details:unknown):ShipmentAccessorial[]|null{
 if(!details||typeof details!=="object"||Array.isArray(details))return null;
 const value=(details as Record<string,unknown>).quoteAccessorials;
 return Array.isArray(value)?storedLocationAccessorials(value):null;
}
