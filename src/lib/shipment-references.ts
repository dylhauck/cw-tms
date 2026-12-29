import {storedAdditionalAssignments} from "./record-assignments";
import type { Prisma } from "@/generated/prisma/client";
import {readCommodityHazmat,recordHazmat,withHazmatAccessorial} from "./commodity-hazmat";
import { storedQuoteAccessorials, readSelectedAccessorials } from "./location-defaults";

export const additionalReferenceFields = [
  {key:"boothNumber",label:"Booth Number"},
  {key:"appointmentNumber",label:"Appointment Number"},
  {key:"fileNumber",label:"File Number"},
  {key:"claimNumber",label:"Claim Number"},
  {key:"invoiceNumber",label:"Invoice Number"},
  {key:"sealNumber",label:"Seal Number"},
  {key:"secondaryBolNumber",label:"Secondary BOL Number"},
  {key:"trailerNumber",label:"Trailer Number"},
  {key:"truckNumber",label:"Truck Number"},
  {key:"tariff",label:"Tariff"},
] as const;
export type AdditionalReferences = Partial<Record<(typeof additionalReferenceFields)[number]["key"],string>>;
function jsonObject(value:unknown):Prisma.InputJsonObject {
  return value && typeof value==="object" && !Array.isArray(value)?value as Prisma.InputJsonObject:{};
}
export function storedAdditionalReferences(details:unknown):AdditionalReferences {
  const data=jsonObject(jsonObject(details).referenceDetails);
  const result:AdditionalReferences={};
  for(const {key} of additionalReferenceFields) {
    const value=data[key];
    if(typeof value==="string"&&value.trim()&&value.length<=150)result[key]=value;
  }
  return result;
}
// Preserve references across schedule updates, and preserve omitted fields on edits.
export function withAdditionalReferences(base:unknown,prior:unknown=base,form?:FormData):Prisma.InputJsonObject {
  const references=storedAdditionalReferences(prior);
  for(const {key} of additionalReferenceFields) {
    if(!form?.has(key))continue;
    const value=readReference(form,key);
    if(value===null)delete references[key];
    else references[key]=value;
  }
  const submitted=form?readCommodityHazmat(form):undefined;
  const hazmat=submitted===undefined?recordHazmat(prior):submitted;
  const selected=form?.has("shipmentAccessorialsPresent")?readSelectedAccessorials(form):storedQuoteAccessorials(prior);
  return {...(Array.isArray(jsonObject(prior).operationsFlags)?{operationsFlags:jsonObject(prior).operationsFlags}:{}),...(storedAdditionalAssignments(prior).length?{additionalAssigneeIds:storedAdditionalAssignments(prior)}:{}),...jsonObject(base),referenceDetails:references,...(submitted!==undefined||hazmat?{commodityHazmat:hazmat?{...hazmat}:null}:{}),...(selected!==null||hazmat?{quoteAccessorials:withHazmatAccessorial(selected??[],!!hazmat)}:{})};
}

const referenceKeys = ["shipperReference", "poNumber", "loadReleaseNumber"] as const;

export function readReference(form: FormData, key: string): string | null {
  const raw = form.get(key);
  if (raw === null) return null;
  if (typeof raw !== "string") throw new Error("Invalid reference value.");
  const value = raw.trim();
  if (value.length > 150) throw new Error("Reference numbers cannot exceed 150 characters.");
  return value || null;
}

export function readCustomerReferences(form: FormData) {
  return {
    shipperReference: readReference(form, referenceKeys[0]),
    poNumber: readReference(form, referenceKeys[1]),
    loadReleaseNumber: readReference(form, referenceKeys[2]),
  };
}


// Null means use the original API reference. An empty string is an explicit
// manual clearing; never mutate the original signed carrier rate data.
export function readCarrierReferenceOverrides(form: FormData) {
  const number = readReference(form, "carrierQuoteNumber");
  const expiration = readReference(form, "carrierQuoteExpiration");
  if (expiration) {
    const date = new Date(expiration + "T00:00:00Z");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiration) || !Number.isFinite(date.getTime()) ||
        date.toISOString().slice(0, 10) !== expiration) throw new Error("Enter a valid quote expiration date.");
  }
  return { carrierQuoteNumberOverride: number || "", carrierQuoteExpirationOverride: expiration || "" };
}

export function effectiveCarrierReference(override: string | null | undefined, original: string | null | undefined) {
  return override ?? original ?? "";
}


export function readLinehaulPickupReference(form: FormData) {
  return form.has("linehaulPickupNumber") ? { linehaulPickupNumber: readReference(form,"linehaulPickupNumber") } : {};
}

export function carrierDisplayName(record: { carrierNameOverride?: string | null; carrier?: { name: string } | null }) {
  return record.carrierNameOverride ?? record.carrier?.name ?? "";
}

type CarrierChoice = { id: string; name: string };
/** A manual name is not a new master carrier or a verified API identity. */
export function chooseCarrier(name: string, current: CarrierChoice | null, matches: CarrierChoice[]) {
  if (!name) return { carrierId: null, carrierNameOverride: "" };
  if (current && current.name.toLowerCase() === name.toLowerCase()) return { carrierId: current.id, carrierNameOverride: null };
  if (matches.length === 1) return { carrierId: matches[0].id, carrierNameOverride: null };
  return { carrierId: null, carrierNameOverride: name };
}

export function readDeclaredValue(form: FormData) {
 if (!form.has("declaredValue")) return {};
 const value = form.get("declaredValue");
 if (typeof value !== "string" || (value !== "" && !/^\d{1,10}(\.\d{1,2})?$/.test(value))) throw new Error("Enter a valid declared value.");
 return {declaredValue: value || null};
}

// Tariff is pricing metadata. Keep its existing storage for backwards compatibility.
// Only ABF's default is configured; do not invent tariffs for other carriers.
export function shipmentTariff(record:{scheduleDetails:unknown;carrierNameOverride?:string|null;carrier?:{name:string;scac?:string|null}|null}) {
  const saved=storedAdditionalReferences(record.scheduleDetails).tariff;
  if(saved)return saved;
  const name=carrierDisplayName(record).trim();
  const scac=record.carrierNameOverride==null?record.carrier?.scac?.trim().toUpperCase():undefined;
  return scac==="ABFS"||(!scac&&/^ABF Freight(?:,? Inc\.?)?$/i.test(name))?"3PL - CW Worldwide, Inc. - ABFS":"";
}
