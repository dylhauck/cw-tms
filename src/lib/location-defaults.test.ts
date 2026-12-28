import {test} from "node:test";
import assert from "node:assert/strict";
import {readLocationDefaults,applyLocationHours,locationAccessorialsForSide,storedQuoteAccessorials,locationAllowsSide,readLocationRole,readLocationNotes,applyLocationNotes,storedLocationAccessorials,storedLocationNotes} from "./location-defaults";
import {withAdditionalReferences} from "./shipment-references";
test("saved defaults preserve local hours and direction-specific accessorials",()=>{
 const form=new FormData();form.set("openTime","07:30");form.set("closeTime","16:00");for(const key of ["liftgatePickup","insideDelivery","freezeProtection"])form.append("locationAccessorial",key);
 const saved=readLocationDefaults(form);
 const defaults={...saved,accessorials:storedLocationAccessorials(saved.accessorials)};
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

test("saved location notes validate and support explicit clearing",()=>{
 const form=new FormData();
 assert.deepEqual(readLocationNotes(form),{});
 form.set("internalNotes","  Call dispatch first  ");form.set("instructions","Use dock 4\nCheck in at office.");
 assert.deepEqual(readLocationNotes(form),{internalNotes:"Call dispatch first",instructions:"Use dock 4\nCheck in at office."});
 form.set("instructions"," ");assert.equal(readLocationNotes(form).instructions,null);
 form.set("internalNotes","a".repeat(10001));assert.throws(()=>readLocationNotes(form));
});
test("location notes populate only the selected stop and replace stale defaults",()=>{
 const pickup=applyLocationNotes({destinationInstructions:"Keep existing delivery instructions"},"origin",{internalNotes:"Staff only",instructions:"Use shipping dock"});
 assert.deepEqual(pickup,{originInternalNotes:"Staff only",originInstructions:"Use shipping dock",destinationInstructions:"Keep existing delivery instructions"});
 const both=applyLocationNotes(pickup,"destination",{internalNotes:"Receiving contact",instructions:"Enter east gate"});
 assert.equal(both.originInternalNotes,"Staff only");assert.equal(both.destinationInstructions,"Enter east gate");
 assert.deepEqual(applyLocationNotes(both,"origin",{}),{...both,originInternalNotes:"",originInstructions:""});
});

test("location notes and accessorials share existing JSON storage without a schema change",()=>{
 const legacy=["liftgatePickup","insideDelivery"];
 assert.deepEqual(storedLocationAccessorials(legacy),legacy);
 assert.deepEqual(storedLocationNotes(legacy),{internalNotes:null,instructions:null});
 const form=new FormData();form.append("locationAccessorial","liftgatePickup");
 form.set("internalNotes","Staff only");form.set("instructions","Use dock 4");
 const saved=readLocationDefaults(form,legacy).accessorials;
 assert.deepEqual(storedLocationAccessorials(saved),["liftgatePickup"]);
 assert.deepEqual(storedLocationNotes(saved),{internalNotes:"Staff only",instructions:"Use dock 4"});
 form.delete("internalNotes");form.set("instructions","");
 const edited=readLocationDefaults(form,saved).accessorials;
 assert.deepEqual(storedLocationNotes(edited),{internalNotes:"Staff only",instructions:null});
 assert.deepEqual(storedLocationAccessorials(edited),["liftgatePickup"]);
});
