export const shipmentStatusOptions = [
  {value:"all",label:"All Shipments"},
  {value:"active",label:"Active"},
  {value:"booked",label:"Booked"},
  {value:"dispatched",label:"Dispatched"},
  {value:"in-transit",label:"In Transit"},
  {value:"out-for-delivery",label:"Out for Delivery"},
  {value:"delivered",label:"Delivered"},
  {value:"completed",label:"Completed"},
  {value:"cancelled",label:"Cancelled"},
  {value:"lost",label:"Lost"},
];
export const quoteStatusOptions = [
  {value:"all",label:"All Quotes"}, {value:"pending",label:"Pending"}, {value:"lost",label:"Lost"},
];
export type StatusQuery = {statusChoice?:string|string[]; statusSelection?:string};
export function selectedSearchStatuses(query:StatusQuery, fallback:string, allowed:readonly {value:string}[]) {
  const values=Array.isArray(query.statusChoice)?query.statusChoice:query.statusChoice?[query.statusChoice]:[];
  const valid=new Set(allowed.map(item=>item.value));
  valid.add(fallback);
  const selected=[...new Set(values.filter(value=>valid.has(value)))];
  if(query.statusSelection==="1" || selected.length) {
    if(!selected.length || selected.includes("all")) return ["all"];
    return selected;
  }
  return [fallback];
}
