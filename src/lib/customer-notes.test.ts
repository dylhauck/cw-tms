import {test} from "node:test";
import assert from "node:assert/strict";
import {storedCustomerNotes,readCustomerNotes,customerNotesActivity,suggestedCustomerNotes} from "./customer-notes";
test("customer notes use account metadata and distinguish cleared from unset",()=>{
 assert.equal(storedCustomerNotes([]),null);
 assert.equal(storedCustomerNotes([{metadata:{kind:"other",notes:"private"}}]),null);
 const a=customerNotesActivity("Account instructions","staff");
 assert.equal(storedCustomerNotes([a]),"Account instructions");
 assert.equal(storedCustomerNotes([customerNotesActivity("","staff"),a]),"");
});
test("customer note fields validate and support clearing",()=>{
 const form=new FormData();assert.equal(readCustomerNotes(form),undefined);
 form.set("customerNotes","  pricing notes\ncall before delivery ");assert.equal(readCustomerNotes(form),"pricing notes\ncall before delivery");
 form.set("customerNotes"," ");assert.equal(readCustomerNotes(form),"");
 form.set("customerNotes","x".repeat(10001));assert.throws(()=>readCustomerNotes(form));
});
test("existing shipment notes can be reviewed without overwriting account notes",()=>{
 assert.equal(suggestedCustomerNotes([{notes:"older",updatedAt:new Date(0)},{notes:"latest",updatedAt:new Date(1)},{notes:" ",updatedAt:new Date(2)}]),"latest");
 assert.equal(suggestedCustomerNotes([]),"");
});
