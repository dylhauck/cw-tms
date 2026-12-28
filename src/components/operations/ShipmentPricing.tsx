"use client";
import {useState,useTransition,type FormEvent} from "react";
import {Pencil} from "lucide-react";
import {Panel,Fields} from "./RecordView";
import {total,type PricingRow} from "@/lib/shipment-pricing";
const money=(v:string)=>v===""?"":Number(v).toLocaleString("en-US",{style:"currency",currency:"USD"});
function Margin({buy,sell}:{buy:string;sell:string}){
 if(buy===""||sell==="")return null;
 const diff=(Math.round(Number(sell)*100)-Math.round(Number(buy)*100))/100;
 return <span style={{color:diff>0?"#16803c":diff<0?"#b91c1c":undefined}}>{money(String(diff))} ({Number(sell)===0?"—":(diff/Number(sell)*100).toFixed(2)+"%"})</span>;
}
export default function ShipmentPricing({initial,carrier,tariff,savedTariff,customer,status,pro,pickup,fullEdit,warning,version,saveAction}:{initial:PricingRow[];carrier:string;tariff:string;savedTariff:string;customer:string;status:string;pro:string;pickup:string;fullEdit:boolean;warning:boolean;version:string;saveAction?:(form:FormData)=>Promise<void>}){
 const [tariffInput,setTariffInput]=useState(savedTariff);
 const [editing,setEditing]=useState(false),[rows,setRows]=useState(initial),[pending,startTransition]=useTransition(),[error,setError]=useState("");
 const active=fullEdit||editing, visible=active?rows:initial;
 const buy=total(visible,"buy"),sell=total(visible,"sell");
 function change(i:number,key:keyof PricingRow,value:string){setRows(old=>old.map((r,j)=>i===j?{...r,[key]:value}:r));}
 function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();const form=new FormData(e.currentTarget);setError("");startTransition(async()=>{try{await saveAction?.(form);setEditing(false);}catch{setError("Unable to save pricing. Check amounts or reload the shipment.");}});}
 const table=<>{active&&<input type="hidden" name="tariff" value={tariffInput}/>}<input type="hidden" name="pricingDetails" value={JSON.stringify(rows)}/><input type="hidden" name="buyRate" value={buy}/><input type="hidden" name="sellRate" value={sell}/>
 <div className="cw-table-scroll"><table className="cw-table cw-pricing-table"><thead><tr><th>Charge</th><th>Qty</th><th className="cw-number">Buy</th><th className="cw-number">Sell</th><th className="cw-number">Margin</th>{active&&<th/>}</tr></thead><tbody>
 {visible.map((r,i)=><tr key={i}><td>{active&&i>1?<input aria-label="Charge description" required maxLength={150} value={r.label} onChange={e=>change(i,"label",e.target.value)}/>:r.label}</td><td>{active&&i>1?<input aria-label="Quantity" type="number" min="0" max="999999" step="1" value={r.qty} onChange={e=>change(i,"qty",e.target.value)}/>:r.qty}</td>{(["buy","sell"] as const).map(k=><td key={k} className="cw-number">{active?<input aria-label={r.label+" "+k} type="number" min="0" max="999999999.99" step="0.01" value={r[k]} onChange={e=>change(i,k,e.target.value)} style={{width:"100%",minWidth:80}}/>:money(r[k])}</td>)}<td className="cw-number"><Margin buy={r.buy} sell={r.sell}/></td>{active&&<td>{i>1&&<button type="button" onClick={()=>setRows(old=>old.filter((_,j)=>j!==i))}>Remove</button>}</td>}</tr>)}
 <tr className="cw-total-row"><td colSpan={2}>Linehaul Totals</td><td className="cw-number">{money(buy)}</td><td className="cw-number">{money(sell)}</td><td className="cw-number"><Margin buy={buy} sell={sell}/></td>{active&&<td/>}</tr></tbody></table></div>
 {active&&<button type="button" className="cw-secondary" disabled={rows.length>=100} onClick={()=>setRows(old=>[...old,{label:"",qty:"",buy:"",sell:""}])}>+ Add Accessorial</button>}</>;
 return <Panel title={carrier?"Linehaul — "+carrier:"Linehaul"} icon="pricing" action={!fullEdit&&saveAction?<button type="button" className="cw-customer-edit cw-reference-pencil" aria-label="Edit pricing" onClick={()=>{setRows(initial);setTariffInput(savedTariff);setEditing(v=>!v);}}><Pencil size={15}/></button>:undefined}>
 {warning&&<p className="cw-alert">Shipment details differ from the original carrier quote. Verify pricing before tendering.</p>}
 <div className="cw-shipment-pricing-layout"><div><Fields columns={1} items={([["Carrier",carrier],["Status",status],["Linehaul Pickup Number",pickup],["PRO Number",pro]] as [string,string][]).filter(([,v])=>!!v)}/></div><div><h3>Pricing</h3><Fields columns={1} items={[["CW Worldwide, Inc.",<>{money(buy)}{active?<label className="cw-tariff-pricing-field">Tariff<input maxLength={150} value={tariffInput} placeholder={tariff||"Tariff"} onChange={e=>setTariffInput(e.target.value)}/></label>:tariff?<div className="cw-tariff-pricing-name">{tariff}</div>:null}</>],[customer,money(sell)]]}/></div><div>{fullEdit?table:editing?<form onSubmit={submit}><input type="hidden" name="version" value={version}/><fieldset disabled={pending}>{table}{error&&<p role="alert">{error}</p>}<div className="cw-reference-inline-actions"><button type="button" className="cw-secondary" onClick={()=>setEditing(false)}>Cancel</button><button className="cw-primary" type="submit">{pending?"Saving...":"Save"}</button></div></fieldset></form>:table}</div></div></Panel>;
}
