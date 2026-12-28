"use client";
import {useState} from "react";
import {calculateLinearFeet} from "@/lib/linear-feet";
import {PieceType} from "@/generated/prisma/enums";
const keys=["pallets","pieces","pieceType","weightLbs","freightClass","nmfc","lengthIn","widthIn","heightIn","description"] as const;
type Item=Record<typeof keys[number],string>;
const blank=()=>Object.fromEntries(keys.map(k=>[k,""])) as Item;
export default function FreightItemFields({initial,miles,stackable=false}:{initial:Item[];miles:string;stackable?:boolean}){
 const [rows,setRows]=useState(initial.length?initial:[blank()]);
 const linearFeet=calculateLinearFeet(rows);
 const change=(i:number,k:keyof Item,v:string)=>setRows(old=>old.map((r,j)=>j===i?{...r,[k]:v}:r));
 return <><input type="hidden" name="extraFreightItems" value={JSON.stringify(rows.slice(1))}/>{rows.map((row,i)=><div key={i} className="cw-reference-inputs cw-freight-item-fields">
 {rows.length>1&&<div className="cw-stop-wide"><strong>Line Item {i+1}</strong> {i>0&&<button type="button" className="cw-secondary" onClick={()=>setRows(old=>old.filter((_,j)=>j!==i))}>Remove</button>}</div>}
 {keys.map((k,j)=>{const label=["Handling Units","Pieces","Piece Type","Total Weight (lbs)","Freight Class","NMFC","Length (in)","Width (in)","Height (in)","Description"][j];const name=i===0?k:undefined;return <label key={k} className={k==="description"?"cw-stop-wide":undefined}>{label}{k==="pieceType"?<select name={name} value={row[k]} onChange={e=>change(i,k,e.target.value)}><option value="">Not set</option>{Object.values(PieceType).map(v=><option key={v}>{v}</option>)}</select>:k==="description"?<textarea name={name} rows={2} maxLength={2000} value={row[k]} onChange={e=>change(i,k,e.target.value)}/>:<input name={name} type={["pallets","pieces","weightLbs","lengthIn","widthIn","heightIn"].includes(k)?"number":"text"} min="0" step={k==="pallets"||k==="pieces"?"1":"any"} value={row[k]} onChange={e=>change(i,k,e.target.value)}/>}</label>})}
 </div>)}<button type="button" className="cw-add-freight-item" disabled={rows.length>=50} onClick={()=>setRows(old=>[...old,blank()])}>+ Add Line Item</button><div className="cw-reference-inputs"><label style={{fontWeight:400}}>Mileage<input name="miles" type="number" readOnly value={miles}/></label><label style={{fontWeight:400}}>Linear Feet<input name="linearFeet" type="number" readOnly value={linearFeet??""}/></label><label style={{fontWeight:400}}>Stackable<input name="stackable" type="checkbox" defaultChecked={stackable} style={{width:18,height:18,marginTop:8}}/></label></div></>;
}
