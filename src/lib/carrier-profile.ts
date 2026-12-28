import {z} from "zod";
import type {Prisma} from "@/generated/prisma/client";

export const carrierServices=["LTL","Truckload","Parcel","Intermodal","Cartage","Drayage","Domestic Freight","Air","Ocean","Expedited","Warehousing","Freight Forwarding","Other"] as const;
export const authorityStatuses=["Not reviewed","Authorized","Not authorized","Pending","Revoked","Not applicable"] as const;
export const contactRoles=["Dispatch","Sales","Accounting","Claims","Safety / Compliance","Operations","Other"] as const;
export const insuranceTypes=["Auto Liability","Motor Truck Cargo","General Liability","Workers Compensation","Umbrella / Excess","Other"] as const;
const text=z.string().trim().max(250);
const longText=z.string().trim().max(10000);
const email=text.refine(v=>!v||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),"Enter a valid email.");
export const safeLink=(value:string)=>{try{const u=new URL(value);return (u.protocol==="https:"||u.protocol==="http:")&&!u.username&&!u.password;}catch{return false;}};
const link=z.string().trim().max(2000).refine(v=>!v||safeLink(v),"Enter a valid HTTP or HTTPS link.");
const date=text.refine(v=>{if(!v)return true;if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+"T00:00:00Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;},"Enter a valid date.");
export const addressSchema=z.object({street:text,street2:text,city:text,state:text,zip:text,country:text});
const contactSchema=z.object({name:text.min(1),role:z.enum(contactRoles),email,phone:text,mobile:text,notes:text});
const policySchema=z.object({type:z.enum(insuranceTypes),insurer:text,policyNumber:text,limit:text.refine(v=>!v||/^\d{1,12}(\.\d{1,2})?$/.test(v),"Enter a numeric coverage limit."),effective:date,expiration:date,agent:text,agentPhone:text,certificateUrl:link}).refine(p=>!p.effective||!p.expiration||p.effective<=p.expiration,"Insurance expiration cannot precede effective date.");
const documentSchema=z.object({title:text.min(1),type:text,url:link.refine(Boolean,"Document link required."),notes:text});
export const carrierDetailsSchema=z.object({
 dbaName:text,physical:addressSchema,mailing:addressSchema,services:z.array(z.enum(carrierServices)).max(carrierServices.length),
 authorityStatus:z.enum(authorityStatuses),authorityType:text,authorityChecked:date,authorityNotes:longText,safetyRating:text,
 contacts:z.array(contactSchema).max(50),policies:z.array(policySchema).max(50),documents:z.array(documentSchema).max(50),notes:longText,
 registrationStatus:text,registrationSource:text,registrationDate:date,
});
export type CarrierDetails=z.infer<typeof carrierDetailsSchema>;
export type CarrierContact=z.infer<typeof contactSchema>;
export type CarrierPolicy=z.infer<typeof policySchema>;
export type CarrierDocument=z.infer<typeof documentSchema>;
export const emptyAddress=()=>({street:"",street2:"",city:"",state:"",zip:"",country:""});
export const emptyCarrierDetails=():CarrierDetails=>({dbaName:"",physical:emptyAddress(),mailing:emptyAddress(),services:[],authorityStatus:"Not reviewed",authorityType:"",authorityChecked:"",authorityNotes:"",safetyRating:"",contacts:[],policies:[],documents:[],notes:"",registrationStatus:"",registrationSource:"",registrationDate:""});
export const carrierIdentitySchema=z.object({name:text.min(1,"Carrier name is required."),scac:text.refine(v=>!v||/^[A-Za-z0-9]{2,4}$/.test(v),"Enter a 2–4 character SCAC.").transform(v=>v.toUpperCase()),mcNumber:text.transform(v=>v.replace(/^MC[\s-]*/i,"").trim()).refine(v=>!v||/^\d{1,12}$/.test(v),"Enter a numeric MC number."),dotNumber:text.transform(v=>v.replace(/^(?:US\s*)?DOT[\s-]*/i,"").trim()).refine(v=>!v||/^\d{1,12}$/.test(v),"Enter a numeric USDOT number."),phone:text,email,website:link,isActive:z.boolean()});
export type CarrierIdentity=z.input<typeof carrierIdentitySchema>;
export function carrierMetadataWhere(id:string):Prisma.ActivityLogWhereInput{return {customerId:null,shipmentId:null,quoteId:null,AND:[{metadata:{path:["kind"],equals:"carrier-profile"}},{metadata:{path:["carrierId"],equals:id}}]};}
export function storedCarrierDetails(metadata:unknown):CarrierDetails{
 if(!metadata||typeof metadata!=="object"||Array.isArray(metadata))return emptyCarrierDetails();
 const value=metadata as Record<string,unknown>;
 if(value.kind!=="carrier-profile")return emptyCarrierDetails();
 const parsed=carrierDetailsSchema.safeParse(value.details);
 return parsed.success?parsed.data:emptyCarrierDetails();
}
export function carrierMetadata(id:string,details:CarrierDetails):Prisma.InputJsonObject{return {kind:"carrier-profile",carrierId:id,details};}
export function addressText(address:CarrierDetails["physical"]){return [address.street,address.street2,[address.city,address.state,address.zip].filter(Boolean).join(" "),address.country].filter(Boolean).join("\n");}
export function insuranceStatus(policy:CarrierPolicy,today=new Date().toISOString().slice(0,10)){
 if(!policy.expiration)return "Expiration not recorded";
 if(policy.expiration<today)return "Expired";
 if(policy.effective&&policy.effective>today)return "Not yet effective";
 return "Within recorded dates";
}
export function carrierDirectoryWhere(q:string,status:string):Prisma.CarrierWhereInput{
 const terms=q.trim().replace(/\b(?:MC|US\s*DOT|DOT)\s*[-:#]?\s*(?=\d)/gi,"").split(/\s+/).filter(Boolean);
 const contains=(v:string)=>({contains:v,mode:"insensitive" as const});
 return {...(status==="active"?{isActive:true}:status==="inactive"?{isActive:false}:{}),AND:terms.map(term=>{
 const normalized=term.replace(/^(?:MC|USDOT|DOT)[-:]?/i,"");
 const number=normalized||term;
 return {OR:[{name:contains(term)},{scac:contains(term)},{mcNumber:contains(number)},{dotNumber:contains(number)},{phone:contains(term)},{email:contains(term)}]};
 })};
}
