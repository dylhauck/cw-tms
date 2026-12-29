import assert from "node:assert/strict";
import {test} from "node:test";
import {assignmentIds,assignmentSelection,matchesAssignment,replacePrimaryAssignment} from "./record-assignments";
import {withAdditionalReferences} from "./shipment-references";
test("multiple assignments match either employee and retain existing primary",()=>{
 const record={assignedToId:"a",scheduleDetails:{additionalAssigneeIds:["b","a","b"]}};
 assert.deepEqual(assignmentIds(record),["a","b"]);
 assert.equal(matchesAssignment(record,"b","none"),true);
 assert.equal(matchesAssignment(record,"none","none"),false);
 assert.deepEqual(assignmentSelection(["b","c","b"]),{assignedToId:"b",additionalAssigneeIds:["c"]});
 assert.deepEqual(replacePrimaryAssignment(record.scheduleDetails,"b"),{assignedToId:"b",additionalAssigneeIds:["a"]});
});
test("schedule edits preserve assignment IDs and quote alerts",()=>{
 const prior={additionalAssigneeIds:["b"],operationsFlags:["delayed"]};
 const result=withAdditionalReferences({pickupReadyTime:"08:00"},prior);
 assert.deepEqual(result.additionalAssigneeIds,["b"]);
 assert.deepEqual(result.operationsFlags,["delayed"]);
 assert.deepEqual(withAdditionalReferences({operationsFlags:[]},prior).operationsFlags,[]);
});
