import assert from "node:assert/strict";
import {test} from "node:test";
import {recordActivityChanges} from "./record-activity-diff";

test("audit records exact field changes and ignores equivalent values",()=>{
 const old={shipperReference:"ABC",pieceType:"DRUMS",weightLbs:"100.00",buyRate:"100.0"};
 const next={...old,shipperReference:"DEF",pieceType:"TOTES",weightLbs:"100",buyRate:"100.00"};
 assert.deepEqual(recordActivityChanges(old,next),['Changed Shipper Reference from "ABC" to "DEF".','Changed Line Item 1 — Piece Type from "Drums" to "Totes".']);
 assert.deepEqual(recordActivityChanges(old,old),[]);
});
test("audit detects removed freight without mislabeling subsequent rows",()=>{
 const first={description:"Oil",pieceType:"DRUMS"},second={description:"Boxes",pieceType:"BOXES"};
 const changes=recordActivityChanges({freightItems:[first,second]},{freightItems:[second]});
 assert.equal(changes.length,1);
 assert.match(changes[0],/^Removed Line Item 1 .*Description: Oil/);
});
test("audit includes staff, schedule, accessorials and pricing",()=>{
 const old={assignedTo:{firstName:"A",lastName:"Staff"},scheduleDetails:{pickupReadyTime:"08:00"},accessorials:[],pricingDetails:[{label:"Linehaul",qty:"1",buy:"100",sell:"120"},{label:"Fuel",qty:"",buy:"",sell:""}]};
 const next={...old,assignedTo:{firstName:"B",lastName:"Staff"},scheduleDetails:{pickupReadyTime:"09:00"},accessorials:["liftgatePickup"],pricingDetails:[{label:"Linehaul",qty:"2",buy:"100",sell:"120"},old.pricingDetails[1]]};
 const changes=recordActivityChanges(old,next);
 assert.ok(changes.some(c=>c.includes('Assigned Staff from "A Staff" to "B Staff"')));
 assert.ok(changes.some(c=>c.includes('Ready Time from "08:00" to "09:00"')));
 assert.ok(changes.some(c=>c.includes('Accessorial — Pickup — Liftgate')&&c.includes('"Not selected" to "Selected"')));
 assert.ok(changes.some(c=>c.includes('Quantity from "1" to "2"')));
});
