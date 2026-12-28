import {test} from "node:test";
import assert from "node:assert/strict";
import {readLocationDefaults,applyLocationHours,locationAccessorialsForSide,storedQuoteAccessorials} from "./location-defaults";
import {withAdditionalReferences} from "./shipment-references";
test("saved defaults preserve local hours and direction-specific accessorials",()=>{
 const form=new FormData();form.set("openTime","07:30");form.set("closeTime","16:00");for(const key of ["liftgatePickup","insideDelivery","freezeProtection"])form.append("locationAccessorial",key);
 const defaults=readLocationDefaults(form);
 assert.deepEqual(locationAccessorialsForSide(defaults,"pickup"),["liftgatePickup","freezeProtection"]);
 assert.deepEqual(locationAccessorialsForSide(defaults,"delivery"),["insideDelivery","freezeProtection"]);
 assert.deepEqual(applyLocationHours({deliveryReadyTime:"08:00"},"pickup",defaults),{deliveryReadyTime:"08:00",pickupReadyTime:"07:30",pickupCloseTime:"16:00"});
 form.set("closeTime","06:00");assert.throws(()=>readLocationDefaults(form));
});
test("quote accessorials survive schedule updates and can be cleared explicitly",()=>{
 const form=new FormData();form.set("shipmentAccessorialsPresent","1");form.append("accessorial","liftgatePickup");
 const initial=withAdditionalReferences({}, {}, form);
 const next=withAdditionalReferences({pickupReadyTime:"09:00"},initial);
 assert.deepEqual(storedQuoteAccessorials(next),["liftgatePickup"]);
 form.delete("accessorial");
 assert.deepEqual(storedQuoteAccessorials(withAdditionalReferences(next,next,form)),[]);
});
