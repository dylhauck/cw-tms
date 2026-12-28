"use client";
import {createContext,useContext,useState,type ReactNode} from "react";
const Context=createContext<{customerId:string;setCustomerId:(id:string)=>void}|null>(null);
export const useFreightCustomer=()=>useContext(Context);
export function FreightCustomerProvider({initial,children}:{initial:string;children:ReactNode}){
 const [customerId,setCustomerId]=useState(initial);
 return <Context.Provider value={{customerId,setCustomerId}}>{children}</Context.Provider>;
}
