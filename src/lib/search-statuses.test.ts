import { additionalReferenceFields, storedAdditionalReferences, withAdditionalReferences } from "./shipment-references";
import assert from "node:assert/strict";
import { test } from "node:test";
import { selectedSearchStatuses, shipmentStatusOptions, quoteStatusOptions } from "./search-statuses";
import { matchesRecordFilters, buildRecordFilterOptions, recordFilterHref } from "./record-search-filters";
import { serviceLevelCatalog } from "./service-levels";

test("multi-status choices override the default, and clearing all selects every status",()=>{
  assert.deepEqual(selectedSearchStatuses({},"active",shipmentStatusOptions),["active"]);
  assert.deepEqual(selectedSearchStatuses({statusSelection:"1",statusChoice:["booked","in-transit","cancelled","booked"]},"active",shipmentStatusOptions),["booked","in-transit","cancelled"]);
  assert.deepEqual(selectedSearchStatuses({statusSelection:"1"},"active",shipmentStatusOptions),["all"]);
  assert.deepEqual(selectedSearchStatuses({statusChoice:["pending","lost"]},"all",quoteStatusOptions),["pending","lost"]);
  assert.deepEqual(selectedSearchStatuses({statusChoice:["lost","booked"]},"active",shipmentStatusOptions),["lost","booked"]);
  assert.deepEqual(selectedSearchStatuses({statusChoice:"lost"},"active",shipmentStatusOptions),["lost"]);
  assert.deepEqual(selectedSearchStatuses({},"billing-candidates",shipmentStatusOptions),["billing-candidates"]);
});
test("origin and destination are directional and combine with each other",()=>{
  const record={status:"BOOKED",customerId:"c",customer:{name:"Customer"},createdAt:new Date("2026-12-23"),assignedToId:null,assignedTo:null,carrierNameOverride:null,carrier:null,scheduleDetails:null,originName:"Alpha Warehouse",originZip:"06001",destinationName:"Beta Receiving",destinationZip:"60606"};
  assert.equal(matchesRecordFilters(record,{originCompany:"alpha",originZip:"06001",destinationCompany:"beta",destinationZip:"60606"}),true);
  assert.equal(matchesRecordFilters(record,{originCompany:"beta"}),false);
  assert.equal(matchesRecordFilters(record,{originZip:"60606",destinationZip:"06001"}),false);
  assert.equal(matchesRecordFilters(record,{originCompany:"Alpha",originZip:"60606"}),false);
});

test("quick search matches a shipment reference or company and combines with detailed filters",()=>{
  const record={status:"LOST",quoteNumber:"CW-12345",poNumber:"PO-456",customerId:"c",customer:{name:"Customer"},createdAt:new Date("2026-12-23"),assignedToId:null,assignedTo:null,carrierNameOverride:null,carrier:null,scheduleDetails:null,originName:"Alpha Warehouse"};
  assert.equal(matchesRecordFilters(record,{q:"12345"}),true);
  assert.equal(matchesRecordFilters(record,{q:"po-456"}),true);
  assert.equal(matchesRecordFilters(record,{q:"alpha"}),true);
  assert.equal(matchesRecordFilters(record,{q:"customer",originCompany:"beta"}),false);
  assert.equal(matchesRecordFilters(record,{q:"no match"}),false);
});

test("additional reference filters and quick search match persisted reference values",()=>{
  const form=new FormData();
  for(const [i,{key}] of additionalReferenceFields.entries())form.set(key,"000"+i);
  const schedule=withAdditionalReferences({pickupReadyTime:"13:00",operationsFlags:["volume"]},undefined,form);
  const record={status:"BOOKED",customerId:"c",customer:{name:"Customer"},createdAt:new Date("2026-12-23"),assignedToId:null,assignedTo:null,carrierNameOverride:null,carrier:null,scheduleDetails:schedule,quoteNumber:"CW-123",carrierQuoteNumberOverride:"CARRIER-456"};
  for(const [i,{key}] of additionalReferenceFields.entries()){
    assert.equal(matchesRecordFilters(record,{referenceType:key,reference:"000"+i}),true);
    assert.equal(matchesRecordFilters(record,{q:"000"+i}),true);
    assert.equal(matchesRecordFilters(record,{referenceType:key,reference:"not present"}),false);
  }
  assert.equal(matchesRecordFilters(record,{referenceType:"quote",reference:"CARRIER-456"}),true);
  assert.equal(matchesRecordFilters(record,{referenceType:"quote",reference:"CW-123"}),true);
  assert.equal(schedule.pickupReadyTime,"13:00");
  const changed=new FormData();changed.set("boothNumber","");
  const next=withAdditionalReferences({pickupReadyTime:"14:00"},schedule,changed);
  assert.equal(storedAdditionalReferences(next).boothNumber,undefined);
  assert.equal(storedAdditionalReferences(next).appointmentNumber,"0001");
  assert.equal(next.pickupReadyTime,"14:00");
});

test("standard service levels remain available even without matching shipments",()=>{
  const options=buildRecordFilterOptions([], {staff:[],customers:[],carriers:[]}, {}).serviceLevel;
  for(const label of serviceLevelCatalog) assert.ok(options.some(option=>option.label===label && option.value===label.toLowerCase()),label);
  assert.equal(new Set(options.map(option=>option.value)).size,options.length);
  assert.ok(options.some(option=>option.value==="guaranteed"));
  assert.ok(options.some(option=>option.value==="__none__"));
});

test("tariff search matches saved tariff text and combines with other filters",()=>{
  const form=new FormData();
  form.set("tariff","CW LTL 2026");
  const record={status:"BOOKED",customerId:"c",customer:{name:"Customer"},createdAt:new Date("2026-12-23"),assignedToId:null,assignedTo:null,carrierNameOverride:null,carrier:null,scheduleDetails:withAdditionalReferences({},undefined,form),shipperReference:"ABC"};
  assert.equal(matchesRecordFilters(record,{tariff:"ltl",shipperRef:"abc"}),true);
  assert.equal(matchesRecordFilters(record,{tariff:"truckload"}),false);
  assert.equal(matchesRecordFilters({...record,scheduleDetails:null},{tariff:"ltl"}),false);
  assert.equal(matchesRecordFilters(record,{tariff:""}),true);
  assert.equal(matchesRecordFilters(record,{q:"CW LTL"}),true);
  assert.equal(recordFilterHref("/dashboard/shipments",{tariff:"CW LTL"}),"/dashboard/shipments?tariff=CW+LTL");
});

test("shipment search URLs preserve the advanced panel preference",()=>{
  assert.equal(recordFilterHref("/dashboard/shipments",{advanced:"hidden",q:"ABC"}),"/dashboard/shipments?advanced=hidden&q=ABC");
  assert.equal(recordFilterHref("/dashboard/shipments",{advanced:"shown"}),"/dashboard/shipments?advanced=shown");
  assert.equal(recordFilterHref("/dashboard/quotes",{advanced:"hidden"}),"/dashboard/quotes");
});

test("ABF tariff defaults to the configured name and remains searchable",()=>{
  const record={status:"BOOKED",customerId:"c",customer:{name:"Customer"},createdAt:new Date("2026-12-23"),assignedToId:null,assignedTo:null,carrierNameOverride:null,carrier:{name:"ABF Freight, Inc.",scac:"ABFS"},scheduleDetails:null};
  assert.equal(matchesRecordFilters(record,{tariff:"3PL - CW Worldwide, Inc. - ABFS"}),true);
  assert.equal(matchesRecordFilters(record,{q:"ABFS"}),true);
  assert.equal(matchesRecordFilters({...record,carrier:{name:"Other",scac:"OTHR"}},{tariff:"ABFS"}),false);
  const form=new FormData();form.set("tariff","Custom ABF tariff");
  assert.equal(matchesRecordFilters({...record,scheduleDetails:withAdditionalReferences({},undefined,form)},{tariff:"Custom ABF"}),true);
});
