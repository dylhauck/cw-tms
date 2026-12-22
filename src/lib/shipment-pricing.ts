export type PricingRow = { label: string; qty: string; buy: string; sell: string };
export function pricingRows(value: unknown, buy: string, sell: string): PricingRow[] {
  if (Array.isArray(value) && value.length >= 2) return value as PricingRow[];
  return [{label:"Linehaul",qty:"",buy,sell},{label:"Fuel",qty:"",buy:"",sell:""}];
}
export function total(rows: PricingRow[], side: "buy"|"sell"): string {
  const values=rows.map(r=>r[side]).filter(v=>v!=="");
  return values.length ? (values.reduce((sum,v)=>sum+Math.round(Number(v)*100),0)/100).toFixed(2) : "";
}
export function readPricing(form: FormData) {
  const raw=form.get("pricingDetails");
  if(typeof raw!=="string") throw new Error("Missing pricing details.");
  const rows: unknown=JSON.parse(raw);
  if(!Array.isArray(rows)||rows.length<2||rows.length>100) throw new Error("Invalid pricing rows.");
  const clean: PricingRow[]=rows.map((r,i)=>{
    if(!r||typeof r!=="object"||typeof r.label!=="string"||typeof r.qty!=="string"||typeof r.buy!=="string"||typeof r.sell!=="string") throw new Error("Invalid pricing row.");
    const label=i===0?"Linehaul":i===1?"Fuel":r.label.trim();
    if(!label||label.length>150||!/^\d{0,6}$/.test(r.qty)||![r.buy,r.sell].every(v=>v===""||/^\d{1,9}(\.\d{1,2})?$/.test(v))) throw new Error("Invalid pricing amount or charge.");
    return {label,qty:r.qty,buy:r.buy,sell:r.sell};
  });
  const buyRate=total(clean,"buy")||null, sellRate=total(clean,"sell")||null;
  return {pricingDetails:clean,buyRate,sellRate};
}
