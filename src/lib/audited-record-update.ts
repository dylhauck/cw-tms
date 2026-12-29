import {assignmentIds} from "./record-assignments";
import {prisma} from "./prisma";
import type {Prisma} from "@/generated/prisma/client";
import {recordActivityChanges} from "./record-activity-diff";
import {revalidatePath} from "next/cache";

const people={select:{firstName:true,lastName:true}} as const;
const relations={customer:{select:{name:true}},carrier:{select:{name:true}},requestedBy:people,assignedTo:people} as const;
const shipmentRelations={...relations,quote:{select:{carrierRateDetails:true}}} as const;

/** Persist the audit in the same transaction as the mutation. No log for a no-op save. */
export async function auditedShipmentUpdate(userId:string,args:Prisma.ShipmentUpdateArgs,note?:string){
 const id=args.where.id;
 if(!id)throw new Error("Missing shipment ID.");
 const result=await prisma.$transaction(async tx=>{
  const before=await tx.shipment.findUniqueOrThrow({where:{id},include:shipmentRelations});
  const {activityLogs:legacyLog,...data}=args.data;
  const after=await tx.shipment.update({where:{...args.where,updatedAt:args.where.updatedAt??before.updatedAt},data,include:shipmentRelations});
  const ids=[...new Set([...assignmentIds(before),...assignmentIds(after)])];
  const people=ids.length?await tx.user.findMany({where:{id:{in:ids}},select:{id:true,firstName:true,lastName:true}}):[];
  const names=(record:typeof before)=>assignmentIds(record).map(id=>{const person=people.find(p=>p.id===id);return person?[person.firstName,person.lastName].filter(Boolean).join(" "):"Unavailable staff ("+id+")";});
  const changes=recordActivityChanges({...before,assignedNames:names(before)},{...after,assignedNames:names(after)});
  if(note&&(changes.length||args.data.trackingEvents))changes.push(note);
  if(changes.length)await tx.activityLog.create({data:{action:before.status!==after.status?"STATUS_CHANGED":"UPDATED",message:changes.join("\n"),userId,customerId:after.customerId,shipmentId:id}});
  return after;
 });
 if(result.quoteId)revalidatePath("/dashboard/shipments/"+result.quoteId);
 return result;
}
export async function auditedQuoteUpdate(userId:string,args:Prisma.QuoteUpdateArgs){
 const id=args.where.id;
 if(!id)throw new Error("Missing quote ID.");
 return prisma.$transaction(async tx=>{
  const before=await tx.quote.findUniqueOrThrow({where:{id},include:relations});
  const {activityLogs:legacyLog,...data}=args.data;
  const after=await tx.quote.update({where:{...args.where,updatedAt:args.where.updatedAt??before.updatedAt},data,include:relations});
  const ids=[...new Set([...assignmentIds(before),...assignmentIds(after)])];
  const people=ids.length?await tx.user.findMany({where:{id:{in:ids}},select:{id:true,firstName:true,lastName:true}}):[];
  const names=(record:typeof before)=>assignmentIds(record).map(id=>{const person=people.find(p=>p.id===id);return person?[person.firstName,person.lastName].filter(Boolean).join(" "):"Unavailable staff ("+id+")";});
  const changes=recordActivityChanges({...before,assignedNames:names(before)},{...after,assignedNames:names(after)});
  if(changes.length)await tx.activityLog.create({data:{action:before.status!==after.status?"STATUS_CHANGED":"UPDATED",message:changes.join("\n"),userId,customerId:after.customerId,quoteId:id}});
  return after;
 });
}
