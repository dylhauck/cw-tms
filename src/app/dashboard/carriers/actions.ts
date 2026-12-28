"use server";
import {prisma} from "@/lib/prisma";
import {carrierActor} from "@/lib/carrier-auth";
import {carrierIdentitySchema,carrierDetailsSchema,carrierMetadata} from "@/lib/carrier-profile";
import type {Prisma} from "@/generated/prisma/client";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";

export async function saveCarrier(id:string|null,version:string,previous:{error:string},form:FormData):Promise<{error:string}>{
 const actor=await carrierActor();
 if(!actor?.canManage)return {error:"Carrier management is not permitted."};
 const identity=carrierIdentitySchema.safeParse({...Object.fromEntries(["name","scac","mcNumber","dotNumber","phone","email","website"].map(k=>[k,form.get(k)])),isActive:form.get("isActive")==="on"});
 if(!identity.success)return {error:identity.error.issues[0]?.message||"Check carrier information."};
 const raw=form.get("details");
 if(typeof raw!=="string"||raw.length>250000)return {error:"Invalid carrier profile."};
 let parsed:unknown;try{parsed=JSON.parse(raw);}catch{return {error:"Invalid carrier profile."};}
 const details=carrierDetailsSchema.safeParse(parsed);
 if(!details.success)return {error:details.error.issues[0]?.message||"Check carrier details."};
 const {name,isActive,...fields}=identity.data;
 const data={name,isActive,...Object.fromEntries(Object.entries(fields).map(([key,value])=>[key,value||null]))};
 let carrierId=id;
 try{
  await prisma.$transaction(async tx=>{
   const current=id?await tx.carrier.findUnique({where:{id},select:{id:true,updatedAt:true}}):null;
   if(id&&(!current||current.updatedAt.toISOString()!==version))throw new Error("STALE");
   const conditions:Prisma.CarrierWhereInput[]=[];
   if(fields.dotNumber)conditions.push({dotNumber:{in:[fields.dotNumber,"DOT "+fields.dotNumber,"USDOT "+fields.dotNumber,"DOT-"+fields.dotNumber,"USDOT-"+fields.dotNumber],mode:"insensitive"}});
   if(fields.mcNumber)conditions.push({mcNumber:{in:[fields.mcNumber,"MC "+fields.mcNumber,"MC-"+fields.mcNumber],mode:"insensitive"}});
   if(!id)conditions.push({name:{equals:name,mode:"insensitive"}});
   if(conditions.length&&await tx.carrier.findFirst({where:{...(id?{id:{not:id}}:{}),OR:conditions},select:{id:true}}))throw new Error("DUPLICATE");
   const carrier=id?await tx.carrier.update({where:{id,updatedAt:current!.updatedAt},data}):await tx.carrier.create({data});
   carrierId=carrier.id;
   await tx.activityLog.create({data:{action:id?"UPDATED":"CREATED",userId:actor.id,message:(id?"Updated":"Created")+" carrier "+name+".",metadata:carrierMetadata(carrier.id,details.data)}});
  },{isolationLevel:"Serializable"});
 }catch(error){
  if(error instanceof Error&&error.message==="DUPLICATE")return {error:"A carrier with this name, MC or DOT number already exists. Search the directory and edit the existing record."};
  if(error instanceof Error&&error.message==="STALE")return {error:"This carrier changed. Reload before saving."};
  return {error:"Unable to save carrier. Check your information and try again."};
 }
 revalidatePath("/dashboard/carriers");
 revalidatePath("/dashboard/shipments/[id]","page");
 redirect("/dashboard/carriers/"+carrierId);
}
