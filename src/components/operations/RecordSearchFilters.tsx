import ShipmentFilterPicker from "./ShipmentFilterPicker";
import Link from "next/link";
import { ChevronDown, Search, Package, Users, CalendarDays, Tags, X } from "lucide-react";
import type { ReactNode } from "react";
import { operationQueue } from "@/lib/operations-queues";
import RecordSearchForm from "./RecordSearchForm";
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
type FilterProps = {pathname:"/dashboard/shipments" | "/dashboard/quotes";filters:SearchFilters;base:Record<string,string>;modes:FilterOption[];options:ReturnType<typeof buildRecordFilterOptions>;selectedStatuses:string[]};
const dates=choices([["pickup","Pickup Date"],["delivery","Delivery Date"]]);
const ranges=choices([["7","Last 7 Days"],["14","Last 14 Days"],["30","Last 30 Days"],["60","Last 60 Days"],["90","Last 90 Days"],["365","Last Year"],["custom","Custom Range"]]);
const references=choices([["shipment","Shipment Number"],["po","Customer PO"],["shipper","Shipper Reference"],["release","Load Release"],["pickup","Linehaul Pickup"],["pro","PRO Number"],["bol","BOL Number"],["tracking","Tracking Number"],["container","Container Number"],["quote","Quote Number"],...additionalReferenceFields.map(({key,label})=>[key,label])]);
function FilterGroup({title,icon,open,children}:{title:string;icon:ReactNode;open:boolean;children:ReactNode}){
  return <details className="cw-shipment-filter-group" open={open}><summary>{icon}<span>{title}</span><ChevronDown size={15} className="cw-filter-chevron" aria-hidden="true"/></summary><div className="cw-search-column cw-shipment-filter-body">{children}</div></details>;
}
function ShipmentSelectField({name,label,placeholder,options,value}:{name:string;label:string;placeholder:string;options:FilterOption[];value?:string}){
  return <ShipmentFilterPicker name={name} label={label} placeholder={placeholder} options={options} selected={value?[value]:[]}/>;
}
function ShipmentFilters({filters,base,modes,options,selectedStatuses}:FilterProps){
  const pathname="/dashboard/shipments";
  const selectedAlerts=alertSelections(filters),alerts=alertOptions(true);
  const statuses=[...shipmentStatusOptions];
  for(const value of selectedStatuses)if(!statuses.some(o=>o.value===value))statuses.push({value,label:value==="billing-candidates"?"Ready for Billing":"Current Operations Queue"});
  const label=(values:FilterOption[],value:string)=>values.find(o=>o.value===value)?.label??value;
  const removeHref=(keys:(keyof SearchFilters)[],nextStatuses=selectedStatuses,nextBase=base,nextAlerts=selectedAlerts)=>{
    const next={...filters,alert:nextAlerts};
    for(const key of keys)delete next[key];
    const query=new URLSearchParams(recordFilterHref(pathname,next,nextBase).split("?")[1]??"");
    query.set("statusSelection","1");
    for(const status of nextStatuses)if(status!=="all")query.append("statusChoice",status);
    if(!next.q)query.delete("global");
    return pathname+"?"+query.toString();
  };
  const tags:{label:string;href:string}[]=[];
  function tag(key:keyof SearchFilters,title:string,values?:FilterOption[],also:(keyof SearchFilters)[]=[]){
    const value=filters[key];
    if(typeof value==="string"&&value&&value!=="all")tags.push({label:title+": "+(values?label(values,value):value==="1"?"Yes":value),href:removeHref([key,...also])});
  }
  tag("q","Quick search");tag("shipmentIds","Shipment IDs");tag("mode","Type",modes);tag("serviceLevel","Service",options.serviceLevel);tag("tariff","Tariff");
  tag("customer","Customer",options.customer);tag("carrier","Carrier",options.carrier);tag("assignment","Assigned",options.assignment);
  tag("dateType","Date type",dates);tag("dateRange","Date range",ranges,["dateFrom","dateTo"]);tag("dateFrom","From");tag("dateTo","To");
  tag("originCompany","Origin");tag("originZip","Origin ZIP");tag("destinationCompany","Destination");tag("destinationZip","Destination ZIP");tag("stopCompany","Any stop");tag("stopZip","Any stop ZIP");
  tag("referenceType","Reference type",references);tag("reference","Reference");tag("pro","PRO");tag("po","PO");tag("shipperRef","Shipper reference");
  tag("guaranteedOnly","Guaranteed only");tag("volumeOnly","Volume only");tag("noPodOnly","No POD only");
  for(const status of selectedStatuses.filter(s=>s!=="all")){
    const remaining=selectedStatuses.filter(s=>s!==status);
    tags.push({label:"Status: "+label(statuses,status),href:removeHref([],remaining.length?remaining:["all"],{...base,status:"all",stage:"",queue:""})});
  }
  if(base.queue)tags.push({label:"Queue: "+(operationQueue(base.queue)?.label??base.queue),href:removeHref([],selectedStatuses,{...base,queue:""})});
  for(const alert of selectedAlerts)tags.push({label:"Alert: "+label(alerts,alert),href:removeHref([],selectedStatuses,base,selectedAlerts.filter(a=>a!==alert))});
  const scheduleOpen=!!(filters.dateType||filters.dateRange&&filters.dateRange!=="all"||filters.dateFrom||filters.dateTo||filters.originCompany||filters.originZip||filters.destinationCompany||filters.destinationZip||filters.stopCompany||filters.stopZip);
  const referenceOpen=!!(filters.referenceType||filters.reference||filters.pro||filters.po||filters.shipperRef||selectedAlerts.length||filters.guaranteedOnly||filters.volumeOnly||filters.noPodOnly);
  return <section className="cw-command-section cw-shipment-search">
    <header className="cw-command-section-heading"><div><h2><Search size={19} aria-hidden="true"/>Search &amp; Filters</h2><p>Open a category to refine your shipment results.</p></div></header>
    {tags.length>0&&<div className="cw-shipment-filter-tags" aria-label="Applied filters">{tags.map((tag,i)=><Link key={i} href={tag.href} aria-label={"Remove "+tag.label}>{tag.label}<X size={13} aria-hidden="true"/></Link>)}</div>}
    <form action={pathname} method="get">
      <input type="hidden" name="statusSelection" value="1"/>
      {Object.entries(base).filter(([,value])=>value).map(([key,value])=><input key={key} type="hidden" name={key} value={value}/>)}
      <div className="cw-shipment-filter-grid">
        <FilterGroup title="Shipment Details" icon={<Package size={17} aria-hidden="true"/>} open>
          <TextField name="q" label="Quick Search" value={filters.q} placeholder="Shipment, reference or company"/>
          <TextField name="shipmentIds" label="Shipment IDs" value={filters.shipmentIds} placeholder="Separate IDs with commas"/>
          <ShipmentSelectField name="mode" label="Shipment Type" placeholder="All Shipment Types" options={modes} value={filters.mode}/>
          <ShipmentFilterPicker name="statusChoice" label="Status" placeholder="All Shipments" options={statuses.filter(o=>o.value!=="all")} selected={selectedStatuses.filter(s=>s!=="all")} multiple/>
          <ShipmentSelectField name="serviceLevel" label="Service Level" placeholder="All Service Levels" options={options.serviceLevel} value={filters.serviceLevel}/>
          <TextField name="tariff" label="Tariff" value={filters.tariff}/>
        </FilterGroup>
        <FilterGroup title="Parties & Assignment" icon={<Users size={17} aria-hidden="true"/>} open>
          <ShipmentSelectField name="customer" label="Customer" placeholder="All Customers" options={options.customer} value={filters.customer}/>
          <ShipmentSelectField name="carrier" label="Carrier" placeholder="All Carriers" options={options.carrier} value={filters.carrier}/>
          <ShipmentSelectField name="assignment" label="Assigned Staff" placeholder="All Assignees" options={options.assignment} value={filters.assignment}/>
        </FilterGroup>
        <FilterGroup title="Schedule & Locations" icon={<CalendarDays size={17} aria-hidden="true"/>} open={scheduleOpen}>
          <ShipmentSelectField name="dateType" label="Date Type" placeholder="Entry Date" options={dates} value={filters.dateType}/>
          <ShipmentSelectField name="dateRange" label="Date Range" placeholder="All Time" options={ranges} value={filters.dateRange}/>
          <div className="cw-search-pair"><TextField name="dateFrom" label="Custom From" type="date" value={filters.dateFrom}/><TextField name="dateTo" label="Custom To" type="date" value={filters.dateTo}/></div>
          <h3>Origin</h3><TextField name="originCompany" label="Company" value={filters.originCompany}/><TextField name="originZip" label="ZIP Code" value={filters.originZip}/>
          <h3>Destination</h3><TextField name="destinationCompany" label="Company" value={filters.destinationCompany}/><TextField name="destinationZip" label="ZIP Code" value={filters.destinationZip}/>
          {(filters.stopCompany||filters.stopZip)&&<><TextField name="stopCompany" label="Any Stop Company" value={filters.stopCompany}/><TextField name="stopZip" label="Any Stop ZIP" value={filters.stopZip}/></>}
        </FilterGroup>
        <FilterGroup title="References & Alerts" icon={<Tags size={17} aria-hidden="true"/>} open={referenceOpen}>
          <ShipmentSelectField name="referenceType" label="Reference Type" placeholder="Any" options={references} value={filters.referenceType}/>
          <TextField name="reference" label="Reference" value={filters.reference}/>
          <TextField name="pro" label="PRO Numbers" value={filters.pro}/>
          <TextField name="po" label="Customer PO" value={filters.po}/>
          <TextField name="shipperRef" label="Shipper Reference" value={filters.shipperRef}/>
          <ShipmentFilterPicker name="alert" label="Alerts" placeholder="All Alerts" options={alerts} selected={selectedAlerts} multiple/>
          <div className="cw-shipment-filter-checks">{[["guaranteedOnly","Guaranteed Only"],["volumeOnly","Volume Only"],["noPodOnly","No POD Only"]].map(([key,title])=><label key={key}><input type="checkbox" name={key} value="1" defaultChecked={filters[key as keyof SearchFilters]==="1"}/>{title}</label>)}</div>
        </FilterGroup>
      </div>
      <div className="cw-shipment-filter-footer"><span>{tags.length} applied {tags.length===1?"filter":"filters"}</span><div><Link href="/dashboard/shipments?status=all" className="cw-secondary">Clear Filters</Link><a href="#shipment-results" className="cw-secondary">Results &amp; Export</a><button type="submit" className="cw-primary"><Search size={15} aria-hidden="true"/> Search</button></div></div>
    </form>
  </section>;
}

export default function RecordSearchFilters({pathname,filters,base,modes,options,selectedStatuses}:{
  pathname:"/dashboard/shipments"|"/dashboard/quotes"; filters:SearchFilters; base:Record<string,string>; modes:FilterOption[]; options:ReturnType<typeof buildRecordFilterOptions>; selectedStatuses:string[];
}) {
  if(pathname==="/dashboard/shipments")return <ShipmentFilters {...{pathname,filters,base,modes,options,selectedStatuses}}/>;
  const shipment=false;
  const selectedAlerts=alertSelections(filters);
  const alerts=alertOptions(shipment);
  const statusOptions=[...(shipment?shipmentStatusOptions:quoteStatusOptions)];
  for(const value of selectedStatuses) if(!statusOptions.some(o=>o.value===value))statusOptions.push({value,label:"Current Operations Queue"});
  return <RecordSearchForm pathname={pathname} shipment={shipment} initialAdvanced={shipment&&filters.advanced==="shown"} clearHref={recordFilterHref(pathname,{},shipment&&!base.queue?{status:"all"}:base)} dateSummary={filters.dateRange&&filters.dateRange!=="all"?"Date range applied":"All dates"}>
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
        <div className={"cw-search-pair"+(shipment?" cw-search-advanced":"")}><TextField name="dateFrom" label="From (custom range)" type="date" value={filters.dateFrom}/><TextField name="dateTo" label="To (custom range)" type="date" value={filters.dateTo}/></div>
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
      {shipment&&<section className="cw-search-stop-section cw-search-advanced" aria-label="All Stops">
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
  </RecordSearchForm>;
}
