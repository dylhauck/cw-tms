import {matchesAssignment} from "./record-assignments";
import { serviceLevelCatalog } from "./service-levels";
import { carrierDisplayName, additionalReferenceFields, storedAdditionalReferences, effectiveCarrierReference, shipmentTariff } from "./shipment-references";
import { operationFlags, operationQueues, matchesOperationQueue, storedOperationFlags, operationQueue, outForDeliveryQueueKey } from "./operations-queues";
import {storedQuoteAccessorials} from "./location-defaults";
import { savedRatingSchema } from "./rating/types";
import { storedAccessorials } from "./shipment-edit";
import { scheduleDateInput, shipmentSchedule, quoteSchedule } from "./stop-schedule";

export type SearchFilters = { advanced?: string; q?: string; mode?: string; assignment?: string; carrier?: string; customer?: string; serviceLevel?: string; alert?: string | string[]; shipmentIds?: string; dateType?: string; dateRange?: string; dateFrom?: string; dateTo?: string; stopCompany?: string; stopZip?: string; originCompany?: string; originZip?: string; destinationCompany?: string; destinationZip?: string; referenceType?: string; reference?: string; pro?: string; po?: string; shipperRef?: string; tariff?: string; guaranteedOnly?: string; volumeOnly?: string; noPodOnly?: string };
export type FilterOption = { value: string; label: string };
export const missingValue = "__none__";
const keys = ["advanced", "q", "mode", "assignment", "carrier", "customer", "serviceLevel", "shipmentIds", "dateType", "dateRange", "dateFrom", "dateTo", "stopCompany", "stopZip", "originCompany", "originZip", "destinationCompany", "destinationZip", "referenceType", "reference", "pro", "po", "shipperRef", "tariff", "guaranteedOnly", "volumeOnly", "noPodOnly"] as const;
const normalize = (value: string) => value.trim().toLowerCase();
// Keep old alert search links working while presenting one option per alert.
const alertAliases:Record<string,string>={hazmat:"flag:hazardousMaterial","queue:pickup-past":"flag:pickupDatePassed","queue:delivery-past":"flag:deliveryDatePassed","queue:no-pro":"flag:noProNumber","queue:no-pod":"flag:missingPod"};
const canonicalAlert=(value:string)=>Object.hasOwn(alertAliases,value)?alertAliases[value]:value;
export function alertSelections(filters: SearchFilters) {
  return [...new Set((Array.isArray(filters.alert) ? filters.alert : filters.alert ? [filters.alert] : []).filter(Boolean).map(canonicalAlert))];
}
export function recordFilterHref(path: string, filters: SearchFilters, base: Record<string,string> = {}) {
  const query = new URLSearchParams();
  for (const key of keys) {
    const value = filters[key];
    if (typeof value === "string" && value) query.set(key,value);
  }
  if(path === "/dashboard/quotes") { query.delete("advanced"); query.delete("pro"); query.delete("noPodOnly"); if(query.get("referenceType")==="pro") { query.delete("referenceType"); query.delete("reference"); } }
  const allowed = new Set(alertOptions(path === "/dashboard/shipments").map(option=>option.value));
  for (const value of alertSelections(filters)) if(allowed.has(value)) query.append("alert",value);
  for (const [key,value] of Object.entries(base)) if(value) query.set(key,value);
  const suffix = query.toString();
  return path + (suffix ? "?" + suffix : "");
}
type SearchRecord = {
  status: string; customerId: string; customer: { name:string }; createdAt:Date;
  id?:string; shipmentNumber?:string; quoteNumber?:string; quoteId?:string|null; originName?:string|null; destinationName?:string|null; originZip?:string|null; destinationZip?:string|null;
  proNumber?:string|null; poNumber?:string|null; shipperReference?:string|null; bolNumber?:string|null; trackingNumber?:string|null; loadReleaseNumber?:string|null; linehaulPickupNumber?:string|null; containerNumber?:string|null;
  assignedToId: string | null; assignedTo: { firstName:string; lastName:string } | null;
  carrierNameOverride: string | null; carrier: { name:string; scac?:string|null } | null;
  scheduleDetails: unknown; carrierQuoteNumberOverride?:string|null; carrierRateDetails?: unknown; quote?: { carrierRateDetails:unknown; quoteNumber?:string; carrierQuoteNumberOverride?:string|null } | null; accessorials?:unknown;
};
type ShipmentRecord = SearchRecord & Parameters<typeof matchesOperationQueue>[1];
function rating(record: SearchRecord) {
  const result = savedRatingSchema.safeParse(record.quote?.carrierRateDetails ?? record.carrierRateDetails);
  return result.success ? result.data : null;
}
export function serviceLevel(record: SearchRecord) {
  return rating(record)?.rate.service.trim() || (storedOperationFlags(record.scheduleDetails).includes("guaranteed") ? "Guaranteed" : "");
}
const carrierValue = (record:SearchRecord) => normalize(carrierDisplayName(record)) || missingValue;
const serviceValue = (record:SearchRecord) => normalize(serviceLevel(record)) || missingValue;
const flagOptions = Object.entries(operationFlags).map(([value,label])=>({value:"flag:"+value,label}));
const automaticQueues = operationQueues.filter(q=>q.tone==="alert" && q.stage!=="out-for-delivery" && !["unassigned","pickup-second","pickup-third","delayed","refused","osd"].includes(q.key));
export function alertOptions(shipments:boolean):FilterOption[] {
  return [...flagOptions,...(shipments ? [...automaticQueues.filter(q=>!Object.hasOwn(alertAliases,"queue:"+q.key)).map(q=>({value:"queue:"+q.key,label:q.label})),{value:"cancelled",label:"Shipment Cancelled"}] : [])].sort((a,b)=>a.label.localeCompare(b.label));
}
export function recordAlerts(record:SearchRecord, shipment?:ShipmentRecord, today="") {
  const result = new Set<string>(storedOperationFlags(record.scheduleDetails).map(flag=>"flag:"+flag));
  const accessorials = storedAccessorials(record.accessorials) ?? storedQuoteAccessorials(record.scheduleDetails) ?? rating(record)?.input.accessorials ?? [];
  if(accessorials.includes("hazmat")) result.add("flag:hazardousMaterial");
  if(storedOperationFlags(record.scheduleDetails).some(flag=>flag.startsWith("delayed")))result.add("flag:delayed");
  if(shipment) {
    if(shipment.status==="CANCELLED") result.add("cancelled");
    for(const queue of automaticQueues) {
      const deliveryQueue=operationQueue(outForDeliveryQueueKey(queue.key));
      if(matchesOperationQueue(queue,shipment,today)||(deliveryQueue&&matchesOperationQueue(deliveryQueue,shipment,today))) result.add(canonicalAlert("queue:"+queue.key));
    }
  }
  return result;
}
export function matchesRecordFilters(record:SearchRecord, filters:SearchFilters, shipment?:ShipmentRecord, today=scheduleDateInput(new Date())) {
  const contains = (value:string|undefined, ...fields:(string|null|undefined)[]) => !value?.trim() || fields.some(field=>normalize(field??"").includes(normalize(value)));
  if(filters.shipmentIds?.trim()) {
    const ids=filters.shipmentIds.trim().split(/[\\s,;]+/).map(normalize);
    if(!ids.some(id=>[record.shipmentNumber,record.quoteNumber,record.quote?.quoteNumber,record.id,record.quoteId].some(value=>normalize(value??"")===id))) return false;
  }
  if(!contains(filters.stopCompany,record.originName,record.destinationName)||!contains(filters.stopZip,record.originZip,record.destinationZip)) return false;
  if(!contains(filters.originCompany,record.originName)||!contains(filters.originZip,record.originZip)||!contains(filters.destinationCompany,record.destinationName)||!contains(filters.destinationZip,record.destinationZip)) return false;
  if(!contains(filters.pro,record.proNumber)||!contains(filters.po,record.poNumber)||!contains(filters.shipperRef,record.shipperReference)) return false;
  const extra=storedAdditionalReferences(record.scheduleDetails);
  const tariff=shipmentTariff(record);
  if(!contains(filters.tariff,tariff)) return false;
  const carrierQuoteNumber=effectiveCarrierReference(record.carrierQuoteNumberOverride??record.quote?.carrierQuoteNumberOverride,rating(record)?.rate.quoteNumber);
  const references:Record<string,(string|null|undefined)[]> = Object.assign(Object.create(null) as Record<string,(string|null|undefined)[]>, {
    shipment:[record.shipmentNumber,record.quoteNumber,record.quote?.quoteNumber],
    quote:[record.quoteNumber,record.quote?.quoteNumber,carrierQuoteNumber],
    ...Object.fromEntries(additionalReferenceFields.map(({key})=>[key,[extra[key]]])),
    tariff:[tariff],
    pro:[record.proNumber], po:[record.poNumber], shipper:[record.shipperReference], bol:[record.bolNumber],
    tracking:[record.trackingNumber], release:[record.loadReleaseNumber], pickup:[record.linehaulPickupNumber], container:[record.containerNumber],
  });
  if(!contains(filters.q,...Object.values(references).flat(),record.id,record.quoteId,record.customer.name,record.originName,record.destinationName,carrierDisplayName(record))) return false;
  if(!contains(filters.reference,...(references[filters.referenceType??""]??Object.values(references).flat()))) return false;
  if(filters.guaranteedOnly==="1" && !storedOperationFlags(record.scheduleDetails).includes("guaranteed") && !/guaranteed/i.test(serviceLevel(record))) return false;
  if(filters.volumeOnly==="1" && !storedOperationFlags(record.scheduleDetails).includes("volume")) return false;
  if(filters.noPodOnly==="1" && (!shipment || !["DELIVERED","COMPLETED"].includes(shipment.status)||shipment.documents.length>0)) return false;
  const range=filters.dateRange;
  if(range && range!=="all") {
    const saved=rating(record);
    const schedule=shipment?shipmentSchedule(shipment):quoteSchedule(record.scheduleDetails,{pickupDate:saved?.input.pickupDate,deliveryDate:saved?.rate.deliveryDate});
    const date=filters.dateType==="pickup"?(schedule.pickupAppointmentDate||schedule.pickupDate):filters.dateType==="delivery"?(schedule.deliveryAppointmentDate||schedule.deliveryDate):scheduleDateInput(record.createdAt);
    if(!date) return false;
    let from="",to=today;
    if(range==="custom") {from=filters.dateFrom??"";to=filters.dateTo??"";}
    else if(["7","14","30","60","90","365"].includes(range)){
      const start=new Date(today+"T12:00:00Z");start.setUTCDate(start.getUTCDate()-Number(range)+1);from=start.toISOString().slice(0,10);
    }
    if((from&&date<from)||(to&&date>to)) return false;
  }
  if(filters.assignment && !matchesAssignment(record,filters.assignment,missingValue)) return false;
  if(filters.customer && record.customerId!==filters.customer) return false;
  if(filters.carrier && carrierValue(record)!==filters.carrier) return false;
  if(filters.serviceLevel && serviceValue(record)!==filters.serviceLevel && !(filters.serviceLevel==="guaranteed" && storedOperationFlags(record.scheduleDetails).includes("guaranteed"))) return false;
  const selected=alertSelections(filters);
  if(selected.length) {
    const alerts=recordAlerts(record,shipment,today);
    if(!selected.some(value=>alerts.has(value))) return false;
  }
  return true;
}
type Directory = {staff:{id:string;firstName:string;lastName:string}[];customers:{id:string;name:string}[];carriers:{name:string}[]};
function options(values:FilterOption[], selected?:string) {
  const unique=new Map(values.map(value=>[value.value,value.label]));
  if(selected && selected!==missingValue && !unique.has(selected)) unique.set(selected,selected);
  return [...unique].map(([value,label])=>({value,label})).sort((a,b)=>a.label.localeCompare(b.label));
}
export function buildRecordFilterOptions(records:readonly SearchRecord[],directory:Directory,filters:SearchFilters) {
  const assignment=directory.staff.map(p=>({value:p.id,label:p.firstName+" "+p.lastName}));
  const customers=directory.customers.map(c=>({value:c.id,label:c.name}));
  const carriers=directory.carriers.filter(c=>c.name.trim()).map(c=>({value:normalize(c.name),label:c.name}));
  const services:FilterOption[]=[{value:"guaranteed",label:"Guaranteed"}];
  for(const record of records) {
    if(record.assignedToId && record.assignedTo) assignment.push({value:record.assignedToId,label:record.assignedTo.firstName+" "+record.assignedTo.lastName});
    customers.push({value:record.customerId,label:record.customer.name});
    const carrier=carrierDisplayName(record).trim();
    if(carrier) carriers.push({value:normalize(carrier),label:carrier});
    const service=serviceLevel(record);
    if(service) services.push({value:normalize(service),label:service});
  }
  // Catalog labels take precedence over casing variations in saved carrier rates.
  services.push(...serviceLevelCatalog.map(label=>({value:normalize(label),label})));
  return {
    assignment:[{value:missingValue,label:"Unassigned"},...options(assignment,filters.assignment)],
    customer:options(customers,filters.customer),
    carrier:[{value:missingValue,label:"No Carrier"},...options(carriers,filters.carrier)],
    serviceLevel:[{value:missingValue,label:"Not Specified"},...options(services,filters.serviceLevel)],
  };
}
