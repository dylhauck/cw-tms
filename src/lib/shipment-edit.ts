import { z } from "zod";
import {validateItemHazmat} from "./commodity-hazmat";
import { calculateLinearFeet } from "./linear-feet";
import { isShipmentAccessorial, type ShipmentAccessorial } from "./shipment-accessorials";
import { readStopDetails } from "./stop-details";
import { readStopAddress } from "./stop-address";
import { readDeclaredValue, readCustomerReferences, readCarrierReferenceOverrides, readReference, readLinehaulPickupReference } from "./shipment-references";
import { ServiceType, PieceType } from "@/generated/prisma/enums";

const optionalText = (max: number) => z.string().trim().max(max).transform(value => value || null);
const count = z.string().trim().refine(value => !value || (/^\d+$/.test(value) && Number(value) <= 2147483647), "Invalid count.").transform(value => value ? Number(value) : null);
const weight = z.string().trim().refine(value => !value || /^\d{1,12}(?:\.\d{1,12})?$/.test(value), "Invalid weight.").transform(value => value || null);
const date = z.string().refine(value => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T12:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}, "Invalid date.");

const schema = z.object({
  serviceType: z.enum(ServiceType),
  carrierId: optionalText(100),
  assignedToId: optionalText(100),
  pickupDate: date, deliveryDate: date,
  pieces: count, pallets: count, weightLbs: weight,
  pieceType: z.union([z.enum(PieceType), z.literal("")]).transform(value => value || null),
  freightClass: optionalText(30), nmfc: optionalText(50),
  description: optionalText(2000), notes: optionalText(10000),
});

export function readShipmentEdit(form: FormData) {
  const keys = Object.keys(schema.shape);
  const data = schema.parse(Object.fromEntries(keys.map(key => [key, key === "carrierId" && form.has("carrierName") ? "" : form.get(key)])));
  if (data.pickupDate && data.deliveryDate && data.pickupDate > data.deliveryDate)
    throw new Error("Delivery date cannot be before pickup date.");
  return data;
}

export function shipmentDateInput(date: Date | null) {
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)?.value || "";
  return [part("year"), part("month"), part("day")].join("-");
}

export function updateScheduledDate(value: string, previous: Date | null) {
  if (value === shipmentDateInput(previous)) return previous;
  return value ? new Date(value + "T12:00:00Z") : null;
}


export const editableShipmentStatuses = ["BOOKED", "DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"] as const;
export function storedAccessorials(value: unknown): ShipmentAccessorial[] | null {
  if (!Array.isArray(value)) return null;
  return value.filter(isShipmentAccessorial);
}

export function readFullShipmentEdit(form: FormData) {
  const basic = readShipmentEdit(form);
  const extra = z.object({
    customerId: z.string().trim().min(1).max(100),
    requestedById: optionalText(100),
    status: z.enum(editableShipmentStatuses),
    lengthIn: weight, widthIn: weight, heightIn: weight,
    miles: count, buyRate: weight, sellRate: weight,
    actualPickup: date, actualDelivery: date,
    version: z.string().datetime(),
  }).parse(Object.fromEntries(["customerId","requestedById","status","lengthIn","widthIn","heightIn","miles","buyRate","sellRate","actualPickup","actualDelivery","version"].map(key => [key, form.get(key)])));
  if (extra.actualPickup && extra.actualDelivery && extra.actualPickup > extra.actualDelivery) throw new Error("Actual delivery cannot precede pickup.");
  const stop = (prefix: string) => {
    const fields = new FormData();
    for (const key of ["name","address","address2","city","state","zip","country"]) {
      const value = form.get(prefix + "_" + key);
      if (typeof value !== "string") throw new Error("Missing address field.");
      fields.set(key,value);
    }
    return readStopAddress(fields);
  };
  const selected = form.getAll("accessorial");
  if (selected.some(key => !isShipmentAccessorial(key))) throw new Error("Invalid accessorial.");
  return {
    ...basic, ...extra, ...readStopDetails(form),
    ...readDeclaredValue(form), ...readCustomerReferences(form), ...readCarrierReferenceOverrides(form), ...readLinehaulPickupReference(form), proNumber: readReference(form,"proNumber"),
    origin: stop("origin"), destination: stop("destination"),
    accessorials: [...new Set(selected)] as ShipmentAccessorial[],
  };
}

export function readFreightSection(form:FormData){
 const fields=schema.pick({pieces:true,pallets:true,weightLbs:true,pieceType:true,freightClass:true,nmfc:true,description:true}).extend({lengthIn:weight,widthIn:weight,heightIn:weight,miles:count});
 return fields.parse(Object.fromEntries(Object.keys(fields.shape).map(key=>[key,form.get(key)])));
}

export function readFreightItems(form:FormData){
 const first=readFreightSection(form);
 const raw=form.get("extraFreightItems");
 const extra:unknown=typeof raw==="string"?JSON.parse(raw):[];
 if(!Array.isArray(extra)||extra.length>49)throw new Error("Invalid freight items.");
 const rows=[first,...extra.map(row=>{
  const fields=new FormData();
  for(const key of ["pieces","pallets","weightLbs","pieceType","freightClass","nmfc","description","lengthIn","widthIn","heightIn"]){
   if(typeof row?.[key]!=="string")throw new Error("Invalid freight item.");
   fields.set(key,row[key]);
  }
  fields.set("miles","");
  return readFreightSection(fields);
 })];
 const submitted=form.get("freightHazmat");
 const hazmat:unknown=typeof submitted==="string"?JSON.parse(submitted):rows.map(()=>null);
 if(!Array.isArray(hazmat)||hazmat.length!==rows.length)throw new Error("Invalid freight hazmat details.");
 const details=hazmat.map(validateItemHazmat);
 const sum=(key:"pieces"|"pallets"|"weightLbs")=>rows.every(r=>r[key]===null)?null:rows.reduce((n,r)=>n+Number(r[key]||0),0);
 const weightTotal=sum("weightLbs");
 const linearFeet=calculateLinearFeet(rows);
 return {...first,pieces:sum("pieces"),pallets:sum("pallets"),weightLbs:weightTotal===null?null:String(weightTotal),freightItems:rows.map((row,i)=>({...row,hazmat:details[i]?{...details[i]}:null,...(i===0?{linearFeet:linearFeet===null?null:String(linearFeet),stackable:form.get("stackable")==="on"}:{})}))};
}
