"use client";
import {useState} from "react";
import type {RatingResponse} from "@/lib/rating/types";

export default function ShipmentQuoteActions({shipmentId,editing=false,disabled=false}:{shipmentId:string;editing?:boolean;disabled?:boolean}){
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
 return <div className="cw-shipment-quote-actions">
  <div className="cw-shipment-quote-buttons">
   <button type="button" className="cw-add-freight-item" aria-disabled="true" title="Insurance integration coming later">Add Insurance</button>
   <button type="button" className="cw-primary" disabled={loading||disabled} onClick={generate}>{loading?"Generating Quotes...":"Generate Quote"}</button>
  </div>
  {editing&&<p className="cw-muted">Quotes use saved shipment details. Save changes before generating new rates.</p>}
  <div aria-live="polite">
   {error&&<p className="cw-alert">{error}</p>}
   {result?.errors.map((message,i)=><p key={i} className="cw-muted">{message}</p>)}
   {result&&result.rates.length===0&&result.errors.length===0&&<p className="cw-muted">No carrier quotes returned.</p>}
   {!!result?.rates.length&&<><div className="cw-table-scroll"><table className="cw-table"><thead><tr><th>Carrier</th><th>Service</th><th>Buy Rate</th><th>Transit</th><th>Delivery</th><th>Quote Number</th></tr></thead><tbody>{result.rates.map((rate,i)=><tr key={rate.token+":"+i}><td>{rate.carrier}</td><td>{rate.service}</td><td>{Number(rate.buyRate).toLocaleString("en-US",{style:"currency",currency:"USD"})}</td><td>{rate.transit||"—"}</td><td>{[rate.deliveryDate,rate.deliveryTime].filter(Boolean).join(" ")||"—"}</td><td>{rate.quoteNumber||"—"}</td></tr>)}</tbody></table></div><p className="cw-muted">Rate results are for review only. Existing shipment pricing and carrier remain unchanged.</p></>}
  </div>
 </div>;
}
