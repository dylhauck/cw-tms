import {isShipmentAccessorial,shipmentAccessorialCatalog,type ShipmentAccessorial} from "./shipment-accessorials";
import type {ScheduleDetails} from "./stop-schedule";
import type {StopDetails} from "./stop-details";

const validTime=(value:unknown):value is string=>typeof value==="string"&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
export function storedLocationAccessorials(value:unknown):ShipmentAccessorial[] {
 const keys=Array.isArray(value)?value:locationMetadata(value).accessorials;
 return Array.isArray(keys)?[...new Set(keys.filter(isShipmentAccessorial))]:[];
}
export function readSelectedAccessorials(form:FormData,key="accessorial"):ShipmentAccessorial[]{
 const values=form.getAll(key);
 if(!values.every(isShipmentAccessorial))throw new Error("Invalid accessorial.");
 return [...new Set(values)] as ShipmentAccessorial[];
}
export function readLocationDefaults(form:FormData,prior?:unknown){
 const get=(key:string)=>{
  const value=form.get(key);
  if(value===null||value==="")return null;
  if(!validTime(value))throw new Error("Enter a valid local opening or closing time.");
  return value;
 };
 const openTime=get("openTime"),closeTime=get("closeTime");
 if(openTime&&closeTime&&openTime>closeTime)throw new Error("Closing time cannot precede opening time for a same-day window.");
 const accessorials=readSelectedAccessorials(form,"locationAccessorial");
 const notes={...storedLocationNotes(prior),...readLocationNotes(form)};
 // Reuse the existing JSON column; legacy accessorial arrays remain readable.
 return {openTime,closeTime,accessorials:{accessorials,internalNotes:notes.internalNotes??null,instructions:notes.instructions??null}};
}
export type LocationRole="ORIGIN"|"DESTINATION"|"BOTH";
export const locationRoles={ORIGIN:"Origin",DESTINATION:"Destination",BOTH:"Both"} as const;
export function readLocationRole(form:FormData):LocationRole {
 const value=form.get("locationRole");
 if(value!=="ORIGIN"&&value!=="DESTINATION"&&value!=="BOTH")throw new Error("Select a valid location type.");
 return value;
}
export function locationAllowsSide(role:string|null|undefined,side:"origin"|"destination"){
 return role==null||role==="BOTH"||role===(side==="origin"?"ORIGIN":"DESTINATION");
}
export type LocationNotes={internalNotes?:string|null;instructions?:string|null};
function locationMetadata(value:unknown):Record<string,unknown>{
 return value!==null&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
}
export function storedLocationNotes(value:unknown):LocationNotes{
 const data=locationMetadata(value);
 return {
  internalNotes:typeof data.internalNotes==="string"?data.internalNotes:null,
  instructions:typeof data.instructions==="string"?data.instructions:null,
 };
}
export type LocationDefaults=LocationNotes & {locationRole?:string;openTime?:string|null;closeTime?:string|null;accessorials?:ShipmentAccessorial[]};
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

/** Omitted fields preserve saved values; submitted empty text clears a field. */
export function readLocationNotes(form:FormData):{internalNotes?:string|null;instructions?:string|null}{
 const result:{internalNotes?:string|null;instructions?:string|null}={};
 for(const key of ["internalNotes","instructions"] as const){
  const value=form.get(key);
  if(value===null)continue;
  if(typeof value!=="string"||value.trim().length>10000)throw new Error("Location notes and instructions must be text of at most 10,000 characters.");
  result[key]=value.trim()||null;
 }
 return result;
}
/** Copy a location's notes into its selected stop, never into the other stop. */
export function applyLocationNotes(details:StopDetails,kind:"origin"|"destination",location:LocationNotes):StopDetails{
 return kind==="origin"
  ?{...details,originInternalNotes:location.internalNotes??"",originInstructions:location.instructions??""}
  :{...details,destinationInternalNotes:location.internalNotes??"",destinationInstructions:location.instructions??""};
}
