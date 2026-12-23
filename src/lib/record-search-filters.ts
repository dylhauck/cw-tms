import { carrierDisplayName } from "./shipment-references";
import { operationFlags, operationQueues, matchesOperationQueue, storedOperationFlags } from "./operations-queues";
import { savedRatingSchema } from "./rating/types";
import { storedAccessorials } from "./shipment-edit";

export type SearchFilters = { mode?: string; assignment?: string; carrier?: string; customer?: string; serviceLevel?: string; alert?: string | string[] };
export type FilterOption = { value: string; label: string };
export const missingValue = "__none__";
const keys = ["mode", "assignment", "carrier", "customer", "serviceLevel"] as const;
const normalize = (value: string) => value.trim().toLowerCase();
export function alertSelections(filters: SearchFilters) {
  return [...new Set((Array.isArray(filters.alert) ? filters.alert : filters.alert ? [filters.alert] : []).filter(Boolean))];
}
export function recordFilterHref(path: string, filters: SearchFilters, base: Record<string,string> = {}) {
  const query = new URLSearchParams();
  for (const key of keys) {
    const value = filters[key];
    if (typeof value === "string" && value) query.set(key,value);
  }
  const allowed = new Set(alertOptions(path === "/dashboard/shipments").map(option=>option.value));
  for (const value of alertSelections(filters)) if(allowed.has(value)) query.append("alert",value);
  for (const [key,value] of Object.entries(base)) if(value) query.set(key,value);
  const suffix = query.toString();
  return path + (suffix ? "?" + suffix : "");
}
type SearchRecord = {
  status: string; customerId: string; customer: { name:string };
  assignedToId: string | null; assignedTo: { firstName:string; lastName:string } | null;
  carrierNameOverride: string | null; carrier: { name:string } | null;
  scheduleDetails: unknown; carrierRateDetails?: unknown; quote?: { carrierRateDetails:unknown } | null; accessorials?:unknown;
};
type ShipmentRecord = SearchRecord & Parameters<typeof matchesOperationQueue>[1];
function rating(record: SearchRecord) {
  const result = savedRatingSchema.safeParse(record.quote?.carrierRateDetails ?? record.carrierRateDetails);
  return result.success ? result.data : null;
}
export function serviceLevel(record: SearchRecord) {
  if(storedOperationFlags(record.scheduleDetails).includes("guaranteed")) return "Guaranteed";
  return rating(record)?.rate.service.trim() || "";
}
const carrierValue = (record:SearchRecord) => normalize(carrierDisplayName(record)) || missingValue;
const serviceValue = (record:SearchRecord) => normalize(serviceLevel(record)) || missingValue;
const flagOptions = Object.entries(operationFlags).map(([value,label])=>({value:"flag:"+value,label}));
const automaticQueues = operationQueues.filter(q=>q.tone==="alert" && !["unassigned","pickup-second","pickup-third","delayed","refused","osd"].includes(q.key));
export function alertOptions(shipments:boolean):FilterOption[] {
  return [{value:"hazmat",label:"Hazardous Material"},...flagOptions,...(shipments ? [...automaticQueues.map(q=>({value:"queue:"+q.key,label:q.label})),{value:"cancelled",label:"Shipment Cancelled"}] : [])];
}
export function recordAlerts(record:SearchRecord, shipment?:ShipmentRecord, today="") {
  const result = new Set<string>(storedOperationFlags(record.scheduleDetails).map(flag=>"flag:"+flag));
  const accessorials = storedAccessorials(record.accessorials) ?? rating(record)?.input.accessorials ?? [];
  if(accessorials.includes("hazmat")) result.add("hazmat");
  if(shipment) {
    if(shipment.status==="CANCELLED") result.add("cancelled");
    for(const queue of automaticQueues) if(matchesOperationQueue(queue,shipment,today)) result.add("queue:"+queue.key);
  }
  return result;
}
export function matchesRecordFilters(record:SearchRecord, filters:SearchFilters, shipment?:ShipmentRecord, today="") {
  if(filters.assignment && (record.assignedToId ?? missingValue)!==filters.assignment) return false;
  if(filters.customer && record.customerId!==filters.customer) return false;
  if(filters.carrier && carrierValue(record)!==filters.carrier) return false;
  if(filters.serviceLevel && serviceValue(record)!==filters.serviceLevel) return false;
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
  return {
    assignment:[{value:missingValue,label:"Unassigned"},...options(assignment,filters.assignment)],
    customer:options(customers,filters.customer),
    carrier:[{value:missingValue,label:"No Carrier"},...options(carriers,filters.carrier)],
    serviceLevel:[{value:missingValue,label:"Not Specified"},...options(services,filters.serviceLevel)],
  };
}
