import {test} from "node:test";
import assert from "node:assert/strict";
import {readLocationDefaults,applyLocationHours,locationAccessorialsForSide,storedQuoteAccessorials,locationAllowsSide,readLocationRole} from "./location-defaults";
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

test("saved locations are restricted to the selected stop type",()=>{
 const form=new FormData();form.set("locationRole","ORIGIN");assert.equal(readLocationRole(form),"ORIGIN");
 assert.equal(locationAllowsSide("ORIGIN","origin"),true);assert.equal(locationAllowsSide("ORIGIN","destination"),false);
 assert.equal(locationAllowsSide("DESTINATION","origin"),false);assert.equal(locationAllowsSide("DESTINATION","destination"),true);
 for(const side of ["origin","destination"] as const){assert.equal(locationAllowsSide("BOTH",side),true);assert.equal(locationAllowsSide(undefined,side),true);}
 form.set("locationRole","bad");assert.throws(()=>readLocationRole(form));
});
