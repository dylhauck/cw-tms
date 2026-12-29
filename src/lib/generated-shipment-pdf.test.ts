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
