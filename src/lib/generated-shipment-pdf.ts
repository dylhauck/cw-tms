// Small, server-side PDF writer for printable shipment paperwork. No external service.
import {generatedShipmentDocuments,type GeneratedDocumentKind} from "./generated-document-types";
import {formatStopAddress,recordStop} from "./stop-address";
import {shipmentSchedule,quoteSchedule,stopListSchedule} from "./stop-schedule";
import {hazmatFields,itemHazmat,recordHazmat} from "./commodity-hazmat";
import {shipmentAccessorialCatalog,isShipmentAccessorial} from "./shipment-accessorials";
import {storedQuoteAccessorials} from "./location-defaults";
import {pricingRows} from "./shipment-pricing";
import {savedRatingSchema} from "./rating/types";
import {carrierDisplayName,effectiveCarrierReference} from "./shipment-references";
import {bolLogoJpeg} from "./bol-logo";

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
  if(this.title==="Bill of Lading"){
   this.cmd("q 183 0 0 35.25 24 735 cm /CWLogo Do Q");
   this.textAt(367,755,"BILL OF LADING",20,true,green);
   this.textAt(367,738,"CW Worldwide, Inc. | Shipment document",8);
   this.rect(24,725,564,2,green);this.y=716;return;
  }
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
  const hasLogo=this.title==="Bill of Lading";
  if(hasLogo){
   const image=Buffer.from(bolLogoJpeg,"base64").toString("hex")+">";
   objects.push("<< /Type /XObject /Subtype /Image /Width 244 /Height 47 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length "+image.length+" >>\nstream\n"+image+"\nendstream");
  }
  const kids:number[]=[];
  this.pages.forEach((page,index)=>{
   const id=objects.length+1;kids.push(id);
   this.textFooter(page,index);
   const stream=page.join("\n");
   objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+this.width+" "+this.height+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> "+(hasLogo?"/XObject << /CWLogo 5 0 R >> ":"")+">> /Contents "+(id+1)+" 0 R >>");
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

/** A compact, independent CW layout for the operational BOL. Values not stored
 * in the record are left for the shipper/driver, not invented. */
const bolWidth=564,bolLeft=24,bolFont=8.5,bolLeading=10.5;
const pale="0.945 0.969 0.95",borderColor="0.79 0.84 0.81";
function bolTextWidth(s:string,size:number){
 return [...s].reduce((n,c)=>n+(/[MW@%]/.test(c)?.95:/[ilI.,:;'!| ]/.test(c)?.32:/[A-Z0-9]/.test(c)?.72:.59)*size,0);
}
function bolWrap(value:string,width:number,size=bolFont){
 const result:string[]=[];
 for(const paragraph of clean(value).split("\n")){
  let line="";
  for(const word of paragraph.split(/\s+/)){
   if(!word)continue;
   if(line&&bolTextWidth(line+" "+word,size)>width){result.push(line);line="";}
   if(bolTextWidth(word,size)>width){
    for(const ch of word){if(line&&bolTextWidth(line+ch,size)>width){result.push(line);line="";}line+=ch;}
   }else line+=(line?" ":"")+word;
  }
  result.push(line);
 }
 return result;
}
function bolStroke(pdf:PrintPdf,x:number,y:number,w:number,h:number){
 pdf.cmd(borderColor+" RG 0.5 w "+x+" "+y+" "+w+" "+h+" re S");
}
function bolBand(pdf:PrintPdf,title:string){
 pdf.ensure(28);pdf.rect(bolLeft,pdf.y-15,bolWidth,15,green);
 pdf.textAt(bolLeft+7,pdf.y-10.8,title,9,true,"1 1 1");pdf.y-=15;
}
function bolParagraph(pdf:PrintPdf,value:string,size=bolFont,bold=false){
 for(const line of bolWrap(value,bolWidth-12,size)){pdf.ensure(size+2);pdf.textAt(30,pdf.y-size,line,size,bold);pdf.y-=size+2;}
}
type BolPanel={title:string;lines:string[]};
function bolPanels(pdf:PrintPdf,panels:BolPanel[]){
 const gap=8,w=(bolWidth-gap*(panels.length-1))/panels.length;
 const lines=panels.map(panel=>panel.lines.flatMap(line=>bolWrap(line,w-14)));
 const height=24+Math.max(...lines.map(a=>a.length))*bolLeading;
 if(height>640){
  for(const panel of panels){bolBand(pdf,panel.title);for(const line of panel.lines)bolParagraph(pdf,line);pdf.y-=6;}
  return;
 }
 pdf.ensure(height+6);
 panels.forEach((panel,i)=>{
  const x=bolLeft+i*(w+gap),top=pdf.y;
  pdf.rect(x,top-18,w,18,pale);bolStroke(pdf,x,top-height,w,height);
  pdf.textAt(x+7,top-12,panel.title,9,true,green);
  lines[i].forEach((line,j)=>pdf.textAt(x+7,top-29-j*bolLeading,line,bolFont));
 });
 pdf.y-=height+7;
}
function bolTable(pdf:PrintPdf,title:string,headers:string[],widths:number[],rows:string[][],totalRow=false){
 const heads=headers.map((s,i)=>bolWrap(s,widths[i]-8,8));
 const hh=8+Math.max(...heads.map(h=>h.length))*10;
 const drawHeader=()=>{
  bolBand(pdf,title);
  let x=bolLeft;
  heads.forEach((lines,i)=>{const w=widths[i];pdf.rect(x,pdf.y-hh,w,hh,pale);bolStroke(pdf,x,pdf.y-hh,w,hh);lines.forEach((line,j)=>pdf.textAt(x+4,pdf.y-10-j*10,line,8,true,green));x+=w;});
  pdf.y-=hh;
 };
 pdf.ensure(15+hh+22);drawHeader();
 for(let ri=0;ri<rows.length;ri++){
  const lines=rows[ri].map((v,i)=>bolWrap(v,widths[i]-8,8));
  const n=Math.max(...lines.map(a=>a.length));
  let offset=0;
  while(offset<n){
   if(pdf.y<66){pdf.newPage();drawHeader();}
   const capacity=Math.max(1,Math.floor((pdf.y-48-8)/10));
   const take=Math.min(n-offset,capacity),height=take*10+8;
   let x=bolLeft;
   lines.forEach((cell,i)=>{
    if(totalRow&&ri===rows.length-1)pdf.rect(x,pdf.y-height,widths[i],height,pale);
    bolStroke(pdf,x,pdf.y-height,widths[i],height);
    cell.slice(offset,offset+take).forEach((line,j)=>pdf.textAt(x+4,pdf.y-11-j*10,line,8,totalRow&&ri===rows.length-1));x+=widths[i];
   });
   pdf.y-=height;offset+=take;
   if(offset<n){pdf.newPage();drawHeader();}
  }
 }
 pdf.y-=7;
}
const bolField=(label:string,value:unknown)=>label+": "+(str(value)||"________________");
function bolStop(record:Data,side:"origin"|"destination"){
 return [formatStopAddress(recordStop(record as unknown as StopRecord,side))||"Address not entered",
  bolField("Contact",record[side+"ContactName"]),bolField("Phone",record[side+"ContactPhone"]),
  ...(record[side+"ContactEmail"]?[bolField("Email",record[side+"ContactEmail"])]:[])];
}
function renderBol(load:Data,carrier:string,details:ReturnType<typeof quoteSchedule>,rateQuote:string,selected:unknown[]){
 const pdf=new PrintPdf(612,792,"Bill of Lading",str(load.shipmentNumber));pdf.newPage();
 const bolNo=load.bolNumber||load.shipmentNumber;
 pdf.textAt(24,pdf.y-9,bolField("BOL No.",bolNo),11,true);pdf.textAt(396,pdf.y-9,"Date: "+new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago"}).format(new Date()),9);
 pdf.y-=19;
 if(load.status==="CANCELLED"){bolParagraph(pdf,"CANCELLED - DO NOT TENDER OR DISPATCH",10,true);pdf.y-=5;}
 bolPanels(pdf,[{title:"01  SHIP FROM",lines:bolStop(load,"origin")},{title:"02  SHIP TO",lines:bolStop(load,"destination")}]);
 bolPanels(pdf,[{title:"03  SHIPMENT REFERENCES",lines:[
  bolField("Reference number",load.shipperReference),bolField("Purchase order number",load.poNumber),bolField("Load release number",load.loadReleaseNumber),
  bolField("Carrier",carrier),bolField("PRO number",load.proNumber),bolField("Carrier pickup number",load.linehaulPickupNumber),bolField("Quote number",rateQuote)]},
  {title:"04  THIRD-PARTY FREIGHT BILL TO",lines:["CW Worldwide, Inc.","24560 S Kings Road","Crete, IL 60417  |  (708) 279-7625","Freight charges:  [ ] Prepaid   [ ] Collect   [X] Third party","[ ] Master BOL with underlying bills attached","Confirm payment terms before tender."]}]);
 const items=Array.isArray(load.freightItems)&&load.freightItems.length?load.freightItems.map(obj):[load];
 const hazmats=items.map(row=>row===load?recordHazmat(load.scheduleDetails):itemHazmat(row));
 const emergency=[...new Set(hazmats.flatMap(h=>h?[h.emergencyContactCompany+" "+h.emergencyContactNumber]:[]).filter(s=>s.trim()))].join("; ");
 const accessorials=(group:string)=>selected.filter(isShipmentAccessorial).filter(key=>shipmentAccessorialCatalog[key].group===group).map(key=>shipmentAccessorialCatalog[key].label).join(", ")||"None";
 const window=(side:"pickup"|"delivery")=>{const w=stopListSchedule(details,side);return [w.date,w.time].filter(Boolean).join(" ")||"Not entered";};
 bolPanels(pdf,[{title:"05  PICKUP INSTRUCTIONS",lines:[bolField("Scheduled / appointment (local)",window("pickup")),bolField("Instructions",load.originInstructions),"Accessorials: "+accessorials("pickup")]},
 {title:"06  DELIVERY INSTRUCTIONS",lines:[bolField("Scheduled / appointment (local)",window("delivery")),bolField("Instructions",load.destinationInstructions),"Accessorials: "+accessorials("delivery")]}]);
 bolParagraph(pdf,"Shipment accessorials: "+accessorials("shipment")+"  |  "+bolField("Emergency contact",emergency));
 bolParagraph(pdf,"Bill additional accessorials directly to CW Worldwide, Inc. at (708) 279-7625 at invoicing.",8,true);pdf.y-=6;
 bolTable(pdf,"07  CUSTOMER ORDER INFORMATION",["Customer PO number","# Packages","Weight (lb)","Pallet / slip","Additional shipper info"],[144,65,85,92,178],[[str(load.poNumber),str(load.pieces),str(load.weightLbs),"Pallet / Slip (circle)",""]]);
 const hazmatDeclared=selected.includes("hazmat")||hazmats.some(Boolean);
 const rows=items.map((row,i)=>{
  const h=hazmats[i],dimensions=[row.lengthIn,row.widthIn,row.heightIn].map(str);
  let description=str(row.description);
  if(dimensions.some(Boolean))description+="\n"+dimensions.map(v=>v||"-").join(" x ")+" in";
  if(h)description+="\n"+["UN/NA: "+h.unNumber,"Hazard class: "+h.hazardClass,"Packing group: "+h.packingGroup,"Emergency: "+h.emergencyContactCompany+" "+h.emergencyContactNumber].join("\n");
  else if(hazmatDeclared)description+="\nVerify hazardous material designation.";
  return [str(row.pallets),"",str(row.pieces),str(row.pieceType).replaceAll("_"," "),str(row.weightLbs),h?"X":"",description,str(row.nmfc),str(row.freightClass)];
 });
 rows.push([str(load.pallets),"",str(load.pieces),"",str(load.weightLbs),"","TOTAL","",""]);
 bolTable(pdf,"08  CARRIER / FREIGHT INFORMATION",["HU Qty","HU Type","Pkg Qty","Pkg Type","Weight lb","H.M. (X)","Commodity description","NMFC #","Class #"],[39,47,39,47,58,34,196,58,46],rows,true);
 bolParagraph(pdf,"Mark and package commodities requiring special handling or stowage for safe transportation. See NMFC Item 360, Section 2(e).",8);pdf.y-=5;
 bolPanels(pdf,[{title:"09  DECLARED VALUE",lines:["Where rates depend on value, state the agreed or declared value in writing.",bolField("Declared value",load.declaredValue!=null?money(load.declaredValue):""),"Agreed value not exceeding __________ per __________."]},
 {title:"10  COD / PAYMENT ON DELIVERY",lines:["COD amount: $___________________","Fee terms:  [ ] Collect   [ ] Prepaid","[ ] Customer check acceptable"]}]);
 bolParagraph(pdf,"Liability limitations for loss or damage may apply. See 49 U.S.C. 14706(c)(1)(A) and (B).",8,true);
 bolParagraph(pdf,"Received subject to individually determined rates or written contracts, or otherwise applicable carrier rates, classifications and rules available to the shipper on request, and applicable state and federal regulations.",8);
 bolParagraph(pdf,"Shipper must verify this BOL before tendering freight. Applicable discounts may depend on use of this BOL.",8);pdf.y-=4;
 bolPanels(pdf,[{title:"NON-RECOURSE / FREIGHT PAYMENT",lines:["Carrier shall not deliver this shipment without payment of freight and all other lawful charges.","Shipper signature: ______________________"]}]);
 bolPanels(pdf,[{title:"11  SHIPPER CERTIFICATION",lines:["The materials are properly classified, described, packaged, marked and labeled and in proper condition for transportation under applicable DOT regulations.","","Signature: __________________","Date: ______________________"]},
 {title:"12  LOADING / COUNT",lines:["Trailer loaded:","[ ] By shipper  [ ] By driver","Freight counted:","[ ] By shipper","[ ] By driver / pallets said to contain","[ ] By driver / pieces","Time in: ______________","Time out: _____________"]},
 {title:"13  CARRIER RECEIPT",lines:["Carrier acknowledges receipt of packages and required placards, and certifies emergency response information was made available or equivalent DOT response guidance is in the vehicle.","Freight received in good order except as noted: ______________","Signature: __________________","Pickup date: _______________"]}]);
 return pdf.bytes();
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
 if(kind==="bill-of-lading"){
  const selected=Array.isArray(load.accessorials)?load.accessorials:storedQuoteAccessorials(load.scheduleDetails)??(rating.success?rating.data.input.accessorials:[]);
  return renderBol(load,carrier,details,effectiveCarrierReference(load.carrierQuoteNumberOverride as string|null??original.carrierQuoteNumberOverride as string|null,rating.success?rating.data.rate.quoteNumber:""),selected);
 }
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
 else {pdf.field("Carrier",carrier);pdf.field("PRO number",load.proNumber);pdf.field("Carrier pickup number",load.linehaulPickupNumber);}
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
