export type CarrierLookupResult={name:string;dbaName:string;dotNumber:string;mcNumber:string;phone:string;street:string;city:string;state:string;zip:string;country:string;registrationStatus:string;safetyRating:string};
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const str=(v:unknown)=>typeof v==="string"||typeof v==="number"?String(v).trim().slice(0,250):"";
export function lookupPath(type:string,query:string){
 const q=query.trim();
 if(type==="name"&&q.length>=2&&q.length<=150)return "carriers/name/"+encodeURIComponent(q);
 if(type==="dot"||type==="mc"){
  const n=q.replace(/^(?:MC|USDOT|DOT)[\s-]*/i,"");
  if(!/^\d{1,12}$/.test(n))throw new Error("Enter a valid carrier number.");
  return type==="dot"?"carriers/"+n:"carriers/docket-number/"+n;
 }
 throw new Error("Enter a carrier name or number.");
}
export function parseCarrierResults(payload:unknown,requestedMc=""):CarrierLookupResult[]{
 const content=obj(payload).content;
 const list=Array.isArray(content)?content:content?[content]:[];
 return list.flatMap(entry=>{
  const wrapper=obj(entry),c=obj(wrapper.carrier??entry);
  const name=str(c.legalName),dotNumber=str(c.dotNumber);
  if(!name||!/^\d+$/.test(dotNumber))return [];
  const allowed=str(c.allowToOperate??c.allowedToOperate),oos=str(c.outOfService);
  return [{name,dbaName:str(c.dbaName),dotNumber,mcNumber:str(c.mcNumber)||requestedMc,phone:str(c.telephone),street:str(c.phyStreet),city:str(c.phyCity),state:str(c.phyState),zip:str(c.phyZip),country:str(c.phyCountry),registrationStatus:oos==="Y"?"Out of service":allowed==="Y"?"Allowed to operate":allowed==="N"?"Not allowed to operate":"Not reported",safetyRating:str(c.safetyRating)}];
 }).slice(0,50);
}
