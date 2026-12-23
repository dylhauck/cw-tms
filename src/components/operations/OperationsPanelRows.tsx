import Link from "next/link";
import { ChevronDown } from "lucide-react";

type QueueRow = { label: string; count: number | null; href: string; tone: string };
export type OperationsRow = QueueRow & { key: string; children?: QueueRow[] };
const number = new Intl.NumberFormat("en-US");

function RowValue({ row }: { row: QueueRow }) {
  return <><span>{row.label}</span><b className={"cw-ops-count " + (row.count ? "cw-ops-count-" + row.tone : "cw-ops-count-empty")}>{row.count === null ? "—" : number.format(row.count)}</b></>;
}

export default function OperationsPanelRows({ rows }: { rows: OperationsRow[] }) {
  return <div className="cw-ops-rows">{rows.map(row => {
    const hasChildren = !!row.children?.length;
    return <div className="cw-ops-row-group" key={row.key}>
      <div className="cw-ops-parent">
        {hasChildren && <span className="cw-ops-expand" style={{cursor:"default",pointerEvents:"none"}} aria-hidden="true"><ChevronDown size={14}/></span>}
        {row.count === null ? <div className="cw-ops-row"><RowValue row={row}/></div> : <Link className="cw-ops-row" href={row.href}><RowValue row={row}/></Link>}
      </div>
      {hasChildren && <div className="cw-ops-children">
        {row.children!.map(child => child.count === null ? <div key={child.href} className="cw-ops-row"><RowValue row={child}/></div> : <Link key={child.href} className="cw-ops-row" href={child.href}><RowValue row={child}/></Link>)}
      </div>}
    </div>;
  })}</div>;
}
