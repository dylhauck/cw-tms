"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

type Props = {
  pathname:string;
  shipment:boolean;
  clearHref:string;
  dateSummary:string;
  children:ReactNode;
};

export default function RecordSearchForm({pathname,shipment,clearHref,dateSummary,children}:Props) {
  const [advanced,setAdvanced]=useState(true);
  return <form action={pathname} method="get" className="cw-record-search-filters cw-search-panel" data-advanced={advanced?"shown":"hidden"}>
    {children}
    <div className="cw-search-footer">
      <span>{dateSummary}</span>
      <div className="cw-search-filter-actions">
        {shipment&&<>
          <button type="button" className="cw-secondary" aria-expanded={advanced} onClick={()=>setAdvanced(value=>!value)}>{advanced?"Hide Advanced":"Show Advanced"}</button>
          <button type="button" className="cw-secondary cw-export-placeholder" disabled title="Excel export will be available in a future update">Export to Excel</button>
        </>}
        <Link href={clearHref} className="cw-secondary">Clear Fields</Link>
        <button type="submit" className="cw-primary">Search</button>
      </div>
    </div>
  </form>;
}
