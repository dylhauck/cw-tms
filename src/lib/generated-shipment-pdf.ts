// Small, server-side PDF writer for printable shipment paperwork. No external service.
import {generatedShipmentDocuments,type GeneratedDocumentKind} from "./generated-document-types";
import {formatStopAddress,recordStop} from "./stop-address";
import {shipmentSchedule,quoteSchedule,stopListSchedule} from "./stop-schedule";
import {hazmatFields,itemHazmat,recordHazmat} from "./commodity-hazmat";
import {shipmentAccessorialCatalog,isShipmentAccessorial} from "./shipment-accessorials";
import {storedQuoteAccessorials} from "./location-defaults";
import {pricingRows} from "./shipment-pricing";
import {savedRatingSchema} from "./rating/types";
import {carrierDisplayName} from "./shipment-references";

type Data=Record<string,unknown>;
const obj=(value:unknown):Data=>value&&typeof value==="object"&&!Array.isArray(value)?value as Data:{};
const str=(value:unknown)=>value==null?"":String(value);
const display=(value:unknown)=>str(value)||"Not entered";
const money=(value:unknown)=>str(value)&&Number.isFinite(Number(value))?Number(value).toLocaleString("en-US",{style:"currency",currency:"USD"}):"Not entered";
const clean=(value:string)=>value.normalize("NFC").replace(/[\u2018\u2019]/g,"'").replace(/[\u201c\u201d]/g,'"').replace(/[\u2013\u2014]/g,"-").replace(/\u00a0/g," ").replace(/[^\x20-\x7e\xa0-\xff\n]/g,"?");
const literal=(value:string)=>"("+clean(value).replace(/[\r\n]/g," ").replace(/[\\()]/g,"\\$&")+")";
const green="0.059 0.42 0.192",charcoal="0.161 0.2 0.235";
function wrap(value:string,max:number){
 return clean(value).split("\n").flatMap(line=>{
  const parts:string[]=[];let rest=line;
  while(rest.length>max){
   const space=rest.lastIndexOf(" ",max),cut=space>0?space:max;
   parts.push(rest.slice(0,cut));rest=rest.slice(cut).trimStart();
  }
  parts.push(rest);return parts;
 });
}
class PrintPdf{
 pages:string[][]=[];y=0;
 constructor(readonly width:number,readonly height:number,readonly title:string,readonly number:string){}
 newPage(){
  this.pages.push([]);this.y=this.height-32;
  this.rect(0,this.height-66,this.width,66,charcoal);
  this.textAt(24,this.height-25,"CW Worldwide, Inc.",12,true,"1 1 1");
  this.textAt(24,this.height-47,this.title,18,true,"1 1 1");
  this.rect(0,this.height-68,this.width,2,green);
  this.y=this.height-86;
  this.line("Shipment / Quote: "+this.number,11,true);
 }
 cmd(value:string){this.pages[this.pages.length-1].push(value);}
 rect(x:number,y:number,w:number,h:number,color:string){this.cmd(color+" rg "+x+" "+y+" "+w+" "+h+" re f");}
 textAt(x:number,y:number,value:string,size:number,bold=false,color=charcoal){
  this.cmd("BT "+color+" rg /"+(bold?"F2":"F1")+" "+size+" Tf "+x+" "+y+" Td "+literal(value)+" Tj ET");
 }
 ensure(height:number){if(this.y-height<42){if(this.width===288)throw new Error("Address or reference text is too long for a 4 x 6 label. Review the shipment details before printing.");this.newPage();}}
 line(value:string,size=11,bold=false,color=charcoal){
  const max=Math.max(12,Math.floor((this.width-48)/(size*.94)));
  for(const line of wrap(value,max)){this.ensure(size+4);this.textAt(24,this.y,line,size,bold,color);this.y-=size+4;}
 }
 section(title:string){this.ensure(44);this.y-=9;this.line(title,12,true,green);this.rect(24,this.y+4,this.width-48,1,"0.84 0.89 0.86");this.y-=7;}
 field(label:string,value:unknown){if(str(value))this.line(label+": "+str(value));}
 bytes(){
  const objects:string[]=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
  const kids:number[]=[];
  this.pages.forEach((page,index)=>{
   const id=objects.length+1;kids.push(id);
   this.textFooter(page,index);
   const stream=page.join("\n");
   objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+this.width+" "+this.height+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+(id+1)+" 0 R >>");
   objects.push("<< /Length "+Buffer.byteLength(stream,"latin1")+" >>\nstream\n"+stream+"\nendstream");
  });
  objects[1]="<< /Type /Pages /Count "+kids.length+" /Kids ["+kids.map(id=>id+" 0 R").join(" ")+"] >>";
  let result="%PDF-1.4\n%\xe2\xe3\xcf\xd3\n";const offsets=[0];
  objects.forEach((object,i)=>{offsets.push(Buffer.byteLength(result,"latin1"));result+=(i+1)+" 0 obj\n"+object+"\nendobj\n";});
  const xref=Buffer.byteLength(result,"latin1");
  result+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(offset=>String(offset).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
  return Buffer.from(result,"latin1");
 }
 textFooter(page:string[],index:number){
  page.push("BT "+charcoal+" rg /F1 8 Tf 24 24 Td "+literal("CW Worldwide, Inc.  |  Page "+(index+1)+" of "+this.pages.length)+" Tj ET");
 }
}
type StopRecord=Parameters<typeof recordStop>[0];
type ShipmentDates=Parameters<typeof shipmentSchedule>[0];
function writeStop(pdf:PrintPdf,record:Data,kind:"origin"|"destination",details:ReturnType<typeof quoteSchedule>,includeContact:boolean){
 const side=kind==="origin"?"pickup":"delivery";
 pdf.section(kind==="origin"?"Pickup / Shipper":"Delivery / Consignee");
 pdf.line(formatStopAddress(recordStop(record as unknown as StopRecord,kind))||"Location not entered");
 if(includeContact){
  pdf.field("Contact",record[kind+"ContactName"]);pdf.field("Phone",record[kind+"ContactPhone"]);pdf.field("Email",record[kind+"ContactEmail"]);
  pdf.field("Instructions",record[kind+"Instructions"]);
 }
 const window=stopListSchedule(details,side);
 pdf.field(window.appointment?"Appointment (local)":"Scheduled (local)",[window.date,window.time].filter(Boolean).join(" "));
}
function freight(pdf:PrintPdf,record:Data){
 pdf.section("Freight details");
 const rows=Array.isArray(record.freightItems)&&record.freightItems.length?record.freightItems.map(obj):[record];
 rows.forEach((row,i)=>{
  pdf.line("Item "+(i+1)+": "+display(row.description),11,true);
  pdf.line("Handling units: "+display(row.pallets)+" | Pieces: "+display(row.pieces)+" | Type: "+display(row.pieceType));
  pdf.line("Weight (lb): "+display(row.weightLbs)+" | Class: "+display(row.freightClass)+" | NMFC: "+display(row.nmfc));
  if(row.lengthIn||row.widthIn||row.heightIn)pdf.line("Dimensions (in): "+[row.lengthIn,row.widthIn,row.heightIn].map(display).join(" x "));
  const hazmat=rows.length===1&&row===record?recordHazmat(record.scheduleDetails):itemHazmat(row);
  if(hazmat){pdf.line("Hazardous material - review shipping description before tender",11,true);for(const field of hazmatFields)pdf.field(field.label,hazmat[field.key]);}
 });
 pdf.field("Total handling units",record.pallets);pdf.field("Total pieces",record.pieces);pdf.field("Total weight (lb)",record.weightLbs);
}
export function generateShipmentPdf(kind:GeneratedDocumentKind,shipment:object){
 const load=obj(shipment),original=obj(load.quote),hasOriginal=!!original.id;
 const record=kind==="freight-quote"&&hasOriginal?original:load;
 const number=str(record.quoteNumber||load.shipmentNumber);
 const title=generatedShipmentDocuments.find(doc=>doc.id===kind)!.title;
 const isQuote=kind==="freight-quote",isRate=kind==="rate-confirmation";
 const rating=savedRatingSchema.safeParse(record.carrierRateDetails??original.carrierRateDetails);
 const details=record===load?shipmentSchedule(load as unknown as ShipmentDates):quoteSchedule(record.scheduleDetails,rating.success?{pickupDate:rating.data.input.pickupDate,deliveryDate:rating.data.rate.deliveryDate,transit:rating.data.rate.transit}:undefined);
 const carrier=carrierDisplayName({carrierNameOverride:record.carrierNameOverride as string|null,carrier:obj(record.carrier) as {name:string}});
 if(kind==="shipping-labels"){
  const count=Number(load.pallets);
  if(!Number.isSafeInteger(count)||count<1||count>500)throw new Error("Enter a valid handling unit count (1-500) before printing labels.");
  const pdf=new PrintPdf(288,432,title,number);
  for(let i=1;i<=count;i++){
   pdf.newPage();pdf.line("HANDLING UNIT "+i+" OF "+count,12,true,green);
   pdf.section("SHIP TO");
   pdf.line(formatStopAddress(recordStop(load as unknown as StopRecord,"destination"))||"Destination not entered",12,true);
   pdf.section("SHIP FROM");
   pdf.line(formatStopAddress(recordStop(load as unknown as StopRecord,"origin"))||"Origin not entered",10);
   pdf.field("PRO",load.proNumber);pdf.field("Carrier",carrier);
   pdf.field("Shipper reference",load.shipperReference);
  }
  return pdf.bytes();
 }
 const pdf=new PrintPdf(612,792,title,number);pdf.newPage();
 if(load.status==="CANCELLED")pdf.line("CANCELLED - do not use for tender or dispatch.",12,true);
 if(isQuote)pdf.line(hasOriginal?"Reconstructed from saved quote details.":"Reconstructed from current shipment details.",10);
 else pdf.line("Review all information before sending or tendering.",10);
 pdf.section("Shipment information");
 pdf.field("Service type",str(record.serviceType).replaceAll("_"," "));
 if(isQuote)pdf.field("Customer",obj(load.customer).name);
 else {pdf.field("Carrier",carrier);pdf.field("PRO number",load.proNumber);pdf.field("Carrier pickup number",load.linehaulPickupNumber);if(kind==="bill-of-lading")pdf.field("BOL number",load.bolNumber||load.shipmentNumber);}
 pdf.field("Shipper reference",record.shipperReference);pdf.field("Purchase order",record.poNumber);pdf.field("Load release",record.loadReleaseNumber);
 writeStop(pdf,record,"origin",details,!isQuote);
 writeStop(pdf,record,"destination",details,!isQuote);
 freight(pdf,record);
 const selected=Array.isArray(record.accessorials)?record.accessorials:storedQuoteAccessorials(record.scheduleDetails)??(rating.success?rating.data.input.accessorials:[]);
 const services=selected.filter(isShipmentAccessorial).map(key=>shipmentAccessorialCatalog[key].group+": "+shipmentAccessorialCatalog[key].label);
 if(services.length){pdf.section("Additional services");for(const service of services)pdf.line(service);}
 if(isQuote||isRate){
  pdf.section(isQuote?"Quoted charges (USD)":"Carrier charges (USD)");
  const side=isQuote?"sell":"buy";
  const amount=isQuote?(record.sellRate??record.quotedAmount):record.buyRate;
  const rows=pricingRows(record.pricingDetails,str(record.buyRate),str(record.sellRate??record.quotedAmount));
  for(const row of rows){if(str(row[side]))pdf.line(row.label+": "+money(row[side]));}
  pdf.line((isQuote?"Quoted total: ":"Carrier total: ")+money(amount),14,true,green);
  if(!str(amount))pdf.line("Rate not entered - not a finalized rate offer.",11,true);
  if(isRate){pdf.section("Carrier acceptance");pdf.line("Authorized signature: __________________________  Date: __________");}
  else pdf.line("Quote subject to verification of shipment details and applicable charges.",10);
 }else{
  pdf.section("Pickup acknowledgment");
  pdf.line("Shipper signature: __________________________  Date: __________");
  pdf.line("Carrier signature: __________________________  Date: __________");
  pdf.line("Review required shipping terms, certifications and hazardous materials declarations before use.",10);
 }
 return pdf.bytes();
}
