"use client";
import {useId,useState} from "react";
import type {RatingResponse} from "@/lib/rating/types";

type TariffOption={id:string;name:string};
export default function ShipmentQuoteActions({shipmentId,editing=false,disabled=false,tariffs=[]}:{shipmentId:string;editing?:boolean;disabled?:boolean;tariffs?:TariffOption[]}){
 const tariffPanelId=useId();
 const [tariffOpen,setTariffOpen]=useState(false),[tariffQuery,setTariffQuery]=useState(""),[selectedTariff,setSelectedTariff]=useState<TariffOption|null>(null);
 const matchingTariffs=tariffs.filter(t=>t.name.toLowerCase().includes(tariffQuery.trim().toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name));
 const [loading,setLoading]=useState(false),[result,setResult]=useState<RatingResponse|null>(null),[error,setError]=useState("");
 async function generate(){
  if(loading||disabled)return;
  setLoading(true);setError("");setResult(null);
  try{
   const form=new FormData();form.set("shipmentId",shipmentId);
   const response=await fetch("/api/rating",{method:"POST",body:form});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||"Unable to generate quotes.");
   setResult(data as RatingResponse);
  }catch(err){setError(err instanceof Error?err.message:"Unable to generate quotes.");}
  finally{setLoading(false);}
 }
 return <section className="cw-panel cw-shipment-quote-actions" aria-label="Shipment quote and insurance actions">
  <div className="cw-shipment-quote-buttons">
   <button type="button" className="cw-add-freight-item" aria-disabled="true" title="Insurance integration coming later">Add Insurance</button>
   <button type="button" className="cw-secondary" disabled={disabled} aria-expanded={tariffOpen} aria-controls={tariffPanelId} onClick={()=>{setTariffOpen(open=>!open);setTariffQuery("");setSelectedTariff(null);}}>Quote by Tariff</button>
   <button type="button" className="cw-primary" disabled={loading||disabled} onClick={generate}>{loading?"Generating Quotes...":"Generate Quote"}</button>
  </div>
  {tariffOpen&&<div id={tariffPanelId} className="cw-quote-tariff-picker">
   <label htmlFor={tariffPanelId+"-input"}>Search Tariffs</label>
   <input id={tariffPanelId+"-input"} type="search" autoComplete="off" autoFocus placeholder="Type a tariff name..." value={tariffQuery} onChange={e=>{setTariffQuery(e.target.value);setSelectedTariff(null);}} onKeyDown={e=>{if(e.key==="Enter")e.preventDefault();if(e.key==="Escape"){e.preventDefault();setTariffOpen(false);}}}/>
   {!selectedTariff&&<div className="cw-quote-tariff-options" aria-label="Available tariffs">
    {matchingTariffs.length?matchingTariffs.map(t=><button key={t.id} type="button" onClick={()=>{setTariffQuery(t.name);setSelectedTariff(t);}}>{t.name}</button>):<p role="status">{tariffs.length?"No matching tariffs.":"No tariffs are configured yet."}</p>}
   </div>}
   {selectedTariff&&<p className="cw-muted">Tariff selected. Tariff-specific rating will be available when the tariff integration is implemented.</p>}
  </div>}
  {editing&&<p className="cw-muted">Quotes use saved shipment details. Save changes before generating new rates.</p>}
  <div aria-live="polite">
   {error&&<p className="cw-alert">{error}</p>}
   {result?.errors.map((message,i)=><p key={i} className="cw-muted">{message}</p>)}
   {result&&result.rates.length===0&&result.errors.length===0&&<p className="cw-muted">No carrier quotes returned.</p>}
   {!!result?.rates.length&&<><div className="cw-table-scroll"><table className="cw-table"><thead><tr><th>Carrier</th><th>Service</th><th>Buy Rate</th><th>Transit</th><th>Delivery</th><th>Quote Number</th></tr></thead><tbody>{result.rates.map((rate,i)=><tr key={rate.token+":"+i}><td>{rate.carrier}</td><td>{rate.service}</td><td>{Number(rate.buyRate).toLocaleString("en-US",{style:"currency",currency:"USD"})}</td><td>{rate.transit||"—"}</td><td>{[rate.deliveryDate,rate.deliveryTime].filter(Boolean).join(" ")||"—"}</td><td>{rate.quoteNumber||"—"}</td></tr>)}</tbody></table></div><p className="cw-muted">Rate results are for review only. Existing shipment pricing and carrier remain unchanged.</p></>}
  </div>
 </section>;
}
