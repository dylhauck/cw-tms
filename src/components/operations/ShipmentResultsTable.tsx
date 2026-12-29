"use client";

import Link from "next/link";
import { useState } from "react";
import { RefreshCw, MapPin, ClipboardList, MessageSquare, Download, Columns3, ChevronDown } from "lucide-react";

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

const PAGE_SIZE=25;
const number=new Intl.NumberFormat("en-US");
const statusClass=(label:string)=>"cw-result-status cw-result-status-"+label.toLowerCase().replaceAll(" ","-");
export default function ShipmentResultsTable({rows}:{rows:ShipmentResultRow[]}) {
  const [sort,setSort]=useState<{index:number;direction:1|-1}|null>(null);
  const [selected,setSelected]=useState<string[]>([]);
  const [visible,setVisible]=useState(columns.map((_,i)=>i));
  const [page,setPage]=useState(1);
  const [exporting,setExporting]=useState(false),[exportError,setExportError]=useState("");
  const displayed=sort?[...rows].sort((a,b)=>{
    const x=a.cells[sort.index]?.sort,y=b.cells[sort.index]?.sort;
    if(x==null)return y==null?0:1;
    if(y==null)return -1;
    return sort.direction*(typeof x==="number"&&typeof y==="number"?x-y:collator.compare(String(x),String(y)));
  }):rows;
  const pages=Math.max(1,Math.ceil(rows.length/PAGE_SIZE)),current=Math.min(page,pages);
  const pageRows=displayed.slice((current-1)*PAGE_SIZE,current*PAGE_SIZE);
  const allSelected=pageRows.length>0&&pageRows.every(row=>selected.includes(row.id));
  const selectedCount=rows.filter(row=>selected.includes(row.id)).length;
  const visibleColumns=columns.map((label,index)=>({label,index})).filter(col=>visible.includes(col.index));
  function toggle(id:string){setSelected(previous=>previous.includes(id)?previous.filter(value=>value!==id):[...previous,id]);}
  function togglePage(){const ids=pageRows.map(row=>row.id);setSelected(previous=>allSelected?previous.filter(id=>!ids.includes(id)):[...new Set([...previous,...ids])]);}
  async function exportExcel(){
    if(exporting||!rows.length)return;
    setExporting(true);setExportError("");
    try{
      const ExcelJS=(await import("exceljs")).default;
      const book=new ExcelJS.Workbook();book.creator="CW Worldwide TMS";
      const sheet=book.addWorksheet("Shipments",{views:[{state:"frozen",ySplit:1}]});
      sheet.columns=visibleColumns.map(({label,index})=>({header:label,key:String(index),width:Math.max(16,label.length+5)}));
      const exportRows=selectedCount?displayed.filter(row=>selected.includes(row.id)):displayed;
      for(const row of exportRows)sheet.addRow(visibleColumns.map(({index})=>{
        const cell=row.cells[index];
        return numericColumns.has(index)&&typeof cell.sort==="number"?cell.sort:cell.detail?cell.text+" | "+cell.detail:cell.text;
      }));
      visibleColumns.forEach(({index},i)=>{if(index>=16)sheet.getColumn(i+1).numFmt='"$"#,##0.00;[Red]("$"#,##0.00)';});
      sheet.getRow(1).font={bold:true,color:{argb:"FFFFFFFF"}};
      sheet.getRow(1).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF29333C"}};
      sheet.autoFilter={from:{row:1,column:1},to:{row:Math.max(1,sheet.rowCount),column:visibleColumns.length}};
      const buffer=await book.xlsx.writeBuffer();
      const bytes=new Uint8Array(buffer as unknown as ArrayBuffer);
      const url=URL.createObjectURL(new Blob([bytes],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}));
      const link=document.createElement("a");link.href=url;link.download="cw-shipments.xlsx";document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch{setExportError("Excel export failed. Please retry.");}finally{setExporting(false);}
  }
  return <section id="shipment-results" className="cw-command-section cw-shipment-results-panel">
    <div className="cw-shipment-results-toolbar">
      <div><h2>Shipment Results</h2><p>{number.format(rows.length)} matching {rows.length===1?"shipment":"shipments"} · {number.format(selectedCount)} selected</p></div>
      <div className="cw-shipment-toolbar-actions">
        {selectedCount>0&&<button type="button" className="cw-secondary" onClick={()=>setSelected([])}>Clear Selection</button>}
        <details className="cw-shipment-column-picker">
          <summary className="cw-secondary"><Columns3 size={15} aria-hidden="true"/> Columns <ChevronDown size={13} aria-hidden="true"/></summary>
          <div className="cw-shipment-column-options">
            <div><strong>Visible columns</strong><button className="cw-text-link" type="button" onClick={()=>setVisible(columns.map((_,i)=>i))}>Reset</button></div>
            {columns.map((label,index)=><label key={label}><input type="checkbox" checked={visible.includes(index)} disabled={index===1} onChange={()=>setVisible(old=>old.includes(index)?old.filter(i=>i!==index):[...old,index])}/>{label}</label>)}
          </div>
        </details>
        <button type="button" className="cw-primary" disabled={exporting||!rows.length} onClick={exportExcel}><Download size={15} aria-hidden="true"/>{exporting?"Exporting...":"Export to Excel"+(selectedCount?" ("+selectedCount+")":"")}</button>
      </div>
    </div>
    {exportError&&<p role="alert" className="cw-shipment-export-error">{exportError}</p>}
    <div className="cw-table-scroll" tabIndex={0} aria-label="Shipment results, scroll horizontally to view all columns">
      <table className="cw-table cw-record-list-table cw-shipment-results-table" style={{minWidth:Math.max(440,visibleColumns.length*78+130)}}>
        <thead><tr>
          <th scope="col" className="cw-shipment-row-checkbox"><input type="checkbox" aria-label="Select shipments on this page" checked={allSelected} aria-checked={!allSelected&&pageRows.some(row=>selected.includes(row.id))?"mixed":allSelected} disabled={!pageRows.length} onChange={togglePage}/></th>
          {visibleColumns.map(({label,index})=><th key={label} scope="col" aria-sort={sort?.index===index?(sort.direction===1?"ascending":"descending"):"none"} className={numericColumns.has(index)?"cw-shipment-list-number":undefined}>
            <button type="button" className="cw-shipment-sort" onClick={()=>{setSort(previous=>({index,direction:previous?.index===index&&previous.direction===1?-1:1}));setPage(1);}}><span>{label}</span><span aria-hidden="true" className="cw-shipment-sort-icon">{sort?.index===index?(sort.direction===1?"↑":"↓"):"↕"}</span></button>
          </th>)}
          <th scope="col">Actions</th>
        </tr></thead>
        <tbody>{pageRows.map(row=><tr key={row.id} className={selected.includes(row.id)?"cw-shipment-row-selected":undefined}>
          <td className="cw-shipment-row-checkbox"><input type="checkbox" aria-label={"Select shipment "+row.cells[1].text} checked={selected.includes(row.id)} onChange={()=>toggle(row.id)}/></td>
          {visibleColumns.map(({label,index})=>{const cell=row.cells[index];return <td key={label} title={cell.title} className={numericColumns.has(index)?"cw-shipment-list-number":undefined}>
            {index===1?<Link className="cw-shipment-id-link" href={row.href}>{cell.text}</Link>:index===12?<span className={statusClass(cell.text)}>{cell.text}</span>:index===18&&typeof cell.sort==="number"?<span className={cell.sort>0?"cw-margin-positive":cell.sort<0?"cw-margin-negative":""}>{cell.text}</span>:cell.text}
            {cell.detail&&<div className="cw-shipment-list-stop-time">{cell.detail}</div>}
          </td>;})}
          <td><div className="cw-shipment-row-actions">{shipmentActions.map(({label,icon:Icon})=><button key={label} type="button" className="cw-shipment-action-icon" aria-label={label+" — "+row.cells[1].text} aria-disabled="true" title={label+" (coming soon)"}><Icon size={16} aria-hidden="true"/></button>)}</div></td>
        </tr>)}</tbody>
      </table>
    </div>
    {!rows.length&&<p className="p-8 text-center text-[#5F6B66]">No shipments match this filter.</p>}
    <nav className="cw-shipment-results-pagination" aria-label="Shipment result pages">
      <span>Showing {rows.length?number.format((current-1)*PAGE_SIZE+1):"0"}–{number.format(Math.min(current*PAGE_SIZE,rows.length))} of {number.format(rows.length)} results</span>
      <div><button className="cw-secondary" type="button" disabled={current<=1} onClick={()=>setPage(1)}>First</button><button className="cw-secondary" type="button" disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</button><span>Page {current} of {pages}</span><button className="cw-secondary" type="button" disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</button><button className="cw-secondary" type="button" disabled={current>=pages} onClick={()=>setPage(pages)}>Last</button></div>
    </nav>
  </section>;
}
