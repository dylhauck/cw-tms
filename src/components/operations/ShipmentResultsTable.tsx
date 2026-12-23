"use client";

import Link from "next/link";
import { useState } from "react";
import { RefreshCw, MapPin, ClipboardList, MessageSquare } from "lucide-react";

export type ResultCell={text:string;detail?:string;title?:string;sort:string|number|null};
export type ShipmentResultRow={id:string;href:string;isLost:boolean;cells:ResultCell[]};
const columns=["Shipment Type","Shipment ID","Created By","Customer","Ship Date","Delivery Date","From City","From State","To City","To State","Carrier","PRO Number","Status","Last Update","Handling Units","Weight","Total Buy","Total Sell","Margin"];
const shipmentActions=[
  {label:"Update Tracking",icon:RefreshCw},
  {label:"Location History",icon:MapPin},
  {label:"Activity Log",icon:ClipboardList},
  {label:"Send Message",icon:MessageSquare},
];
const numericColumns=new Set([14,15,16,17,18]);
const collator=new Intl.Collator("en-US",{numeric:true,sensitivity:"base"});

export default function ShipmentResultsTable({rows}:{rows:ShipmentResultRow[]}) {
  const [sort,setSort]=useState<{index:number;direction:1|-1}|null>(null);
  const [selected,setSelected]=useState<string[]>([]);
  const allSelected=rows.length>0&&rows.every(row=>selected.includes(row.id));
  const displayed=sort?[...rows].sort((a,b)=>{
    const x=a.cells[sort.index]?.sort,y=b.cells[sort.index]?.sort;
    if(x==null)return y==null?0:1;
    if(y==null)return -1;
    return sort.direction*(typeof x==="number"&&typeof y==="number"?x-y:collator.compare(String(x),String(y)));
  }):rows;
  function toggle(id:string) {
    setSelected(previous=>previous.includes(id)?previous.filter(value=>value!==id):[...previous,id]);
  }
  return <div className="cw-table-scroll">
    <table className="cw-table cw-record-list-table cw-shipment-results-table">
      <thead><tr>
        <th scope="col" className="cw-shipment-select"><input type="checkbox" aria-label="Select all displayed shipments" checked={allSelected} disabled={!rows.length} onChange={()=>setSelected(allSelected?[]:rows.map(row=>row.id))}/></th>
        {columns.map((label,index)=><th key={label} scope="col" aria-sort={sort?.index===index?(sort.direction===1?"ascending":"descending"):"none"} className={numericColumns.has(index)?"cw-shipment-list-number":undefined}>
          <button type="button" className="cw-shipment-sort" onClick={()=>setSort(previous=>({index,direction:previous?.index===index&&previous.direction===1?-1:1}))}>
            <span>{label}</span><span aria-hidden="true" className="cw-shipment-sort-icon">{sort?.index===index?(sort.direction===1?"↑":"↓"):"↕"}</span>
          </button>
        </th>)}
        <th scope="col">Actions</th>
      </tr></thead>
      <tbody>{displayed.map(row=><tr key={row.id} className={selected.includes(row.id)?"cw-shipment-row-selected":undefined}>
        <td className="cw-shipment-select"><input type="checkbox" aria-label={"Select shipment "+row.cells[1].text} checked={selected.includes(row.id)} onChange={()=>toggle(row.id)}/></td>
        {row.cells.map((cell,index)=><td key={columns[index]} title={cell.title} className={numericColumns.has(index)?"cw-shipment-list-number":undefined}>
          {index===1?<Link className="cw-text-link" href={row.href}>{cell.text}</Link>:cell.text}
          {cell.detail&&<div className="cw-shipment-list-stop-time">{cell.detail}</div>}
        </td>)}
        <td><div className="cw-shipment-row-actions">
          {shipmentActions.map(({label,icon:Icon})=><button key={label} type="button" className="cw-shipment-action-icon" aria-label={label+" — "+row.cells[1].text} aria-disabled="true" title={label+" (coming soon)"}><Icon size={16} aria-hidden="true"/></button>)}
        </div></td>
      </tr>)}</tbody>
    </table>
  </div>;
}
