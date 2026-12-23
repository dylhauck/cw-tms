"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useId, useState } from "react";

type QueueRow = { label: string; count: number | null; href: string; tone: string };
export type OperationsRow = QueueRow & { key: string; children?: QueueRow[] };
const number = new Intl.NumberFormat("en-US");

function RowValue({ row }: { row: QueueRow }) {
  return <><span>{row.label}</span><b className={"cw-ops-count " + (row.count ? "cw-ops-count-" + row.tone : "cw-ops-count-empty")}>{row.count === null ? "—" : number.format(row.count)}</b></>;
}

export default function OperationsPanelRows({ rows }: { rows: OperationsRow[] }) {
  const id = useId();
  const [expanded, setExpanded] = useState<string[]>([]);
  return <div className="cw-ops-rows">{rows.map(row => {
    const open = expanded.includes(row.key);
    const hasChildren = !!row.children?.length;
    const childId = id + "-" + row.key;
    return <div className="cw-ops-row-group" key={row.key}>
      <div className="cw-ops-parent">
        {hasChildren && <button type="button" className="cw-ops-expand" aria-label={(open ? "Collapse " : "Expand ") + row.label} aria-expanded={open} aria-controls={childId} onClick={()=>setExpanded(current=>current.includes(row.key)?current.filter(key=>key!==row.key):[...current,row.key])}>
          {open ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
        </button>}
        {row.count === null ? <div className="cw-ops-row"><RowValue row={row}/></div> : <Link className="cw-ops-row" href={row.href}><RowValue row={row}/></Link>}
      </div>
      {hasChildren && <div id={childId} className="cw-ops-children" hidden={!open}>
        {row.children!.map(child => child.count === null ? <div key={child.href} className="cw-ops-row"><RowValue row={child}/></div> : <Link key={child.href} className="cw-ops-row" href={child.href}><RowValue row={child}/></Link>)}
      </div>}
    </div>;
  })}</div>;
}
