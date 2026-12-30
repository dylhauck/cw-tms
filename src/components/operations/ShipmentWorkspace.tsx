import Link from "next/link";
import type {ReactNode} from "react";
import {ArrowLeft,Check,MapPin,Package,CircleDollarSign,ClipboardList,Clock,Truck,Bell} from "lucide-react";
import {statusLabel} from "./RecordView";

const stages=["QUOTED","BOOKED","DISPATCHED","IN_TRANSIT","OUT_FOR_DELIVERY","DELIVERED","COMPLETED"];
export function ShipmentWorkspaceHeader({number,serviceType,status,actions,editing=false,backHref="/dashboard/shipments"}:{number:string;serviceType:string;status:string;actions?:ReactNode;editing?:boolean;backHref?:string}){
 const visible=status==="PICKED_UP"?"IN_TRANSIT":status;
 const current=stages.indexOf(visible);
 return <header className="cw-workspace-header">
  <div className="cw-workspace-banner">
   <Link className="cw-workspace-back" href={backHref}><ArrowLeft size={16} aria-hidden="true"/>Return to list</Link>
   <div className="cw-workspace-title"><h1>{serviceType.replaceAll("_"," ")}: {number}</h1>{(editing||current<0)&&<p>{editing&&"Editing shipment"}{editing&&current<0&&" · "}{current<0&&<span className={"cw-status cw-status-"+visible.toLowerCase()}>{statusLabel(visible)}</span>}</p>}</div>
   <div className="cw-workspace-actions">{actions}</div>
  </div>
  <div className="cw-workspace-progress">
   <h2><Truck size={17} aria-hidden="true"/>Shipment Progress</h2>
   <ol className="cw-workspace-steps" aria-label="Shipment progress">{stages.map((stage,i)=><li key={stage} className={i===current?"is-current":current>=0&&i<current?"is-past":""} aria-current={i===current?"step":undefined}>
    <span className="cw-workspace-step-dot" aria-hidden="true">{current>=0&&i<current?<Check size={12}/>:null}</span><span>{statusLabel(stage)}</span>
   </li>)}</ol>
  </div>
 </header>;
}
export function ShipmentWorkspaceNav({children,alerts,alertEditor}:{children:ReactNode;alerts:string[];alertEditor?:ReactNode}){
 const labels=[...new Set(alerts)];
 return <nav className="cw-workspace-nav" aria-label="Shipment alerts and tools">
  <div id="alerts" className="cw-workspace-alert-strip" aria-label="Active shipment alerts">
   <span className="cw-workspace-alert-label"><Bell size={16} aria-hidden="true"/>Alerts</span>
   {labels.length?labels.map(label=><span key={label} className="cw-workspace-alert-chip">{label}</span>):<span className="cw-muted">No recorded alerts.</span>}
  </div>
  <div className="cw-workspace-tools">{children}</div>
  {alertEditor&&<details className="cw-workspace-alert-editor"><summary>Edit alerts</summary>{alertEditor}</details>}
 </nav>;
}
const sectionIcons={overview:ClipboardList,route:MapPin,freight:Package,pricing:CircleDollarSign,activity:Clock};
export function ShipmentWorkspaceSection({id,title,description,icon,children}:{id:string;title:string;description?:string;icon:keyof typeof sectionIcons;children:ReactNode}){
 const Icon=sectionIcons[icon];
 return <section id={id} className="cw-workspace-section"><header className="cw-workspace-section-heading"><Icon size={19} aria-hidden="true"/><div><h2>{title}</h2>{description&&<p>{description}</p>}</div></header><div className="cw-workspace-section-content">{children}</div></section>;
}
export function ShipmentRoute({pickup,delivery}:{pickup:ReactNode;delivery:ReactNode}){
 return <div className="cw-workspace-route"><div className="cw-workspace-route-column"><div className="cw-workspace-route-heading"><MapPin size={16} aria-hidden="true"/><h3>Origin / Pickup</h3></div>{pickup}</div><div className="cw-workspace-route-column"><div className="cw-workspace-route-heading"><MapPin size={16} aria-hidden="true"/><h3>Destination / Delivery</h3></div>{delivery}</div></div>;
}
