import {hazmatFields,type CommodityHazmat} from "@/lib/commodity-hazmat";
import type { ReactNode } from "react";
import { additionalReferenceFields, type AdditionalReferences } from "@/lib/shipment-references";
import { calculateLinearFeet } from "@/lib/linear-feet";
import Link from "next/link";
import { ArrowLeft, MapPin, Building2, FileText, Truck, Package, CalendarDays, Clock, CircleDollarSign, ClipboardList, Pencil, Phone, User, Mail } from "lucide-react";
import type { SavedRating } from "@/lib/rating/types";
import { shipmentAccessorialCatalog, shipmentAccessorialGroups, shipmentAccessorialColumns, type ShipmentAccessorial } from "@/lib/shipment-accessorials";
import SavedLocationMap from "./SavedLocationMap";
import { formatStopAddress, stopMapAddress, type StopAddress } from "@/lib/stop-address";

export function display(value: unknown) {
  return value === null || value === undefined || value === "" ? "—" : String(value);
}
export function money(value: unknown) {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  return Number.isFinite(n) ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n) : "—";
}
export function dateTime(value: Date | null | undefined) {
  return value ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Chicago" }).format(value) + " CT" : "—";
}
export function dateOnly(value: Date | null | undefined) {
  return value ? new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "America/Chicago" }).format(value) : "—";
}
export function nameOf(person?: { firstName: string; lastName: string } | null) {
  return person ? [person.firstName, person.lastName].filter(Boolean).join(" ") : "Unassigned";
}
export function statusLabel(status: string) {
  return ({ QUOTED: "Quoted", CONVERTED: "Converted", BOOKED: "Booked", DISPATCHED: "Dispatched",
    PICKED_UP: "Picked Up", IN_TRANSIT: "In Transit", OUT_FOR_DELIVERY: "Out for Delivery",
    DELIVERED: "Delivered", COMPLETED: "Completed", LOST: "Lost", CANCELLED: "Cancelled" } as Record<string,string>)[status] || status.replaceAll("_", " ");
}
const icons = { customer: Building2, references: FileText, stop: MapPin, freight: Package, dates: CalendarDays, carrier: Truck, pricing: CircleDollarSign, activity: Clock, notes: ClipboardList };
export function Panel({ title, icon, action, titleAside, children, className = "" }: {
  title: string; icon?: keyof typeof icons; action?: ReactNode; titleAside?: ReactNode; children: ReactNode; className?: string;
}) {
  const Icon = icon ? icons[icon] : null;
  return <section className={"cw-panel " + className}>
    <header className="cw-panel-header"><div className="cw-panel-heading"><h2>{Icon && <Icon size={17} aria-hidden="true" />}{title}</h2>{titleAside}</div>{action && <div className="cw-panel-action">{action}</div>}</header>
    <div className="cw-panel-body">{children}</div>
  </section>;
}
export function Fields({ items, columns = 2 }: { items: [string, ReactNode][]; columns?: number }) {
  return <dl className="cw-fields" style={{ gridTemplateColumns: "repeat(" + columns + ", minmax(0, 1fr))" }}>
    {items.map(([label, value]) => <div key={label}><dt style={label==="Mileage"?{fontWeight:400}:undefined}>{label}</dt><dd>{value ?? "—"}</dd></div>)}
  </dl>;
}
export function ShipmentReferences({ additionalReferences, shipperReference, poNumber, loadReleaseNumber, quoteNumber, expirationDate, declaredValue, carrier, linehaulPickupNumber, proNumber, action, children }: {
  additionalReferences?:AdditionalReferences;
  shipperReference?: string | null; poNumber?: string | null; loadReleaseNumber?: string | null;
  quoteNumber?: string | null; expirationDate?: string | null; declaredValue?: string | null; carrier?: string | null; linehaulPickupNumber?: string | null; proNumber?: string | null;
  action?: ReactNode; children?: ReactNode;
}) {
  return <Panel title="Shipment References" icon="references" action={action}>
    <div className="cw-reference-main">
      <Fields columns={3} items={[
        ["Shipper Reference", display(shipperReference)],
        ["Purchase Order", display(poNumber)],
        ["Load Release Number", display(loadReleaseNumber)],
        ...additionalReferenceFields.filter(({key})=>key!=="tariff"&&additionalReferences?.[key]).map(({key,label})=>[label,display(additionalReferences?.[key])] as [string,string]),
        ["Quote Number", display(quoteNumber)],
        ["Quote Expiration Date", display(expirationDate)],
        ...(declaredValue != null && declaredValue !== "" ? [["Declared Value", Number(declaredValue).toLocaleString("en-US",{style:"currency",currency:"USD"})] as [string,string]] : []),
      ]} />
    </div>
    <div className="cw-reference-carrier">
      <Fields columns={3} items={[["Carrier", display(carrier)], ["Linehaul Pickup Number", display(linehaulPickupNumber)], ["PRO Number", display(proNumber)]]} />
    </div>
    {children}
  </Panel>;
}
export function RecordToolbar({ backHref, children }: { backHref: string; children: ReactNode }) {
  return <div className="cw-record-toolbar">
    <Link href={backHref} className="cw-return-button"><ArrowLeft size={15} aria-hidden="true"/>Return to list</Link>
    <nav className="cw-record-tools" aria-label="Record actions">{children}</nav>
  </div>;
}

export function RecordHeader({ kind, number, serviceType, status, actions }: {
  kind: "Quote" | "Shipment"; number: string; serviceType: string; status: string; actions?: ReactNode;
}) {
  const steps = kind === "Quote" ? ["QUOTED", "CONVERTED"] : ["QUOTED", "BOOKED", "DISPATCHED", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "COMPLETED"];
  const visibleStatus = kind === "Shipment" && status === "PICKED_UP" ? "IN_TRANSIT" : status;
  const current = steps.indexOf(visibleStatus);
  return <div className="cw-record-header">
    <div className="cw-record-title"><h1>{serviceType.replaceAll("_", " ")}: {number}</h1>{(kind === "Quote" || current < 0) && <span className={"cw-status cw-status-" + visibleStatus.toLowerCase()}>{statusLabel(visibleStatus)}</span>}</div>
    <ol className="cw-stepper" aria-label={kind + " progress"}>{steps.map((step, index) =>
      <li key={step} className={index === current ? "current" : ""} aria-current={index === current ? "step" : undefined}>{statusLabel(step)}</li>
    )}</ol>
    <div className="cw-record-actions">{actions}</div>
  </div>;
}
export function CustomerCard({ customer, contact, assignedTo, createdBy, assignedNames }: {
  customer: { id: string; name: string; phone: string | null; email: string | null; physicalAddress: string | null; physicalAddress2: string | null; physicalCity: string | null; physicalState: string | null; physicalZip: string | null; physicalCountry: string | null };
  contact?: { firstName: string; lastName: string; email: string | null } | null;
  assignedTo?: { firstName: string; lastName: string } | null;
  assignedNames?:string[];
  createdBy?: { firstName: string; lastName: string } | null;
}) {
  const city = [customer.physicalCity, [customer.physicalState, customer.physicalZip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const email = contact?.email || customer.email;
  const lines = [customer.physicalAddress, customer.physicalAddress2, city, customer.physicalCountry !== "US" ? customer.physicalCountry : null].filter(Boolean);
  const href = "/dashboard/customers/" + customer.id;
  return <Panel title="Customer" icon="customer" className="cw-customer-card"
    action={<Link href={href + "/edit"} className="cw-customer-edit" aria-label="Edit customer" title="Edit customer"><Pencil size={15} aria-hidden="true" /></Link>}>
    <Link className="cw-customer-name" href={href}>{customer.name}</Link>
    <div className="cw-customer-contact-grid">
      <address className="cw-address">{lines.join("\n") || "No address on file"}</address>
      <div className="cw-customer-phone"><Phone size={13} aria-hidden="true" /><span>{customer.phone ? <a href={"tel:" + customer.phone.replace(/[^\d+]/g, "")}>{customer.phone}</a> : "No phone"}</span></div>
      <div className="cw-customer-contact"><User size={14} aria-hidden="true" /><span title="Customer contact">{contact ? nameOf(contact) : "No contact"}</span></div>
      <div className="cw-customer-contact"><Building2 size={14} aria-hidden="true" /><span>CW Worldwide, Inc.</span></div>
      {email && <div className="cw-customer-email"><Mail size={13} aria-hidden="true" /><a href={"mailto:" + email}>{email}</a></div>}
    </div>
    <div className="cw-customer-assignments">
      <div><strong>Assigned to:</strong> <span>{assignedNames?assignedNames.join(", ")||"Unassigned":nameOf(assignedTo)}</span></div>
      <div><strong>Created by:</strong> <span>{nameOf(createdBy)}</span></div>
    </div>
  </Panel>;
}
export function StopMapLink({ stop }: { stop: StopAddress }) {
  const mapAddress=stopMapAddress(stop);
  return mapAddress ? <SavedLocationMap title={stop.name||"Shipment stop"} address={formatStopAddress(stop)} mapAddress={mapAddress} compact/> : null;
}
export function StopCard({ title, action, children, ...stop }: StopAddress & { title: string; action?: ReactNode; children?: ReactNode }) {
  return <Panel title={title} icon="stop" titleAside={<StopMapLink stop={stop} />} action={action}>
    <div className="cw-stop"><div className="cw-field-label">Company Name &amp; Address</div><address className="cw-address">{formatStopAddress(stop) || "No address entered"}</address></div>
    {children}
  </Panel>;
}
type Freight = { pieces: number | null; pallets: number | null; pieceType: string | null; weightLbs: unknown; freightClass: string | null; nmfc: string | null; description: string | null; miles: number | null; lengthIn?: unknown; widthIn?: unknown; heightIn?: unknown; stackable?: boolean; hazmat?:CommodityHazmat|null };
export function FreightTable({ freight, rating, selectedAccessorials, bare = false, items }: { freight: Freight; items?: Freight[]; rating: SavedRating | null; selectedAccessorials?: ShipmentAccessorial[] | null; bare?: boolean }) {
  const rows=items?.length?items:[freight];
  const linearFeet=calculateLinearFeet(rows);
  const cubeOf=(f:Freight)=>[f.lengthIn,f.widthIn,f.heightIn,f.pallets].every(v=>Number(v)>0)?Number(f.lengthIn)*Number(f.widthIn)*Number(f.heightIn)*Number(f.pallets)/1728:null;
  const totalCube=rows.every(f=>cubeOf(f)!==null)?rows.reduce((n,f)=>n+(cubeOf(f)||0),0):null;
  const dims = [freight.lengthIn, freight.widthIn, freight.heightIn].map(Number);
  const hasCube = dims.every(n => Number.isFinite(n) && n > 0) && Number(freight.pallets) > 0;
  const cube = hasCube ? dims[0] * dims[1] * dims[2] * Number(freight.pallets) / 1728 : null;
  const pcf = cube && Number(freight.weightLbs) > 0 ? Number(freight.weightLbs) / cube : null;
  const headers = ["Handling Units", "Piece Type", "Pieces", "Total Weight (lbs)", "Description", "NMFC", "Class", "Hazmat", "Cube (ft³)", "PCF", "L (in)", "W (in)", "H (in)"];
  const valuesFor = (freight:Freight) => {const cube=cubeOf(freight);const pcf=cube&&Number(freight.weightLbs)>0?Number(freight.weightLbs)/cube:null;return [display(freight.pallets), display(freight.pieceType?.replaceAll("_", " ")), display(freight.pieces), display(freight.weightLbs), display(freight.description), display(freight.nmfc), display(freight.freightClass), freight.hazmat ? "Yes" : rows.some(row=>!!row.hazmat) && freight.hazmat===null ? "No" : (selectedAccessorials ?? rating?.input.accessorials) ? ((selectedAccessorials ?? rating?.input.accessorials)?.includes("hazmat") ? "Yes" : "No") : "—", cube === null ? "—" : cube.toFixed(2), pcf === null ? "—" : pcf.toFixed(2), display(freight.lengthIn), display(freight.widthIn), display(freight.heightIn)];};
  const content = <>
    <div className="cw-table-scroll"><table className="cw-table"><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((row,j)=><tr key={j}>{valuesFor(row).map((v,i)=><td key={headers[i]}>{v}</td>)}</tr>)}</tbody></table></div>
    {rows.map((row,index)=>row.hazmat&&<div key={index} className="mt-3 rounded-lg border border-[#D8DCD8] p-3"><h3 className="mb-2 font-semibold">Line Item {index+1} — Hazmat Details</h3><Fields columns={3} items={hazmatFields.map(({key,label})=>[label,display(row.hazmat?.[key])])}/></div>)}
    <div className="cw-freight-summary"><Fields columns={4} items={[["Total Handling Units", display(freight.pallets)], ["Total Pieces", display(freight.pieces)], ["Total Weight (lbs)", display(freight.weightLbs)], ["Linear Feet", display(linearFeet)], ["Total PCF", totalCube && Number(freight.weightLbs)>0 ? (Number(freight.weightLbs)/totalCube).toFixed(2) : "—"], ["Units", "in/lbs"], ["Mileage", freight.miles === null ? "—" : freight.miles + " mi"], ["Stackable", <input type="checkbox" aria-label="Stackable" checked={freight.stackable===true} readOnly disabled/>]]} /></div>
  </>;
  return bare ? content : <Panel title="Items to Ship" icon="freight">{content}</Panel>;
}
export function AccessorialPanels({ rating, selectedAccessorials }: { rating: SavedRating | null; selectedAccessorials?: ShipmentAccessorial[] | null }) {
  const selected = selectedAccessorials ?? rating?.input.accessorials ?? [];
  const groups = shipmentAccessorialGroups(selected);
  return <div className="cw-grid-three cw-accessorial-panels">{groups.map(group => <Panel key={group.title} title={group.title}>
    {group.keys.length ? <div className="cw-accessorial-columns">{shipmentAccessorialColumns(group.keys).map(column => <ul className="cw-accessorial-list" key={column[0]}>{column.map(k => <li key={k}>{shipmentAccessorialCatalog[k].label}</li>)}</ul>)}</div> : <p className="cw-muted">{rating || selectedAccessorials ? "None selected" : "Not recorded"}</p>}
  </Panel>)}</div>;
}
export function PricingPanel({ carrier, rating, buy, sell, tariff, action, addressChanged = false, freightChanged = false }: {
  carrier?: string | null; rating: SavedRating | null; buy: unknown; sell: unknown; tariff?:string; action?: ReactNode; addressChanged?: boolean; freightChanged?: boolean;
}) {
  const rate = rating?.rate;
  const charges = rate && !addressChanged && !freightChanged && buy !== null && buy !== undefined && Math.round(Number(buy) * 100) === Math.round(Number(rate.buyRate) * 100) ? rate.charges : [];
  return <Panel title="Cost Calculations" icon="pricing" action={action}>
    {(addressChanged || freightChanged) && <p className="cw-alert cw-address-rate-warning">Shipment details differ from the original carrier quote. Verify the rate before tendering.</p>}
    <div className="cw-pricing-layout">
      <div className="cw-carrier-summary"><h3><Truck size={21} />{carrier || (!freightChanged && rate?.carrier) || "Carrier not assigned"}</h3>
        <Fields columns={1} items={[["Service level", rate?.service || "—"], ["API quote number", rate?.quoteNumber || "—"], ["Advertised transit", rate?.transit || "—"], ["Rate source", charges.length ? "Carrier API" : "Manual entry / review"], ["CW Worldwide, Inc.", tariff || "—"]]} />
      </div>
      <div className="cw-table-scroll"><table className="cw-table cw-pricing-table"><thead><tr><th>Charge</th><th className="cw-number">Buy</th><th className="cw-number">Sell</th></tr></thead>
        <tbody>{charges.length ? charges.map((charge, index) => <tr key={index}><td>{charge.description || charge.code}</td><td className="cw-number">{money(charge.amount)}</td><td className="cw-number">—</td></tr>) : <tr><td>Rate total (not itemized)</td><td className="cw-number">{money(buy)}</td><td className="cw-number">—</td></tr>}
        <tr className="cw-total-row"><td>Total</td><td className="cw-number">{money(buy)}</td><td className="cw-number">{money(sell)}</td></tr></tbody></table>
        <p className="cw-muted cw-pricing-note">{charges.length ? "Carrier charges are included in the buy total. Sell rate is entered manually." : "Individual fuel and accessorial charges are not available for this rate."}</p>
      </div>
    </div>
  </Panel>;
}
export function ActivityList({ logs }: { logs: { id: string; message: string; createdAt: Date }[] }) {
  return logs.length ? <ul className="cw-log-list">{logs.map(log => <li key={log.id}><span>{log.message}</span><time>{dateTime(log.createdAt)}</time></li>)}</ul> : <p className="cw-muted">No activity yet.</p>;
}
export function RecordFooter({ createdAt, updatedAt }: { createdAt: Date; updatedAt: Date }) {
  return <footer className="cw-record-footer"><span>Created: {dateTime(createdAt)}</span><span>Last modified: {dateTime(updatedAt)}</span></footer>;
}
