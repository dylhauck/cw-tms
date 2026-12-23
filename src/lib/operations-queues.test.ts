import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesOperationQueue, operationQueue, readOperationFlags, storedOperationFlags, withOperationFlags } from "./operations-queues";
const today = "2026-12-23";
const base = {status:"BOOKED",assignedToId:null,carrierNameOverride:null,carrier:null,proNumber:null,weightLbs:"100",pickupDate:null,deliveryDate:null,actualPickup:null,actualDelivery:null,scheduleDetails:{},documents:[]};
const matches = (key:string, patch:Partial<Parameters<typeof matchesOperationQueue>[1]>={})=>matchesOperationQueue(operationQueue(key)!,{...base,...patch},today);
test("assignment, carrier and stage boundaries",()=>{
  assert.equal(matches("unassigned"),true);
  assert.equal(matches("assigned",{assignedToId:"staff"}),true);
  assert.equal(matches("no-carrier"),true);
  assert.equal(matches("no-carrier",{carrierNameOverride:"ABF"}),false);
  assert.equal(matches("unassigned",{status:"COMPLETED"}),false);
  assert.equal(matches("no-pro"),false);
});
test("appointment dates take precedence and missing dates are not overdue",()=>{
  const pickupDate=new Date("2026-12-22T12:00:00Z");
  assert.equal(matches("pickup-past",{status:"DISPATCHED",pickupDate}),true);
  assert.equal(matches("pickup-past",{status:"DISPATCHED"}),false);
  assert.equal(matches("pickup-today",{status:"DISPATCHED",pickupDate,scheduleDetails:{pickupAppointmentDate:today}}),true);
  assert.equal(matches("delivery-past",{status:"IN_TRANSIT",deliveryDate:pickupDate}),true);
  assert.equal(matches("delivery-past",{status:"IN_TRANSIT",deliveryDate:pickupDate,actualDelivery:pickupDate}),false);
});
test("carrier weight, proof of delivery and manual queues",()=>{
  assert.equal(matches("weight-different",{status:"IN_TRANSIT",scheduleDetails:{carrierPickupWeight:"101"}}),true);
  assert.equal(matches("weight-different",{status:"IN_TRANSIT",scheduleDetails:{carrierPickupWeight:"100.00"}}),false);
  assert.equal(matches("no-pod",{status:"DELIVERED"}),true);
  assert.equal(matches("no-pod",{status:"DELIVERED",documents:[{id:"pod"}]}),false);
  assert.equal(matches("delayed",{status:"IN_TRANSIT",scheduleDetails:{operationsFlags:["delayed"]}}),true);
  assert.equal(matches("delivery-guaranteed",{status:"IN_TRANSIT",scheduleDetails:{operationsFlags:["guaranteed"]}}),true);
  assert.equal(matches("pickup-guaranteed",{status:"DISPATCHED",scheduleDetails:{operationsFlags:["guaranteed"]}}),true);
});
test("manual flags survive schedule edits and are validated",()=>{
  const form=new FormData();
  const prior=withOperationFlags({pickupDate:today},["guaranteed"]);
  assert.deepEqual(readOperationFlags(form,prior),["guaranteed"]);
  form.set("operationsFlagsPresent","1");
  form.append("operationFlag","none");
  form.append("operationFlag","delayed");
  assert.deepEqual(readOperationFlags(form,prior),["delayed"]);
  assert.deepEqual(storedOperationFlags(withOperationFlags({pickupDate:today},readOperationFlags(form,prior))),["delayed"]);
  form.append("operationFlag","invalid");
  assert.throws(()=>readOperationFlags(form,prior));
});
