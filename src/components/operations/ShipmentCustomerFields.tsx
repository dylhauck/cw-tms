"use client";
import { useState } from "react";
import {useFreightCustomer} from "./FreightCustomerContext";
type Contact = { id: string; firstName: string; lastName: string; customerId: string | null };
export default function ShipmentCustomerFields({ customers, contacts, customerId, requestedById }: { customers: {id:string;name:string}[]; contacts:Contact[]; customerId:string; requestedById:string|null }) {
  const freightCustomer=useFreightCustomer();
  const [customer,setCustomer] = useState(customerId);
  const [contact,setContact] = useState(requestedById || "");
  return <div className="cw-reference-inputs cw-stop-inputs">
    <label className="cw-stop-wide">Customer<select name="customerId" value={customer} onChange={e=>{setCustomer(e.target.value);freightCustomer?.setCustomerId(e.target.value);setContact("");}}>{customers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
    <label className="cw-stop-wide">Contact<select name="requestedById" value={contact} onChange={e=>setContact(e.target.value)}><option value="">No contact</option>{contacts.filter(c=>c.customerId===customer).map(c=><option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}</select></label>
  </div>;
}
