"use client";
import {useState} from "react";
import SavedCommodityPicker from "./SavedCommodityPicker";
import FreightHazmatFields from "./FreightHazmatFields";
import {useFreightCustomer} from "./FreightCustomerContext";
import {catalogFreight,type CatalogCommodity,type CommodityHazmat} from "@/lib/commodity-hazmat";
import {calculateLinearFeet} from "@/lib/linear-feet";
import {PieceType} from "@/generated/prisma/enums";
const keys=["pallets","pieces","pieceType","weightLbs","freightClass","nmfc","lengthIn","widthIn","heightIn","description"] as const;
type Item=Record<typeof keys[number],string> & {hazmat?:CommodityHazmat|null};
const blank=():Item=>({...Object.fromEntries(keys.map(k=>[k,""])) as Record<typeof keys[number],string>,hazmat:null});
export default function FreightItemFields({initial,miles,stackable=false,catalog=[],customerId=""}:{initial:Item[];miles:string;stackable?:boolean;catalog?:CatalogCommodity[];customerId?:string}){
 const customer=useFreightCustomer();
 const available=catalog.filter(item=>item.customerId===(customer?.customerId??customerId));
 const [rows,setRows]=useState(initial.length?initial:[blank()]);
 const [selected,setSelected]=useState<number|null>(null);
 const [catalogNotice,setCatalogNotice]=useState(false);
 const linearFeet=calculateLinearFeet(rows);
 function deleteSelected(){
  if(selected===null)return;
  setRows(old=>{
   const remaining=old.filter((_,i)=>i!==selected);
   return remaining.length?remaining:[blank()];
  });
  setSelected(null);
  setCatalogNotice(false);
 }
 function selectItem(index:number){
  setSelected(current=>current===index?null:index);
  setCatalogNotice(false);
 }
 const change=(i:number,k:typeof keys[number],v:string)=>setRows(old=>old.map((r,j)=>j===i?{...r,[k]:v}:r));
 return <><input type="hidden" name="freightHazmat" value={JSON.stringify(rows.map(row=>row.hazmat??null))}/><input type="hidden" name="extraFreightItems" value={JSON.stringify(rows.slice(1))}/>{rows.map((row,i)=><div key={i} className={"cw-reference-inputs cw-freight-item-fields"+(selected===i?" cw-freight-item-selected":"")}>
 <div className="cw-stop-wide cw-freight-item-heading"><strong>Line Item {i+1}</strong><button type="button" className={selected===i?"cw-primary":"cw-secondary"} aria-pressed={selected===i} aria-label={(selected===i?"Deselect":"Select")+" Line Item "+(i+1)} onClick={()=>selectItem(i)}>{selected===i?"Selected":"Select Line Item"}</button></div>
 {keys.map((k,j)=>{const label=["Handling Units","Pieces","Piece Type","Total Weight (lbs)","Freight Class","NMFC","Length (in)","Width (in)","Height (in)","Description"][j];const name=i===0?k:undefined;return <label key={k} className={k==="description"?"cw-stop-wide":undefined}>{label}{k==="pieceType"?<select name={name} value={row[k]} onChange={e=>change(i,k,e.target.value)}><option value="">Not set</option>{Object.values(PieceType).map(v=><option key={v}>{v}</option>)}</select>:k==="description"?<SavedCommodityPicker multiline name={name} value={row[k]} items={available} onChange={value=>change(i,k,value)} onSelect={item=>setRows(old=>old.map((r,j)=>j===i?{...r,...catalogFreight(item),hazmat:item.hazmat}:r))}/>:<input name={name} type={["pallets","pieces","weightLbs","lengthIn","widthIn","heightIn"].includes(k)?"number":"text"} min="0" step={k==="pallets"||k==="pieces"?"1":"any"} value={row[k]} onChange={e=>change(i,k,e.target.value)}/>}</label>})}
 <FreightHazmatFields value={row.hazmat??null} onChange={value=>setRows(old=>old.map((r,j)=>j===i?{...r,hazmat:value}:r))}/>
 </div>)}<div className="cw-freight-item-actions">
 <button type="button" className="cw-add-freight-item" disabled={rows.length>=50} onClick={()=>setRows(old=>[...old,blank()])}>+ Add Line Item</button>
 <button type="button" className="cw-secondary" disabled={selected===null} onClick={()=>setCatalogNotice(true)}>Add to Product Catalog</button>
 <button type="button" className="cw-freight-delete" disabled={selected===null} onClick={deleteSelected}>Delete Selected</button>
 </div>{catalogNotice&&selected!==null&&<p className="cw-muted cw-freight-catalog-notice" role="status">Line Item {selected+1} selected. Product Catalog integration coming later.</p>}<div className="cw-reference-inputs"><label style={{fontWeight:400}}>Mileage<input name="miles" type="number" readOnly value={miles}/></label><label style={{fontWeight:400}}>Linear Feet<input name="linearFeet" type="number" readOnly value={linearFeet??""}/></label><label style={{fontWeight:400}}>Stackable<input name="stackable" type="checkbox" defaultChecked={stackable} style={{width:18,height:18,marginTop:8}}/></label></div></>;
}
