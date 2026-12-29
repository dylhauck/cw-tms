"use client";
import {useId,useState} from "react";

export type TariffOption={id:string;name:string};
export default function QuoteActionButtons({generate,loading=false,disabled=false,tariffs=[]}:{generate:()=>void;loading?:boolean;disabled?:boolean;tariffs?:TariffOption[]}){
 const tariffPanelId=useId();
 const [tariffOpen,setTariffOpen]=useState(false),[tariffQuery,setTariffQuery]=useState(""),[selectedTariff,setSelectedTariff]=useState<TariffOption|null>(null);
 const matchingTariffs=tariffs.filter(t=>t.name.toLowerCase().includes(tariffQuery.trim().toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name));
 return <>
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
 </>;
}
