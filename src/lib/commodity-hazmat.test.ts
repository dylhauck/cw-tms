import {test} from "node:test";
import assert from "node:assert/strict";
import {readCommodityHazmat,storedCommodityHazmat,commodityHazmatMetadata,commodityHazmatWhere,validateItemHazmat,recordHazmat,itemHazmat,withHazmatAccessorial} from "./commodity-hazmat";
test("hazmat details persist in scoped existing metadata and can be cleared",()=>{
 const form=new FormData();
 assert.equal(readCommodityHazmat(form),undefined);
 form.set("hazmatFieldsPresent","1");assert.equal(readCommodityHazmat(form),null);
 form.set("hazmat","on");
 for(const [key,value] of Object.entries({unNumber:"UN 1234",hazardClass:"3",packingGroup:"II",emergencyContactCompany:"Example contact",emergencyContactNumber:"555-0100"}))form.set(key,value);
 const details=readCommodityHazmat(form);
 assert.ok(details);
 assert.deepEqual(storedCommodityHazmat(commodityHazmatMetadata("item",details)),details);
 assert.equal(storedCommodityHazmat(commodityHazmatMetadata("item",null)),null);
 assert.equal(commodityHazmatWhere("customer","item").customerId,"customer");
 form.set("unNumber","invalid");assert.throws(()=>readCommodityHazmat(form));
 form.set("unNumber","UN 1234");form.set("packingGroup","N/A");assert.equal(readCommodityHazmat(form)?.packingGroup,"N/A");
 form.delete("hazmat");assert.equal(readCommodityHazmat(form),null);
});

test("hazmat snapshots validate and automatically mark freight as hazardous",()=>{
 const details={unNumber:"UN 1234",hazardClass:"3",packingGroup:"II",emergencyContactCompany:"Example",emergencyContactNumber:"555-0100"};
 assert.deepEqual(validateItemHazmat(details),details);
 assert.deepEqual(recordHazmat({commodityHazmat:details}),details);
 assert.deepEqual(itemHazmat({hazmat:details}),details);
 assert.deepEqual(withHazmatAccessorial(["liftgatePickup"],true),["liftgatePickup","hazmat"]);
 assert.deepEqual(withHazmatAccessorial(["hazmat"],true),["hazmat"]);
 assert.equal(validateItemHazmat(null),null);
 assert.throws(()=>validateItemHazmat({...details,unNumber:"invalid"}));
});
