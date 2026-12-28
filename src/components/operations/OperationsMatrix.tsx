"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";
import type { OperationsRow } from "./OperationsPanelRows";

export type OperationsColumn = {key:string;label:string;configured:boolean;href:string;rows:OperationsRow[]};
const format = new Intl.NumberFormat("en-US");
type Cell = Pick<OperationsRow,"label"|"count"|"href"|"tone">;
function Count({row,mode}:{row:Cell;mode:string}){
 if(row.count===null)return <span className="cw-command-unavailable" title="Service not configured" aria-label={mode+" "+row.label+": not configured"}>—</span>;
 return <Link href={row.href} className={"cw-command-count"+(row.count>0?" has-count":"")+(row.tone==="alert"&&row.count>0?" is-alert":"")} aria-label={mode+" "+row.label+": "+format.format(row.count)}>{format.format(row.count)}</Link>;
}

export function OperationsMatrix({columns}:{columns:OperationsColumn[]}){
 const rows=columns[0]?.rows??[];
 const [expanded,setExpanded]=useState<string[]>([]);
 const [showAllModes,setShowAllModes]=useState(true);
 const visible=showAllModes?columns:columns.filter(c=>["all","ltl","truckload","parcel","intermodal"].includes(c.key));
 const expandable=rows.filter(row=>row.children?.length).map(row=>row.key);
 const toggle=(key:string)=>setExpanded(old=>old.includes(key)?old.filter(v=>v!==key):[...old,key]);
 return <section className="cw-command-section">
  <header className="cw-command-section-heading"><div><h2><LayoutGrid size={19} aria-hidden="true"/>Operations Breakdown</h2><p>Compare every transportation mode in one view. Expand a status for its detailed queues.</p></div>
   <div className="cw-command-matrix-controls">
    <button type="button" className="cw-secondary" onClick={()=>setExpanded(expandable)} disabled={expandable.every(key=>expanded.includes(key))}>Expand All</button>
    <button type="button" className="cw-secondary" onClick={()=>setExpanded([])} disabled={!expanded.length}>Collapse All</button>
    <label><input type="checkbox" checked={showAllModes} onChange={e=>setShowAllModes(e.target.checked)}/> All service types</label>
   </div>
  </header>
  <div className="cw-command-matrix-scroll" tabIndex={0} aria-label="Operations by transportation mode, scroll horizontally for more services">
   <table className="cw-command-matrix">
    <thead><tr><th scope="col">Operational Status</th>{visible.map(col=><th key={col.key} scope="col">{col.configured?<Link href={col.href}>{col.label}</Link>:<span title="Service not configured">{col.label}</span>}</th>)}</tr></thead>
    <tbody>{rows.map(row=>{
      const open=expanded.includes(row.key);
      return <Fragment key={row.key}>
       <tr className="cw-command-matrix-parent">
        <th scope="row">{row.children?.length?<button type="button" className="cw-command-expand" aria-expanded={open} onClick={()=>toggle(row.key)}><ChevronRight size={15} aria-hidden="true"/>{row.label}</button>:<span className="cw-command-row-label">{row.label}</span>}</th>
        {visible.map(col=>{const cell=col.rows.find(item=>item.key===row.key);return <td key={col.key}>{cell&&<Count row={cell} mode={col.label}/>}</td>;})}
       </tr>
       {open&&row.children?.map(child=><tr className="cw-command-matrix-child" key={child.href}>
        <th scope="row">{child.label}</th>
        {visible.map(col=>{const cell=col.rows.find(item=>item.key===row.key)?.children?.find(item=>item.href.split("&mode=")[0]===child.href);return <td key={col.key}>{cell&&<Count row={cell} mode={col.label}/>}</td>;})}
       </tr>)}
      </Fragment>;
    })}</tbody>
   </table>
  </div>
  <p className="cw-command-legend">— Not configured. International includes Air and Ocean; mode counts may overlap. All counts represent the existing shipment and quote queues.</p>
 </section>;
}
