import Link from "next/link";
import SearchableFilterField from "./SearchableFilterField";
import { additionalReferenceFields } from "@/lib/shipment-references";
import { shipmentStatusOptions, quoteStatusOptions } from "@/lib/search-statuses";
import { alertSelections, alertOptions, recordFilterHref, type FilterOption, type SearchFilters, type buildRecordFilterOptions } from "@/lib/record-search-filters";

function SelectField({name,label,placeholder,options,value}:{name:string;label:string;placeholder:string;options:FilterOption[];value?:string}) {
  return <SearchableFilterField name={name} label={label} placeholder={placeholder} options={options} selected={value?[value]:[]}/>;
}
function TextField({name,label,value,placeholder,type="text"}:{name:string;label:string;value?:string;placeholder?:string;type?:string}) {
  return <label className="cw-search-field"><span>{label}</span><input name={name} type={type} defaultValue={value||""} placeholder={placeholder}/></label>;
}
const choices=(values:string[][])=>values.map(([value,label])=>({value,label}));
export default function RecordSearchFilters({pathname,filters,base,modes,options,selectedStatuses}:{
  pathname:"/dashboard/shipments"|"/dashboard/quotes"; filters:SearchFilters; base:Record<string,string>; modes:FilterOption[]; options:ReturnType<typeof buildRecordFilterOptions>; selectedStatuses:string[];
}) {
  const shipment=pathname==="/dashboard/shipments";
  const selectedAlerts=alertSelections(filters);
  const alerts=alertOptions(shipment);
  const statusOptions=[...(shipment?shipmentStatusOptions:quoteStatusOptions)];
  for(const value of selectedStatuses) if(!statusOptions.some(o=>o.value===value))statusOptions.push({value,label:"Current Operations Queue"});
  return <form action={pathname} method="get" className="cw-record-search-filters cw-search-panel">
    <input type="hidden" name="statusSelection" value="1"/>
    {filters.q&&<div className="cw-search-query"><TextField name="q" label="Quick Search" value={filters.q} placeholder="Shipment number, reference or company"/></div>}
    {Object.entries(base).filter(([,value])=>value).map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
    <div className="cw-search-columns">
      <div className="cw-search-column">
        <SelectField name="carrier" label="Carrier" placeholder="All Carriers" options={options.carrier} value={filters.carrier}/>
        <SelectField name="customer" label="Customer" placeholder="All Customers" options={options.customer} value={filters.customer}/>
        <SelectField name="assignment" label="Assignments" placeholder="All Assignees" options={options.assignment} value={filters.assignment}/>
        <SelectField name="dateType" label="Date Type" placeholder="Entry Date" options={choices([["pickup","Pickup Date"],["delivery","Delivery Date"]])} value={filters.dateType}/>
        <SelectField name="dateRange" label="Date Range" placeholder="All Time" options={choices([["7","Last 7 Days"],["14","Last 14 Days"],["30","Last 30 Days"],["60","Last 60 Days"],["90","Last 90 Days"],["365","Last Year"],["custom","Custom Range"]])} value={filters.dateRange}/>
        <div className="cw-search-pair"><TextField name="dateFrom" label="From (custom range)" type="date" value={filters.dateFrom}/><TextField name="dateTo" label="To (custom range)" type="date" value={filters.dateTo}/></div>
        {!shipment&&<>
        <h3>All Stops</h3>
        <div className="cw-search-pair cw-search-stops">
          <div className="cw-search-column">
            <h4>Origin</h4>
            <TextField name="originCompany" label="Company" value={filters.originCompany} placeholder="Origin company"/>
            <TextField name="originZip" label="Zip Code" value={filters.originZip} placeholder="Origin ZIP"/>
          </div>
          <div className="cw-search-column">
            <h4>Destination</h4>
            <TextField name="destinationCompany" label="Company" value={filters.destinationCompany} placeholder="Destination company"/>
            <TextField name="destinationZip" label="Zip Code" value={filters.destinationZip} placeholder="Destination ZIP"/>
          </div>
        </div>
        </>}
      </div>
      <div className="cw-search-column">
        <TextField name="shipmentIds" label={shipment?"Shipment IDs":"Quote IDs"} value={filters.shipmentIds} placeholder="Separate multiple IDs with commas"/>
        <SelectField name="mode" label="Shipment Type" placeholder="All Shipment Types" options={modes} value={filters.mode}/>
        <SearchableFilterField name="statusChoice" label="Status" placeholder={shipment?"All Shipments":"All Quotes"} options={statusOptions.filter(option=>option.value!=="all")} selected={selectedStatuses.filter(value=>value!=="all")} multiple/>
        <SearchableFilterField name="alert" label="Alerts" placeholder="All Alerts" options={alerts} selected={selectedAlerts} multiple/>
        <SelectField name="serviceLevel" label="Service Level" placeholder="All Service Levels" options={options.serviceLevel} value={filters.serviceLevel}/>
      </div>
      <div className="cw-search-column">
        {!shipment&&<>
          <div className="cw-search-checks">
            <label><input type="checkbox" name="guaranteedOnly" value="1" defaultChecked={filters.guaranteedOnly==="1"}/>Guaranteed Only</label>
            <label><input type="checkbox" name="volumeOnly" value="1" defaultChecked={filters.volumeOnly==="1"}/>Volume Only</label>
          </div>
          <h3>Quote Information</h3>
        </>}
        <div className="cw-search-pair"><SelectField name="referenceType" label="Reference Type" placeholder="Any" options={choices([["shipment",shipment?"Shipment Number":"Quote Number"],["po","Customer PO"],["shipper","Shipper Reference"],["release","Load Release"],["pickup","Linehaul Pickup"],...(shipment?[["pro","PRO Number"],["bol","BOL Number"],["tracking","Tracking Number"],["container","Container Number"],["quote","Quote Number"]]:[]),...additionalReferenceFields.map(({key,label})=>[key,label])])} value={filters.referenceType}/><TextField name="reference" label="Reference" value={filters.reference}/></div>
        {shipment&&<TextField name="pro" label="PRO Numbers" value={filters.pro}/>}
        <TextField name="po" label="Customer PO" value={filters.po}/>
        <TextField name="shipperRef" label="Shipper Reference" value={filters.shipperRef}/>
        <TextField name="tariff" label="Tariff" value={filters.tariff}/>
      </div>
      {shipment&&<section className="cw-search-stop-section" aria-label="All Stops">
        <h3>All Stops</h3>
        <div className="cw-search-stops cw-search-stop-grid">
          <div className="cw-search-column">
            <h4>Origin</h4>
            <TextField name="originCompany" label="Company" value={filters.originCompany} placeholder="Origin company"/>
            <TextField name="originZip" label="Zip Code" value={filters.originZip} placeholder="Origin ZIP"/>
          </div>
          <div className="cw-search-column">
            <h4>Destination</h4>
            <TextField name="destinationCompany" label="Company" value={filters.destinationCompany} placeholder="Destination company"/>
            <TextField name="destinationZip" label="Zip Code" value={filters.destinationZip} placeholder="Destination ZIP"/>
          </div>
        </div>
      </section>}
    </div>
    <div className="cw-search-footer"><span>{filters.dateRange&&filters.dateRange!=="all"?"Date range applied":"All dates"}</span><div className="cw-search-filter-actions"><Link href={recordFilterHref(pathname,{},shipment&&!base.queue?{status:"all"}:base)} className="cw-secondary">Clear Fields</Link><button type="submit" className="cw-primary">Search</button></div></div>
  </form>;
}
