import assert from "node:assert/strict";
import { test } from "node:test";
import { readStopDetails, readStopDetailSection, readStopNotes, pickStopDetails } from "./stop-details";
import { shipmentAccessorialCatalog, shipmentAccessorialGroups, shipmentAccessorialColumns, type ShipmentAccessorial } from "./shipment-accessorials";
import { accessorials as apiAccessorials } from "./rating/types";
import { readShipmentEdit, readFullShipmentEdit, shipmentDateInput, updateScheduledDate, storedAccessorials } from "./shipment-edit";

function form() {
  const result = new FormData();
  for (const [key,value] of Object.entries({ serviceType:"LTL", carrierId:"", assignedToId:"", pickupDate:"2026-12-23", deliveryDate:"2026-12-24", pieces:"4", pallets:"1", weightLbs:"1764.25", pieceType:"PALLETS", freightClass:"85", nmfc:"44500-03", description:"Test freight", notes:"" })) result.set(key,value);
  return result;
}
test("shipment editing validates details and preserves decimals", () => {
  const data = readShipmentEdit(form());
  assert.equal(data.weightLbs,"1764.25");
  assert.equal(data.pallets,1);
  assert.equal(data.notes,null);
  const bad = form(); bad.set("pieces","-1");
  assert.throws(() => readShipmentEdit(bad));
});
test("invalid dates or reversed schedule are rejected", () => {
  const bad = form(); bad.set("deliveryDate","2026-12-22");
  assert.throws(() => readShipmentEdit(bad));
  bad.set("deliveryDate","2027-02-30");
  assert.throws(() => readShipmentEdit(bad));
});
test("unchanged scheduled date retains its original timestamp", () => {
  const prior = new Date("2026-12-23T21:45:00Z");
  assert.equal(shipmentDateInput(prior),"2026-12-23");
  assert.equal(updateScheduledDate("2026-12-23",prior),prior);
  assert.equal(updateScheduledDate("",prior),null);
});


function fullForm() {
  const data = form();
  for (const [key,value] of Object.entries({ customerId:"customer1",requestedById:"",status:"IN_TRANSIT",lengthIn:"48",widthIn:"48",heightIn:"43",miles:"25",buyRate:"155.85",sellRate:"183.35",actualPickup:"",actualDelivery:"",version:"2026-12-22T20:00:00.000Z",carrierQuoteNumber:"00123",carrierQuoteExpiration:"2026-12-31",proNumber:"0001" })) data.set(key,value);
  for (const prefix of ["origin","destination"]) for (const [key,value] of Object.entries({name:"Test",address:"1 Main St",address2:"",city:"Chicago",state:"IL",zip:"00501",country:"USA"})) data.set(prefix+"_"+key,value);
  data.append("accessorial","hazmat");
  data.append("accessorial","hazmat");
  return data;
}
test("full shipment edit includes addresses, references, prices, status and unique accessorials", () => {
  const data=readFullShipmentEdit(fullForm());
  assert.equal(data.origin.country,"US");
  assert.equal(data.origin.zip,"00501");
  assert.equal(data.carrierQuoteNumberOverride,"00123");
  assert.equal(data.buyRate,"155.85");
  assert.deepEqual(data.accessorials,["hazmat"]);
  assert.equal(data.status,"IN_TRANSIT");
  assert.equal(data.lengthIn,"48");
});
test("full shipment edit rejects invalid statuses and unsupported accessorials", () => {
  const data=fullForm();
  data.set("status","CANCELLED");
  assert.throws(()=>readFullShipmentEdit(data));
  data.set("status","BOOKED");
  data.append("accessorial","unknown");
  assert.throws(()=>readFullShipmentEdit(data));
  assert.deepEqual(storedAccessorials(["hazmat","unknown"]),["hazmat"]);
  assert.equal(storedAccessorials(null),null);
});


test("operational accessorials are alphabetical by group and keep legacy API keys", () => {
  const groups = shipmentAccessorialGroups();
  const labels = groups.map(g => g.keys.map(k => shipmentAccessorialCatalog[k].label));
  assert.deepEqual(labels, [
    ["Appointment","Driver Assist","Inside","Liftgate","Limited Access","Notify","Residential","Weekend Service"],
    ["Corrected BOL","Detention","Freeze Protection","Hazardous Materials","Layover","Lumper","Over Length - 8ft but less than 12ft","Over Length - 12ft but less than 16ft","Over Length - 16ft but less than 20ft","Over Length - 20ft to max","Reconsignment","Redelivery","Sort and Seg","Storage","TONU","Trade Show","Weight and Inspection"],
    ["Appointment","Driver Assist","Inside","Liftgate","Limited Access","Notify","Residential","Weekend Service"],
  ]);
  assert.equal(new Set(groups.flatMap(g=>g.keys)).size,33);
  assert.ok(Object.keys(apiAccessorials).every(k=>Object.hasOwn(shipmentAccessorialCatalog,k)));
  assert.equal(Object.keys(apiAccessorials).length,9);
  assert.deepEqual(shipmentAccessorialGroups(["arrivalNotification","notifyPickup","liftgateDelivery"]).map(g=>g.keys), [["notifyPickup"],[],["liftgateDelivery","arrivalNotification"]]);
});
test("all expanded shipment accessorials can be saved and loaded independently of live rating", () => {
  const data=fullForm();
  data.delete("accessorial");
  const keys=Object.keys(shipmentAccessorialCatalog) as ShipmentAccessorial[];
  for(const key of keys) data.append("accessorial",key);
  assert.deepEqual(readFullShipmentEdit(data).accessorials,keys);
  assert.deepEqual(storedAccessorials(keys),keys);
});


test("pickup and delivery contact information, internal notes and instructions are independent", () => {
  const data=fullForm();
  data.set("originContactName","  Shipping Desk ");
  data.set("originContactPhone","555-0100 ext. 4");
  data.set("originContactEmail","shipping@example.com");
  data.set("originInternalNotes","Internal only");
  data.set("originInstructions","Check in at gate");
  data.set("destinationContactName","Receiving Desk");
  data.set("destinationInternalNotes","Internal destination notes");
  data.set("destinationInstructions","Dock 2\nCall ahead");
  const parsed=readFullShipmentEdit(data);
  assert.equal(parsed.originContactName,"Shipping Desk");
  assert.equal(parsed.originContactPhone,"555-0100 ext. 4");
  assert.equal(parsed.destinationContactName,"Receiving Desk");
  assert.equal(parsed.originInternalNotes,"Internal only");
  assert.equal(parsed.destinationInstructions,"Dock 2\nCall ahead");
  assert.deepEqual(readStopDetailSection(data,"origin","internal"),{originInternalNotes:"Internal only"});
  assert.equal(pickStopDetails(parsed).destinationInternalNotes,"Internal destination notes");
});
test("explicit blank clears notes, omitted fields stay unchanged, and invalid contacts are rejected",()=>{
  const data=new FormData();
  assert.deepEqual(readStopDetails(data),{});
  data.set("destinationInstructions"," ");
  assert.deepEqual(readStopDetails(data),{destinationInstructions:null});
  data.set("originContactEmail","invalid");
  assert.throws(()=>readStopDetails(data),/Invalid contact email/);
  data.delete("originContactEmail");
  data.set("originInternalNotes","a".repeat(10001));
  assert.throws(()=>readStopDetails(data),/too long/);
});

test("accessorial columns contain no more than six entries and retain sorted order", () => {
  const groups = shipmentAccessorialGroups();
  assert.deepEqual(groups.map(group => shipmentAccessorialColumns(group.keys).map(c => c.length)), [[6,2],[6,6,5],[6,2]]);
  for (const group of groups) assert.deepEqual(shipmentAccessorialColumns(group.keys).flat(), group.keys);
  assert.deepEqual(shipmentAccessorialColumns([]), []);
});


test("combined notes and contact edits are confined to their own stop and section", () => {
  const data = new FormData();
  data.set("originContactName", "Shipping");
  data.set("originInternalNotes", "Private note");
  data.set("originInstructions", "Call on arrival");
  data.set("destinationInternalNotes", "Receiving note");
  data.set("destinationInstructions", " ");
  assert.deepEqual(readStopDetailSection(data, "origin", "contact"), {originContactName: "Shipping"});
  assert.deepEqual(readStopNotes(data, "origin"), {originInternalNotes: "Private note", originInstructions: "Call on arrival"});
  assert.deepEqual(readStopNotes(data, "destination"), {destinationInternalNotes: "Receiving note", destinationInstructions: null});
});


test("full shipment edit accepts manual carrier input and linehaul pickup number", () => {
  const data = fullForm();
  data.delete("carrierId");
  data.set("carrierName","Local Carrier");
  data.set("linehaulPickupNumber","000123");
  const parsed=readFullShipmentEdit(data);
  assert.equal(parsed.carrierId,null);
  assert.equal(parsed.linehaulPickupNumber,"000123");
});

test("completed is an editable shipment status", () => {
  const data=fullForm();
  data.set("status","COMPLETED");
  assert.equal(readFullShipmentEdit(data).status,"COMPLETED");
});
