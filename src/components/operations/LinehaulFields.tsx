"use client";
import {createContext,useContext,useId,useState,type ReactNode} from "react";
import {statusLabel} from "./RecordView";

export type LinehaulValues={carrierName:string;status:string;linehaulPickupNumber:string;proNumber:string};
type Key=keyof LinehaulValues;
const context=createContext<{values:LinehaulValues;change:(key:Key,value:string)=>void}|null>(null);
export function LinehaulEditProvider({initial,children}:{initial:LinehaulValues;children:ReactNode}){
 const [values,setValues]=useState(initial);
 return <context.Provider value={{values,change:(key,value)=>setValues(old=>({...old,[key]:value}))}}>{children}</context.Provider>;
}
export function LinehaulField({field,initial="",options=[],statusOptions=[],mirror=false}:{field:Key;initial?:string;options?:string[];statusOptions?:string[];mirror?:boolean}){
 const shared=useContext(context);
 const id=useId();
 const label={carrierName:"Carrier",status:"Status",linehaulPickupNumber:"Linehaul Pickup Number",proNumber:"PRO Number"}[field];
 const name=mirror?undefined:field;
 const valueProps=shared?{value:shared.values[field],onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLSelectElement>)=>shared.change(field,e.target.value)}:{defaultValue:initial};
 if(field==="status")return <select aria-label={label} name={name} {...valueProps}>{statusOptions.map(status=><option key={status} value={status}>{statusLabel(status)}</option>)}</select>;
 return <><input aria-label={label} name={name} maxLength={150} list={field==="carrierName"?id:undefined} autoComplete="off" {...valueProps}/>{field==="carrierName"&&<datalist id={id}>{Array.from(new Set(options)).map(option=><option key={option} value={option}/>)}</datalist>}</>;
}
