import {test} from "node:test";
import assert from "node:assert/strict";
import {carrierIdentitySchema,emptyCarrierDetails,carrierDetailsSchema,carrierMetadata,storedCarrierDetails,insuranceStatus,carrierDirectoryWhere,safeLink} from "./carrier-profile";
import {lookupPath,parseCarrierResults} from "./fmcsa-carrier";
test("carrier identity supports all modes, manual entry and normalized identifiers",()=>{
 const base={name:"Air Carrier",scac:"abfs",mcNumber:"",dotNumber:"",phone:"",email:"",website:"",isActive:false};
 assert.equal(carrierIdentitySchema.parse(base).scac,"ABFS");
 assert.equal(carrierIdentitySchema.parse({...base,mcNumber:"MC-123",dotNumber:"USDOT 456"}).dotNumber,"456");
 assert.equal(carrierIdentitySchema.safeParse({...base,website:"javascript:alert(1)"}).success,false);
 assert.equal(safeLink("https://example.com/doc"),true);
 assert.equal(carrierDirectoryWhere("ABC","active").isActive,true);
 assert.deepEqual(carrierDirectoryWhere("MC # 123",""),carrierDirectoryWhere("123",""));
 assert.deepEqual(carrierDirectoryWhere("USDOT 456",""),carrierDirectoryWhere("456",""));
});
test("carrier details round trip in existing metadata",()=>{
 const details=emptyCarrierDetails();details.services=["LTL","Air"];details.notes="Internal";details.contacts=[{name:"Dispatch",role:"Dispatch",email:"",phone:"",mobile:"",notes:""}];
 assert.deepEqual(storedCarrierDetails(carrierMetadata("carrier",details)),details);
 assert.equal(storedCarrierDetails(null).authorityStatus,"Not reviewed");
 const policy={type:"Auto Liability" as const,insurer:"Test",policyNumber:"1",limit:"1000000",effective:"2026-01-01",expiration:"2026-12-01",agent:"",agentPhone:"",certificateUrl:""};
 details.policies=[policy];assert.equal(carrierDetailsSchema.safeParse(details).success,true);assert.equal(insuranceStatus(policy,"2026-12-28"),"Expired");
 details.policies=[{...policy,expiration:"2025-01-01"}];assert.equal(carrierDetailsSchema.safeParse(details).success,false);
});
test("FMCSA lookup normalizes documented response envelopes without inventing authority",()=>{
 assert.equal(lookupPath("name","A & B"),"carriers/name/A%20%26%20B");assert.equal(lookupPath("mc","MC-123"),"carriers/docket-number/123");assert.throws(()=>lookupPath("dot","../abc"));
 const [row]=parseCarrierResults({content:[{carrier:{legalName:"Test Carrier",dotNumber:123,phyStreet:"Main St",allowToOperate:"Y"}}]});
 assert.equal(row.name,"Test Carrier");assert.equal(row.dotNumber,"123");assert.equal(row.mcNumber,"");assert.equal(row.registrationStatus,"Allowed to operate");
 assert.deepEqual(parseCarrierResults({content:null}),[]);
});
