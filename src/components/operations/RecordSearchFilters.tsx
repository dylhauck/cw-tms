import Link from "next/link";
import { alertSelections, alertOptions, recordFilterHref, type FilterOption, type SearchFilters, type buildRecordFilterOptions } from "@/lib/record-search-filters";

export default function RecordSearchFilters({pathname,filters,base,modes,options}:{
  pathname:"/dashboard/shipments"|"/dashboard/quotes"; filters:SearchFilters; base:Record<string,string>; modes:FilterOption[]; options:ReturnType<typeof buildRecordFilterOptions>;
}) {
  const selectedAlerts=alertSelections(filters);
  const alerts=alertOptions(pathname==="/dashboard/shipments");
  const fields=[
    {name:"mode",label:"Shipment Type",placeholder:"All Shipment Types",options:modes,value:filters.mode},
    {name:"assignment",label:"Assignment",placeholder:"All Assignees",options:options.assignment,value:filters.assignment},
    {name:"carrier",label:"Carrier",placeholder:"All Carriers",options:options.carrier,value:filters.carrier},
    {name:"customer",label:"Customer",placeholder:"All Customers",options:options.customer,value:filters.customer},
    {name:"serviceLevel",label:"Service Level",placeholder:"All Service Levels",options:options.serviceLevel,value:filters.serviceLevel},
  ];
  return <form action={pathname} method="get" className="cw-record-search-filters">
    {Object.entries(base).filter(([,value])=>value).map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
    {fields.map(field=><label className="cw-search-field" key={field.name}>
      <span>{field.label}</span><select name={field.name} defaultValue={field.value||""}><option value="">{field.placeholder}</option>{field.options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select>
    </label>)}
    <div className="cw-search-field"><span>Alerts</span>
      <details className="cw-search-alerts">
        <summary>{selectedAlerts.length?selectedAlerts.length+" selected":"All Alerts"}</summary>
        <div className="cw-search-alert-options"><p>Match any selected alert</p>
          {alerts.map(alert=><label key={alert.value}><input type="checkbox" name="alert" value={alert.value} defaultChecked={selectedAlerts.includes(alert.value)}/>{alert.label}</label>)}
        </div>
      </details>
    </div>
    <div className="cw-search-filter-actions"><button type="submit" className="cw-primary">Apply Filters</button><Link href={recordFilterHref(pathname,{},base)} className="cw-secondary">Clear Filters</Link></div>
  </form>;
}
