"use client";
import {useState,useTransition,type FormEvent} from "react";
import {Pencil} from "lucide-react";
import {Panel,Fields,statusLabel} from "./RecordView";
import {LinehaulField} from "./LinehaulFields";
import {total,type PricingRow} from "@/lib/shipment-pricing";
const money=(v:string)=>v===""?"":Number(v).toLocaleString("en-US",{style:"currency",currency:"USD"});
function Margin({buy,sell}:{buy:string;sell:string}){
 if(buy===""||sell==="")return null;
 const diff=(Math.round(Number(sell)*100)-Math.round(Number(buy)*100))/100;
 return <span style={{color:diff>0?"#16803c":diff<0?"#b91c1c":undefined}}>{money(String(diff))} ({Number(sell)===0?"—":(diff/Number(sell)*100).toFixed(2)+"%"})</span>;
}
export default function ShipmentPricing({initial,carrier,tariff,savedTariff,status,statusOptions,carrierOptions,pro,pickup,fullEdit,warning,version,saveAction}:{initial:PricingRow[];carrier:string;tariff:string;savedTariff:string;status:string;statusOptions:string[];carrierOptions:string[];pro:string;pickup:string;fullEdit:boolean;warning:boolean;version:string;saveAction?:(form:FormData)=>Promise<void>}){
 const [tariffInput,setTariffInput]=useState(savedTariff||tariff);
 const [editing,setEditing]=useState(false),[rows,setRows]=useState(initial),[pending,startTransition]=useTransition(),[error,setError]=useState("");
 const active=fullEdit||editing, visible=active?rows:initial;
 const buy=total(visible,"buy"),sell=total(visible,"sell");
 function change(i:number,key:keyof PricingRow,value:string){setRows(old=>old.map((r,j)=>i===j?{...r,[key]:value}:r));}
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=new FormData(e.currentTarget);setError("");startTransition(async()=>{try{await saveAction?.(form);setEditing(false);}catch{setError("Unable to save pricing. Check amounts or reload the shipment.");}});}
 const table=<>{active&&<input type="hidden" name="tariff" value={!savedTariff&&tariffInput===tariff?"":tariffInput}/>}<input type="hidden" name="pricingDetails" value={JSON.stringify(rows)}/><input type="hidden" name="buyRate" value={buy}/><input type="hidden" name="sellRate" value={sell}/>
 <div className="cw-table-scroll cw-linehaul-table-scroll"><table className={"cw-table cw-pricing-table cw-linehaul-table"+(active?" cw-linehaul-table-editing":"")}><colgroup><col className="cw-linehaul-charge"/><col className="cw-linehaul-qty"/><col className="cw-linehaul-amount"/><col className="cw-linehaul-amount"/><col className="cw-linehaul-margin"/>{active&&<col className="cw-linehaul-remove"/>}</colgroup><thead><tr><th>Charge</th><th className="cw-linehaul-quantity">Qty</th><th className="cw-number">Buy</th><th className="cw-number">Sell</th><th className="cw-number">Margin</th>{active&&<th/>}</tr></thead><tbody>
 {visible.map((r,i)=><tr key={i}><td>{active&&i>1?<input aria-label="Charge description" required maxLength={150} value={r.label} onChange={e=>change(i,"label",e.target.value)}/>:r.label}</td><td className="cw-linehaul-quantity">{active?<input aria-label={r.label+" Quantity"} type="number" min="0" max="999999" step="1" value={r.qty} onChange={e=>change(i,"qty",e.target.value)}/>:r.qty}</td>{(["buy","sell"] as const).map(k=><td key={k} className="cw-number">{active?<input aria-label={r.label+" "+k} type="number" min="0" max="999999999.99" step="0.01" value={r[k]} onChange={e=>change(i,k,e.target.value)} className="cw-linehaul-amount-input"/>:money(r[k])}</td>)}<td className="cw-number"><Margin buy={r.buy} sell={r.sell}/></td>{active&&<td>{i>1&&<button type="button" onClick={()=>setRows(old=>old.filter((_,j)=>j!==i))}>Remove</button>}</td>}</tr>)}
 <tr className="cw-total-row"><td colSpan={2}>Linehaul Totals</td><td className="cw-number">{money(buy)}</td><td className="cw-number">{money(sell)}</td><td className="cw-number"><Margin buy={buy} sell={sell}/></td>{active&&<td/>}</tr></tbody></table></div>
 {active&&<button type="button" className="cw-secondary cw-linehaul-add-accessorial" disabled={rows.length>=100} onClick={()=>setRows(old=>[...old,{label:"",qty:"",buy:"",sell:""}])}>+ Add Accessorial</button>}</>;
 const layout=<div className="cw-shipment-pricing-layout"><div><Fields columns={1} items={[
 ["Carrier",active?<LinehaulField field="carrierName" initial={carrier} options={carrierOptions} mirror={fullEdit}/>:carrier||"—"],
 ["Status",active?<LinehaulField field="status" initial={status} statusOptions={statusOptions} mirror={fullEdit}/>:statusLabel(status)],
 ["Linehaul Pickup Number",active?<LinehaulField field="linehaulPickupNumber" initial={pickup} mirror={fullEdit}/>:pickup||"—"],
 ["PRO Number",active?<LinehaulField field="proNumber" initial={pro} mirror={fullEdit}/>:pro||"—"]
 ]}/></div><div><Fields columns={1} items={[["Pricing Tariff",active?<input aria-label="Pricing Tariff" maxLength={150} value={tariffInput} disabled={pending} onChange={e=>setTariffInput(e.target.value)}/>:tariff||"—"]]}/></div><div>{table}</div></div>;
 return <Panel title={carrier?"Linehaul — "+carrier:"Linehaul"} icon="pricing" action={!fullEdit&&saveAction?<button type="button" className="cw-customer-edit cw-reference-pencil" aria-label="Edit pricing" onClick={()=>{setRows(initial);setTariffInput(savedTariff||tariff);setEditing(v=>!v);}}><Pencil size={15}/></button>:undefined}>
 {warning&&<p className="cw-alert">Shipment details differ from the original carrier quote. Verify pricing before tendering.</p>}
 {editing&&!fullEdit?<form className="cw-linehaul-form" onSubmit={submit}><input type="hidden" name="version" value={version}/><fieldset disabled={pending}>{layout}{error&&<p role="alert">{error}</p>}<div className="cw-reference-inline-actions"><button type="button" className="cw-secondary" onClick={()=>setEditing(false)}>Cancel</button><button className="cw-primary" type="submit">{pending?"Saving...":"Save"}</button></div></fieldset></form>:layout}</Panel>;
}
