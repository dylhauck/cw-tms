import assert from "node:assert/strict";
import {test} from "node:test";
import {readSchedule,validateSchedule,quoteSchedule,shipmentSchedule,shipmentScheduleDates,scheduleFields,populatedScheduleFields} from "./stop-schedule";

test("pickup and delivery have all requested fields; side-specific edits do not change the other stop",()=>{
  assert.equal(scheduleFields.pickup.length,14);
  assert.equal(scheduleFields.delivery.length,13);
  const f=new FormData();
  f.set("pickupDate","2026-12-23");
  f.set("pickupReadyTime","13:00");
  f.set("deliverySignedBy","Receiving");
  assert.deepEqual(readSchedule(f,"pickup"),{pickupDate:"2026-12-23",pickupReadyTime:"13:00"});
  assert.deepEqual(readSchedule(f,"delivery"),{deliverySignedBy:"Receiving"});
  f.set("pickupReadyTime","25:01");
  assert.throws(()=>readSchedule(f),/Invalid/);
  f.set("pickupReadyTime","13:00");
  f.set("pickupDate","2027-02-30");
  assert.throws(()=>readSchedule(f),/Invalid/);
});
test("validates same-location windows while permitting overnight appointments",()=>{
  assert.doesNotThrow(()=>validateSchedule({pickupDate:"2026-12-23",pickupCloseDate:"2026-12-24",pickupReadyTime:"22:00",pickupCloseTime:"02:00"}));
  assert.throws(()=>validateSchedule({pickupDate:"2026-12-23",pickupCloseDate:"2026-12-23",pickupReadyTime:"15:00",pickupCloseTime:"13:00"}));
  assert.throws(()=>validateSchedule({actualDelivery:"2026-12-22",actualPickup:"2026-12-23"}));
});
test("keeps existing shipment timestamps unchanged when the date is unchanged",()=>{
  const prior={pickupDate:new Date("2026-12-23T20:30:00Z"),deliveryDate:null,actualPickup:null,actualDelivery:null,scheduleDetails:{pickupReadyTime:"13:00",pickupCloseTime:"15:30"}};
  const details=shipmentSchedule(prior);
  assert.equal(details.pickupDate,"2026-12-23");
  assert.equal(details.pickupReadyTime,"13:00");
  assert.equal(shipmentScheduleDates(details,prior).pickupDate,prior.pickupDate);
  assert.equal(shipmentScheduleDates({...details,pickupDate:""},prior).pickupDate,null);
});
test("quote manual dates override rate defaults and explicit blanks stay blank",()=>{
  const details=quoteSchedule({pickupDate:"",deliveryDate:"2026-12-25",pickupReadyTime:"08:00"},{pickupDate:"2026-12-22",deliveryDate:"2026-12-23",transit:"1 Day"});
  assert.equal(details.pickupDate,"");
  assert.equal(details.deliveryDate,"2026-12-25");
  assert.equal(details.estimatedTransitDays,"1");
  assert.equal(shipmentScheduleDates(details).pickupDate,null);
});

test("read-only schedules omit blank fields while retaining order, midnight and zero transit days",()=>{
  const details={pickupDate:"2026-12-23",pickupReadyTime:"00:00",pickupCloseDate:"2026-12-23",actualPickup:"",pickupArrivalTime:"",estimatedTransitDays:"0",carrierPickupWeight:" ",deliveryDate:"2026-12-24",deliveryAppointmentDate:"",deliveryAppointmentStartTime:"",actualDelivery:"",deliverySignedBy:""};
  assert.deepEqual(populatedScheduleFields("pickup",details).map(field=>field.key),["pickupDate","pickupReadyTime","pickupCloseDate","estimatedTransitDays"]);
  assert.deepEqual(populatedScheduleFields("delivery",details).map(field=>field.key),["deliveryDate"]);
  assert.deepEqual(populatedScheduleFields("delivery",{...details,actualDelivery:"2026-12-24",deliverySignedBy:"Receiving"}).map(field=>field.key),["deliveryDate","actualDelivery","deliverySignedBy"]);
  assert.deepEqual(populatedScheduleFields("pickup",{}),[]);
  assert.equal(scheduleFields.pickup.length,14);
  assert.equal(scheduleFields.delivery.length,13);
});

test("shipment result schedule uses saved local appointment or ready time without inventing a time",async()=>{
  const {stopListSchedule}=await import("./stop-schedule");
  assert.deepEqual(stopListSchedule({pickupDate:"2026-12-23",pickupReadyTime:"08:00",pickupCloseTime:"16:30"},"pickup"),{date:"12/23/2026",time:"8:00 AM – 4:30 PM",appointment:false});
  assert.deepEqual(stopListSchedule({deliveryDate:"2026-12-24",deliveryAppointmentDate:"2026-12-25",deliveryAppointmentStartTime:"13:00"},"delivery"),{date:"12/25/2026",time:"1:00 PM",appointment:true});
  assert.deepEqual(stopListSchedule({deliveryDate:"2026-12-24"},"delivery"),{date:"12/24/2026",time:"",appointment:false});
  assert.deepEqual(stopListSchedule({},"pickup"),{date:"",time:"",appointment:false});
});
