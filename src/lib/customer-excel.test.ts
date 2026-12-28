import {test} from "node:test";
import assert from "node:assert/strict";
import {customerImport,commodityImport,locationImport,keyFor} from "./customer-excel";
import {makeWorkbook,readWorkbook} from "./customer-workbook";
test("Excel preserves text identifiers and round-trips customer data",async()=>{
 const bytes=await makeWorkbook("customers",[{name:"Example",physicalZip:"00501",isActive:false,customerNotes:"Line 1\nLine 2"}]);
 const [item]=await readWorkbook("customers",Buffer.from(bytes));
 const result=customerImport(item.row);
 assert.equal(result.data.physicalZip,"00501");assert.equal(result.data.isActive,false);assert.equal(result.notes,"Line 1\nLine 2");
 assert.equal(keyFor("customers",{name:" Example "}),keyFor("customers",{name:"example"}));
});
test("Excel supports location defaults and distinguishes origin and destination",()=>{
 const input={companyName:"Example",address:"1 Main",city:"Town",state:"IL",zip:"00601",locationRole:"Origin",openTime:"07:00",closeTime:"15:00",accessorials:"liftgatePickup; insideDelivery",instructions:"Dock 4"};
 const {data}=locationImport(input);
 assert.equal(data.locationRole,"ORIGIN");assert.deepEqual(data.accessorials.accessorials,["liftgatePickup","insideDelivery"]);assert.equal(data.accessorials.instructions,"Dock 4");
 assert.notEqual(keyFor("locations",data),keyFor("locations",{...data,locationRole:"DESTINATION"}));
 assert.throws(()=>locationImport({...input,closeTime:"06:00"}));
});
test("Excel preserves commodity hazmat and validates rows",()=>{
 const input={description:"Oil",nmfc:"00123-01",weightLbs:"100",pieceType:"DRUMS",hazmat:"Yes",unNumber:"UN 1234",hazardClass:"3",packingGroup:"II",emergencyContactCompany:"Example",emergencyContactNumber:"555-0100"};
 const {data,hazmat}=commodityImport(input);assert.equal(data.nmfc,"00123-01");assert.equal(hazmat?.unNumber,"UN 1234");assert.throws(()=>commodityImport({...input,unNumber:""}));assert.throws(()=>commodityImport({...input,weightLbs:"-1"}));
 assert.equal(keyFor("commodities",data),keyFor("commodities",{...data,weightLbs:"100.00"}));
});
test("empty template and invalid workbook are handled",async()=>{
 assert.deepEqual(await readWorkbook("locations",Buffer.from(await makeWorkbook("locations",[]))),[]);
 await assert.rejects(readWorkbook("customers",Buffer.from("not xlsx")));
});
