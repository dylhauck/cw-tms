import type { Prisma } from "@/generated/prisma/client";

/** Saved commodity hazmat details use the existing customer activity JSON metadata. */
export type CommodityHazmat = {
  unNumber: string;
  hazardClass: string;
  packingGroup: string;
  emergencyContactCompany: string;
  emergencyContactNumber: string;
};
export const hazmatFields = [
  {key:"unNumber",label:"UN Number",placeholder:"UN or NA number"},
  {key:"hazardClass",label:"Hazard Class",placeholder:"Hazard class / division"},
  {key:"packingGroup",label:"Packing Group",placeholder:"Select packing group"},
  {key:"emergencyContactCompany",label:"Emergency Contact Company",placeholder:"Emergency contact company"},
  {key:"emergencyContactNumber",label:"Emergency Contact Number",placeholder:"Emergency contact phone"},
] as const;
export const packingGroups = ["I","II","III","N/A"] as const;
export function commodityHazmatWhere(customerId:string,commodityId:string):Prisma.ActivityLogWhereInput {
  return {customerId,quoteId:null,shipmentId:null,AND:[
    {metadata:{path:["kind"],equals:"commodity-hazmat"}},
    {metadata:{path:["commodityId"],equals:commodityId}},
  ]};
}
export function storedCommodityHazmat(metadata:unknown):CommodityHazmat|null {
  if(!metadata||typeof metadata!=="object"||Array.isArray(metadata))return null;
  const record=metadata as Record<string,unknown>;
  if(record.kind!=="commodity-hazmat"||!record.hazmat||typeof record.hazmat!=="object"||Array.isArray(record.hazmat))return null;
  const details=record.hazmat as Record<string,unknown>;
  return Object.fromEntries(hazmatFields.map(({key})=>[key,typeof details[key]==="string"?details[key]:""])) as CommodityHazmat;
}
export function readCommodityHazmat(form:FormData):CommodityHazmat|null|undefined {
  if(!form.has("hazmatFieldsPresent"))return undefined;
  if(form.get("hazmat")!=="on")return null;
  const details=Object.fromEntries(hazmatFields.map(({key,label})=>{
    const value=form.get(key);
    if(typeof value!=="string"||value.trim().length>250)throw new Error("Enter valid "+label+".");
    return [key,value.trim()];
  })) as CommodityHazmat;
  if(!/^(?:(?:UN|NA)\s*)?\d{4}$/i.test(details.unNumber))throw new Error("Enter a valid four-digit UN or NA number.");
  if(!details.hazardClass||!details.emergencyContactCompany||!details.emergencyContactNumber)throw new Error("Complete the hazard class and emergency contact fields.");
  if(!packingGroups.some(group=>group===details.packingGroup))throw new Error("Select a packing group or Not Applicable.");
  return details;
}
export function commodityHazmatMetadata(commodityId:string,details:CommodityHazmat|null):Prisma.InputJsonObject {
  return {kind:"commodity-hazmat",commodityId,hazmat:details?{...details}:null};
}
