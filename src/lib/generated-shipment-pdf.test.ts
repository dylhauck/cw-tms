import assert from "node:assert/strict";
import {test} from "node:test";
import {generateShipmentPdf} from "./generated-shipment-pdf";
const shipment={shipmentNumber:"CWQ1",status:"BOOKED",serviceType:"LTL",customer:{name:"Customer"},carrier:{name:"Carrier"},originName:"Origin",destinationName:"Destination",pallets:2,pieces:4,weightLbs:"100",description:"Freight",buyRate:"123.45",sellRate:"678.90",margin:"555.45",originInternalNotes:"PRIVATE NOTE",pickupDate:null,deliveryDate:null,actualPickup:null,actualDelivery:null};
test("generated shipment documents separate customer and carrier prices",()=>{
 const quote=generateShipmentPdf("freight-quote",shipment).toString("latin1");
 const rate=generateShipmentPdf("rate-confirmation",shipment).toString("latin1");
 const bol=generateShipmentPdf("bill-of-lading",shipment).toString("latin1");
 assert.ok(quote.startsWith("%PDF-1.4"));assert.ok(quote.includes("$678.90"));assert.ok(!quote.includes("$123.45"));assert.ok(rate.includes("$123.45"));assert.ok(!rate.includes("$678.90"));assert.ok(!bol.includes("$123.45"));assert.ok(!bol.includes("$678.90"));
 for(const file of [quote,rate,bol]){assert.ok(!file.includes("PRIVATE NOTE"));assert.ok(file.includes("xref"));assert.ok(file.includes("%%EOF"));}
});
test("shipping labels use 4x6 inch pages and recorded handling unit count",()=>{
 const labels=generateShipmentPdf("shipping-labels",shipment).toString("latin1");
 assert.match(labels,/\/Count 2/);assert.match(labels,/\/MediaBox \[0 0 288 432\]/);assert.ok(labels.includes("HANDLING UNIT 2 OF 2"));
 assert.throws(()=>generateShipmentPdf("shipping-labels",{...shipment,pallets:null}),/handling unit count/);
 assert.throws(()=>generateShipmentPdf("shipping-labels",{...shipment,originAddress:"Long address ".repeat(100)}),/too long/);
});

test("CW BOL includes branded logo, operational fields and unsigned certifications",()=>{
 const bol=generateShipmentPdf("bill-of-lading",{...shipment,bolNumber:"CW-BOL-1",shipperReference:"REF-123",poNumber:"PO-456",loadReleaseNumber:"REL-789",carrierQuoteNumberOverride:"RATE-111",originInstructions:"Pickup at dock",destinationInstructions:"Call receiving",accessorials:["appointmentDelivery"],freightItems:[{pallets:2,pieces:4,weightLbs:"100",pieceType:"DRUMS",description:"Oil",nmfc:"145100-01",freightClass:"65"}]}).toString("latin1");
 for(const value of ["/CWLogo Do","/Subtype /Image","CW-BOL-1","REF-123","PO-456","REL-789","RATE-111","24560 S Kings Road","Pickup at dock","Call receiving","145100-01","COD amount","Trailer loaded","Freight counted","Time in","Time out","SHIPPER CERTIFICATION","CARRIER RECEIPT"])assert.ok(bol.includes(value),value);
 assert.ok(!bol.includes("Freight Watchers"));assert.ok(!bol.includes("PRIVATE NOTE"));
});

test("typical single-line freight BOL fits on one letter page and longer shipments paginate",()=>{
 const standard={...shipment,shipmentNumber:"133459530",bolNumber:"133459530",shipperReference:"26-2509",poNumber:"26-2509",loadReleaseNumber:"26-2509",carrierQuoteNumberOverride:"V8P2S2N",originName:"Example shipper",originAddress:"5625 West 115 St",originCity:"ALSIP",originState:"IL",originZip:"60803",originContactName:"Shipping",originContactPhone:"(312) 555-0100 - (708) 555-0100",destinationName:"Example receiver",destinationAddress:"2200 Gateway Blvd",destinationCity:"HEBRON",destinationState:"KY",destinationZip:"41048",destinationContactName:"Receiving",destinationContactPhone:"(859) 555-0100 ext. 2107",destinationContactEmail:"Scheduling@example.com",originInstructions:"PU# 26-2509",destinationInstructions:"Email to schedule delivery appt",pallets:5,pieces:71,pieceType:"PCS",weightLbs:"1500",description:"Plastic or Rubber Articles",lengthIn:40,widthIn:48,heightIn:85,nmfc:"156600-03",freightClass:"250",carrier:{name:"ESTES EXPRESS LINES"},accessorials:["appointmentDelivery"]};
 const bol=generateShipmentPdf("bill-of-lading",standard).toString("latin1");
 assert.match(bol,/\/Count 1\b/);
 const multi=generateShipmentPdf("bill-of-lading",{...standard,freightItems:Array.from({length:30},(_,i)=>({pallets:1,pieces:2,weightLbs:"100",description:"Freight item "+i,nmfc:"156600-03",freightClass:"250"}))}).toString("latin1");
 assert.ok(!multi.includes("/Count 1 "));assert.ok(multi.includes("Freight item 29"));assert.ok(multi.includes("CARRIER RECEIPT"));
});
