import {test} from "node:test";
import assert from "node:assert/strict";
import {attachmentTypes,attachmentFileName,attachmentSize,isAttachmentType,MAX_ATTACHMENT_BYTES} from "./attachment-types";
test("carrier attachment catalog matches all provided categories",()=>{
 assert.equal(attachmentTypes.length,29);
 assert.equal(new Set(attachmentTypes).size,29);
 for(const value of ["Accessorial Auth","Carrier Packet","Insurance","Letter of Authority","W9","POD","Document"])assert.equal(isAttachmentType(value),true);
 assert.equal(isAttachmentType("Unknown"),false);
});
test("attachment filenames are restricted to supported formats",()=>{
 assert.equal(attachmentFileName("Certificate of Insurance.pdf"),"Certificate of Insurance.pdf");
 assert.equal(attachmentFileName("C:\\fakepath\\W9.PDF"),"W9.PDF");
 assert.equal(attachmentFileName("payload.exe"),null);
 assert.equal(attachmentFileName("payload.svg"),null);
 assert.equal(attachmentFileName("pdf"),null);
 assert.equal(MAX_ATTACHMENT_BYTES,3145728);
 assert.equal(attachmentSize(1048576),"1.0 MB");
});
