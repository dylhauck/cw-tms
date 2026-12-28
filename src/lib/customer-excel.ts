import {PieceType} from "@/generated/prisma/enums";
import {readLocationDefaults,readLocationRole} from "./location-defaults";
import {readCommodityHazmat,hazmatFields} from "./commodity-hazmat";
import {shipmentAccessorialCatalog,isShipmentAccessorial} from "./shipment-accessorials";

export const columns={
  "customers": [
    [
      "name",
      "Customer Name"
    ],
    [
      "phone",
      "Phone"
    ],
    [
      "email",
      "Email"
    ],
    [
      "website",
      "Website"
    ],
    [
      "physicalAddress",
      "Physical Address"
    ],
    [
      "physicalAddress2",
      "Physical Address 2"
    ],
    [
      "physicalCity",
      "Physical City"
    ],
    [
      "physicalState",
      "Physical State"
    ],
    [
      "physicalZip",
      "Physical ZIP"
    ],
    [
      "physicalCountry",
      "Physical Country"
    ],
    [
      "billingName",
      "Billing Name"
    ],
    [
      "billingEmail",
      "Billing Email"
    ],
    [
      "billingAddress",
      "Billing Address"
    ],
    [
      "billingAddress2",
      "Billing Address 2"
    ],
    [
      "billingCity",
      "Billing City"
    ],
    [
      "billingState",
      "Billing State"
    ],
    [
      "billingZip",
      "Billing ZIP"
    ],
    [
      "billingCountry",
      "Billing Country"
    ],
    [
      "isActive",
      "Active"
    ],
    [
      "customerNotes",
      "Customer Notes"
    ]
  ],
  "commodities": [
    [
      "description",
      "Commodity Description"
    ],
    [
      "freightClass",
      "Freight Class"
    ],
    [
      "nmfc",
      "NMFC #"
    ],
    [
      "pieceType",
      "Piece Type"
    ],
    [
      "weightLbs",
      "Weight (lbs)"
    ],
    [
      "lengthIn",
      "Length (in)"
    ],
    [
      "widthIn",
      "Width (in)"
    ],
    [
      "heightIn",
      "Height (in)"
    ],
    [
      "isActive",
      "Active"
    ],
    [
      "hazmat",
      "Hazmat"
    ],
    [
      "unNumber",
      "UN Number"
    ],
    [
      "hazardClass",
      "Hazard Class"
    ],
    [
      "packingGroup",
      "Packing Group"
    ],
    [
      "emergencyContactCompany",
      "Emergency Contact Company"
    ],
    [
      "emergencyContactNumber",
      "Emergency Contact Number"
    ]
  ],
  "locations": [
    [
      "companyName",
      "Company Name"
    ],
    [
      "locationRole",
      "Location Type"
    ],
    [
      "address",
      "Address"
    ],
    [
      "address2",
      "Address 2"
    ],
    [
      "city",
      "City"
    ],
    [
      "state",
      "State"
    ],
    [
      "zip",
      "ZIP"
    ],
    [
      "country",
      "Country"
    ],
    [
      "contactName",
      "Contact Name"
    ],
    [
      "contactPhone",
      "Contact Phone"
    ],
    [
      "contactEmail",
      "Contact Email"
    ],
    [
      "openTime",
      "Open Time"
    ],
    [
      "closeTime",
      "Close Time"
    ],
    [
      "accessorials",
      "Accessorials"
    ],
    [
      "internalNotes",
      "Internal Location Notes"
    ],
    [
      "instructions",
      "Location Instructions"
    ],
    [
      "isActive",
      "Active"
    ]
  ]
} as const;
export type ExcelKind=keyof typeof columns;
export type ExcelRow=Record<string,string>;
export const MAX_IMPORT_ROWS=250;
export const MAX_IMPORT_BYTES=2*1024*1024;
export const MAX_EXPORT_ROWS=5000;
export const requiredColumns={customers:["name"],commodities:["description"],locations:["address","city","state","zip"]} as const;
export function isExcelKind(value:string):value is ExcelKind{return Object.hasOwn(columns,value);}
export const sheetNames={customers:"Customers",commodities:"Commodities",locations:"Saved Locations"} as const;
const clean=(v:unknown)=>String(v??"").trim();
const nullable=(v:unknown)=>clean(v)||null;
const norm=(v:unknown)=>clean(v).toLowerCase().replace(/\s+/g," ");
export function keyFor(kind:ExcelKind,row:Record<string,unknown>){
 if(kind==="customers")return norm(row.name);
 if(kind==="locations")return JSON.stringify([norm(row.companyName),norm(row.locationRole||"BOTH"),norm(row.address),norm(row.address2),norm(row.city),norm(row.state),norm(row.zip),norm(row.country||"US")]);
 return JSON.stringify([norm(row.description||row.name),norm(row.nmfc),norm(row.freightClass),norm(row.pieceType),...["weightLbs","lengthIn","widthIn","heightIn"].map(k=>clean(row[k])?String(Number(row[k])):"")]);
}
function active(value:string|undefined,fallback=true){
 const v=norm(value);if(!v)return fallback;
 if(["yes","true","1","active","y"].includes(v))return true;
 if(["no","false","0","inactive","n"].includes(v))return false;
 throw Error("Use Yes or No for Active/Hazmat.");
}
function email(v:string|undefined){const e=nullable(v);if(e&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))throw Error("Invalid email address.");return e;}
function country(v:string|undefined){const c=clean(v).toUpperCase()||"US";if(!/^[A-Z]{2}$/.test(c))throw Error("Country must be a two-letter code (US, CA, etc.).");return c;}
function decimal(v:string|undefined){const s=clean(v);if(!s)return null;if(!/^\d{1,12}(\.\d{1,6})?$/.test(s))throw Error("Weight and dimensions must be nonnegative decimal numbers.");return s;}
function checkRow(kind:ExcelKind,row:ExcelRow){
 for(const [k,label] of columns[kind]){const v=clean(row[k]);if(v.length>(["customerNotes","internalNotes","instructions"].includes(k)?10000:2000))throw Error(label+" is too long.");}
 for(const key of requiredColumns[kind])if(!clean(row[key]))throw Error(key+" is required.");
}
export function customerImport(row:ExcelRow){
 checkRow("customers",row);
 const data={name:clean(row.name),phone:nullable(row.phone),email:email(row.email),website:nullable(row.website),physicalAddress:nullable(row.physicalAddress),physicalAddress2:nullable(row.physicalAddress2),physicalCity:nullable(row.physicalCity),physicalState:nullable(row.physicalState),physicalZip:nullable(row.physicalZip),physicalCountry:country(row.physicalCountry),billingName:nullable(row.billingName),billingEmail:email(row.billingEmail),billingAddress:nullable(row.billingAddress),billingAddress2:nullable(row.billingAddress2),billingCity:nullable(row.billingCity),billingState:nullable(row.billingState),billingZip:nullable(row.billingZip),billingCountry:country(row.billingCountry),isActive:active(row.isActive)};
 return {data,notes:clean(row.customerNotes)};
}
export function commodityImport(row:ExcelRow){
 checkRow("commodities",row);
 const raw=clean(row.pieceType).toUpperCase().replace(/\s+/g,"_");
 const pieceType=raw?Object.values(PieceType).find(v=>v===raw):null;
 if(raw&&!pieceType)throw Error("Invalid Piece Type. Use a value from the Instructions sheet.");
 const form=new FormData();form.set("hazmatFieldsPresent","1");
 const hasDetails=hazmatFields.some(({key})=>!!clean(row[key]));
 const enabled=active(row.hazmat,hasDetails);
 if(!enabled&&hasDetails)throw Error("Hazmat details are present but Hazmat is No.");
 if(enabled)form.set("hazmat","on");
 for(const {key} of hazmatFields)form.set(key,key==="packingGroup"?clean(row[key]).toUpperCase():clean(row[key]));
 const hazmat=readCommodityHazmat(form)??null;
 const description=clean(row.description);
 return {data:{name:description,description,freightClass:nullable(row.freightClass),nmfc:nullable(row.nmfc),pieceType:pieceType??null,weightLbs:decimal(row.weightLbs),lengthIn:decimal(row.lengthIn),widthIn:decimal(row.widthIn),heightIn:decimal(row.heightIn),isActive:active(row.isActive)},hazmat};
}
export function locationImport(row:ExcelRow){
 checkRow("locations",row);
 const form=new FormData();
 form.set("locationRole",clean(row.locationRole).toUpperCase()||"BOTH");
 for(const key of ["openTime","closeTime","internalNotes","instructions"])form.set(key,clean(row[key]));
 for(const key of clean(row.accessorials).split(/[;,]/).map(v=>v.trim()).filter(Boolean)){
  if(!isShipmentAccessorial(key))throw Error("Unknown accessorial: "+key+". Use codes from the Instructions sheet.");
  form.append("locationAccessorial",key);
 }
 return {data:{companyName:nullable(row.companyName),locationRole:readLocationRole(form),address:clean(row.address),address2:nullable(row.address2),city:clean(row.city),state:clean(row.state),zip:clean(row.zip),country:country(row.country),contactName:nullable(row.contactName),contactPhone:nullable(row.contactPhone),contactEmail:email(row.contactEmail),isActive:active(row.isActive),...readLocationDefaults(form)}};
}
export function instructions(kind:ExcelKind){
 const common=["Fill in the first worksheet, keeping the column headers unchanged.","Import adds new records only; matching records are skipped, never overwritten.","Maximum 250 data rows per import. Split larger lists into multiple files.","Format postal codes, phone numbers and identifiers as text to preserve leading zeros.","Do not use formulas. Active: Yes or No (blank defaults to Yes)."];
 if(kind==="customers")return [...common,"Required: Customer Name. Duplicate match: customer name (case insensitive).","Countries: two-letter country codes; blank defaults to US."];
 if(kind==="commodities")return [...common,"Required: Commodity Description. Duplicate match: description, NMFC, class, piece type, weight and dimensions.","Piece Type: "+Object.values(PieceType).join(", "),"Hazmat: Yes or No; blank infers from the hazmat fields. Packing Group: I, II, III or N/A.","Hazmat commodities require UN Number, Hazard Class, Packing Group and both emergency contact fields."];
 return [...common,"Required: Address, City, State, ZIP. Location Type: Origin, Destination or Both (default).","Duplicate match: company, role, full address and country.","Open/Close Time: 24-hour HH:MM as text. Separate accessorial codes with semicolons.","Countries: two-letter country codes; blank defaults to US.","Accessorial codes:",...Object.entries(shipmentAccessorialCatalog).map(([code,info])=>code+" — "+info.label+" ("+info.group+")")];
}
