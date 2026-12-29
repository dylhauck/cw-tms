import assert from "node:assert/strict";
import { test } from "node:test";
import { matchesOperationQueue, operationQueue, operationQueues, outForDeliveryQueueKey, readOperationFlags, storedOperationFlags, withOperationFlags } from "./operations-queues";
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

test("out-for-delivery exposes all eight delivery queues with separate stage boundaries",()=>{
 const expected=["weight-different","no-pro","delayed","delivery-today","delivery-past","refused","delivery-guaranteed","volume"];
 assert.deepEqual(operationQueues.filter(q=>q.stage==="out-for-delivery").map(q=>q.key),expected.map(key=>"ofd-"+key));
 const flags=["delayed","refused","guaranteed","volume"];
 const deliveryDate=new Date("2026-12-22T12:00:00Z");
 for(const key of expected){
  const patch={status:"OUT_FOR_DELIVERY",scheduleDetails:{carrierPickupWeight:"101",operationsFlags:flags,...(key==="delivery-today"?{deliveryAppointmentDate:today}:{})},deliveryDate};
  assert.equal(outForDeliveryQueueKey(key),"ofd-"+key);
  assert.equal(matches("ofd-"+key,patch),true,key+" matches OFD");
  assert.equal(matches(key,patch),false,key+" does not leak into transit");
  assert.equal(matches("ofd-"+key,{...patch,status:"IN_TRANSIT"}),false,key+" does not leak into OFD");
  assert.equal(matches(key,{...patch,status:"IN_TRANSIT"}),true,key+" retains transit behavior");
 }
 assert.equal(matches("ofd-no-pro",{status:"OUT_FOR_DELIVERY",proNumber:"12345"}),false);
 assert.equal(matches("ofd-delivery-past",{status:"OUT_FOR_DELIVERY"}),false);
 assert.equal(matches("ofd-delivery-past",{status:"OUT_FOR_DELIVERY",deliveryDate,actualDelivery:deliveryDate}),false);
 assert.equal(outForDeliveryQueueKey("no-carrier"),null);
 assert.equal(new Set(operationQueues.map(q=>q.key)).size,operationQueues.length);
});

test("expanded alert catalog accepts new alerts and retains legacy flags",()=>{
 const form=new FormData();form.set("operationsFlagsPresent","1");
 for(const key of ["appointmentRequested","claimFiled","delayedWeather","readyForInvoicing","hazardousMaterial"])form.append("operationFlag",key);
 assert.deepEqual(readOperationFlags(form,{}),["appointmentRequested","claimFiled","delayedWeather","readyForInvoicing","hazardousMaterial"]);
 assert.equal(matches("delayed",{status:"IN_TRANSIT",scheduleDetails:{operationsFlags:["delayedWeather"]}}),true);
 assert.equal(matches("ofd-delayed",{status:"OUT_FOR_DELIVERY",scheduleDetails:{operationsFlags:["delayedWeather"]}}),true);
 assert.equal(matches("no-pro",{status:"IN_TRANSIT",proNumber:"123",scheduleDetails:{operationsFlags:["noProNumber"]}}),true);
 assert.equal(matches("no-pod",{status:"DELIVERED",documents:[{id:"pod"}],scheduleDetails:{operationsFlags:["missingPod"]}}),true);
});
