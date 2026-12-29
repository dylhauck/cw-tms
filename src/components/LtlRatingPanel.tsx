"use client";

import { useRef, useState } from "react";
import QuoteActionButtons from "./operations/QuoteActionButtons";
import { accessorials, type RatedOption, type RatingResponse, type SavedRating } from "@/lib/rating/types";

const money = (value: string) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(value));
const button = "rounded-xl bg-[#0F6B31] px-5 py-3 text-sm font-bold text-white disabled:opacity-50";

export default function LtlRatingPanel({ revision, initialRating, initialPickupDate, useShipmentAccessorials=false, saved, selected, onSelect, workspaceActions=false, serviceType="LTL" }: {
  revision: string;
  initialRating?: SavedRating | null;
  initialPickupDate?:string;
  useShipmentAccessorials?:boolean;
  saved?: SavedRating | null;
  selected: RatedOption | null;
  onSelect: (rate: RatedOption) => void;
  workspaceActions?:boolean;
  serviceType?:string;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ revision: string; data: RatingResponse } | null>(null);
  const [error, setError] = useState("");
  const isLtl=serviceType==="LTL";
  const data = isLtl && result?.revision === revision ? result.data : null;

  async function getRates() {
    const form = panel.current?.closest("form");
    if (!form || loading) return;
    setError(""); setResult(null);
    if(!isLtl){setError(serviceType?"Live carrier rating is currently available for LTL only. Enter a manual rate for this service type.":"Select a Service Type before generating a quote.");return;}
    setLoading(true);
    try {
      const response = await fetch("/api/rating", { method: "POST", body: new FormData(form) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error || "Unable to get rates.");
      setResult({ revision, data: json as RatingResponse });
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to get rates."); }
    finally { setLoading(false); }
  }

  return (
    <div ref={panel} className={workspaceActions?"cw-entry-rating":"rounded-2xl border border-[#D8DCD8] bg-[#FBFCFB] p-5"}>
      {workspaceActions&&<section className="cw-panel cw-shipment-quote-actions" aria-label="Shipment quote and insurance actions"><QuoteActionButtons generate={getRates} loading={loading}/></section>}
      {isLtl&&<div className={workspaceActions?"cw-panel cw-entry-rating-details":undefined}><h2 className="text-xl font-bold text-[#111111]">LTL Carrier Rates</h2>
      <p className="mt-2 text-sm text-[#5F6B66]">Live ABF rates for US palletized freight with one freight class and identical pallet dimensions. For other freight or services not listed, enter a manual rate.</p>
      <label className="mt-4 text-sm font-bold" style={{ display: "flex", alignItems: "center", gap: "12px" }}>Pickup Date
        <input name="ratingPickupDate" type="date" defaultValue={initialPickupDate||initialRating?.input.pickupDate || ""} className="ml-3 rounded-xl border border-[#D8DCD8] bg-white px-3 py-2" />
      </label>
      {useShipmentAccessorials?<p className="mt-3 text-sm">Rates use the accessorials selected above.</p>:<div className="mt-4" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px 20px" }}>
        {Object.entries(accessorials).map(([key, label]) => <label key={key} className="text-sm" style={{ display: "flex", alignItems: "center", gap: "8px" }}><input type="checkbox" name={"rating_" + key} defaultChecked={initialRating?.input.accessorials.some(a => a === key) || false} />{label}</label>)}
      </div>}
      </div>}
      {!workspaceActions&&<button type="button" onClick={getRates} disabled={loading} className={"mt-4 " + button}>{loading ? "Getting rates..." : "Get LTL Rates"}</button>}
      <div aria-live="polite">
        {error && <p className="mt-3 text-sm text-red-700">{error}</p>}
        {data?.errors.map((message, index) => <p key={index} className="mt-3 text-sm text-red-700">{message}</p>)}
        {isLtl && result && !data && <p className="mt-3 text-sm text-[#5F6B66]">Freight details changed. Get new rates before selecting.</p>}
        {data?.rates.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-[#D8DCD8]"><th className="p-2">Carrier / Service</th><th className="p-2">Buy Rate</th><th className="p-2">Transit</th><th className="p-2">Delivery</th><th className="p-2">Carrier Quote #</th><th className="p-2">Action</th></tr></thead>
              <tbody>{data.rates.map(rate => (
                <tr key={rate.token} className="border-b border-[#D8DCD8]">
                  <td className="p-2"><strong>{rate.carrier}</strong><br />{rate.service}
                    {rate.charges.length > 0 && <details className="mt-2"><summary>Rate breakdown</summary>{rate.charges.map((charge, i) => <div key={i}>{charge.description || charge.code}: {money(charge.amount)}</div>)}</details>}
                    {rate.notes.map((note, i) => <p key={i} className="mt-1 text-xs">{note}</p>)}
                  </td>
                  <td className="p-2 font-bold">{money(rate.buyRate)}</td><td className="p-2">{rate.transit || "—"}</td>
                  <td className="p-2">{rate.deliveryDate || "—"}</td><td className="p-2">{rate.quoteNumber}</td>
                  <td className="p-2"><button type="button" className={button} disabled={!!rate.deliveryTime} onClick={() => onSelect(rate)}>{rate.deliveryTime ? "BOL support pending" : selected?.token === rate.token ? "Selected" : "Select"}</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : data && !data.errors.length ? <p className="mt-3">No rates returned.</p> : null}
      </div>
      {isLtl && (selected || saved) && <p className="mt-3 text-sm font-semibold text-[#0F6B31]">Selected: {(selected || saved?.rate)?.carrier} · {(selected || saved?.rate)?.quoteNumber}</p>}
    </div>
  );
}
