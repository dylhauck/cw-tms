import {test} from "node:test";
import assert from "node:assert/strict";
import {directoryPage,directoryQuery,companyDirectoryWhere,staffDirectoryWhere,commodityDirectoryWhere} from "./directory-search";
test("directory pagination is limited to 25 and clamps invalid or outdated pages",()=>{
 assert.deepEqual(directoryPage({page:"2"},61),{page:2,pages:3,total:61,skip:25,take:25});
 assert.equal(directoryPage({page:"100"},61).skip,50);
 for(const page of ["0","-1","abc","2.5"])assert.equal(directoryPage({page},61).page,1);
 assert.equal(directoryPage({page:"99"},0).page,1);
 assert.equal(directoryQuery({q:["  RNA  ","ignored"]},"q"),"RNA");
});
test("commodity description and NMFC filters are combined and scoped to the customer",()=>{
 const where=commodityDirectoryWhere("customer1","safflower oil","145100");
 assert.equal(where.customerId,"customer1");
 assert.equal(Array.isArray(where.AND)&&where.AND.length,3);
 assert.deepEqual(Array.isArray(where.AND)&&where.AND[2],{nmfc:{contains:"145100",mode:"insensitive"}});
});
test("staff search supports full names and remains customer-scoped",()=>{
 const where=staffDirectoryWhere("Jane Smith","customer1");
 assert.equal(where.customerId,"customer1");
 assert.equal(where.userType,"CUSTOMER");
 assert.equal(Array.isArray(where.AND)&&where.AND.length,2);
 assert.deepEqual(staffDirectoryWhere("").customerId,{not:null});
 const company=companyDirectoryWhere("RNA Chicago");
 assert.equal(Array.isArray(company.AND)&&company.AND.length,2);
});
