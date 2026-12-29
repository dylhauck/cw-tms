"use server";
import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {auditedShipmentUpdate,auditedQuoteUpdate} from "@/lib/audited-record-update";
import {assignmentIds,assignmentSelection} from "@/lib/record-assignments";
import {operationFlagKeys,storedOperationFlags,type OperationFlag} from "@/lib/operations-queues";
import {revalidatePath} from "next/cache";
import type {Prisma} from "@/generated/prisma/client";

type Kind="shipment"|"quote";
type Category="assignment"|"alert";
export async function changeRecordSelection(kind:Kind,id:string,category:Category,operation:"add"|"remove",value:string){
 if(!["shipment","quote"].includes(kind)||!["assignment","alert"].includes(category)||!["add","remove"].includes(operation)||typeof value!=="string"||!value||value.length>100)throw new Error("Invalid selection.");
 const session=await getServerSession(authOptions);
 if(!session?.user||session.user.userType!=="STAFF")throw new Error("Sign in to continue.");
 const staff=await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
 const permission=kind==="shipment"?"MANAGE_SHIPMENTS":"MANAGE_QUOTES";
 if(!staff?.isActive||staff.userType!=="STAFF"||staff.staffPermissions.some(p=>p.key===permission&&!p.enabled))throw new Error("You do not have permission to edit this record.");
 const record=kind==="shipment"?await prisma.shipment.findUnique({where:{id}}):await prisma.quote.findUnique({where:{id},include:{shipment:{select:{id:true}}}});
 if(!record||record.status==="CANCELLED"||record.status==="CONVERTED"||("shipment" in record&&record.shipment))throw new Error("This record cannot be edited.");
 const details:Prisma.InputJsonObject=record.scheduleDetails&&typeof record.scheduleDetails==="object"&&!Array.isArray(record.scheduleDetails)?record.scheduleDetails as Prisma.InputJsonObject:{};
 let data:{assignedToId?:string|null;scheduleDetails:Prisma.InputJsonObject};
 if(category==="assignment"){
  const current=assignmentIds(record);
  if(operation==="add"){
   if(current.includes(value))return;
   const assignee=await prisma.user.findFirst({where:{id:value,userType:"STAFF",isActive:true},select:{id:true}});
   if(!assignee)throw new Error("Select an active staff member.");
  }else if(!current.includes(value))return;
  const next=assignmentSelection(operation==="add"?[...current,value]:current.filter(id=>id!==value));
  data={assignedToId:next.assignedToId,scheduleDetails:{...details,additionalAssigneeIds:next.additionalAssigneeIds}};
 }else{
  const flag=operationFlagKeys.find(key=>key===value);
  if(!flag)throw new Error("Select a valid alert.");
  const current=storedOperationFlags(details);
  if(operation==="add"&&current.includes(flag)||operation==="remove"&&!current.includes(flag))return;
  let next:OperationFlag[]=operation==="remove"?current.filter(key=>key!==flag):[...current,flag];
  if(operation==="add"&&(flag==="pickupSecondAttempt"||flag==="pickupThirdAttempt"))next=next.filter(key=>key===flag||key!=="pickupSecondAttempt"&&key!=="pickupThirdAttempt");
  data={scheduleDetails:{...details,operationsFlags:next}};
 }
 if(kind==="shipment"){
  await auditedShipmentUpdate(session.user.id,{where:{id,updatedAt:record.updatedAt,status:{not:"CANCELLED"}},data});
 }else{
  await auditedQuoteUpdate(session.user.id,{where:{id,updatedAt:record.updatedAt,status:{notIn:["CANCELLED","CONVERTED"]},shipment:{is:null}},data});
 }
 revalidatePath("/dashboard");
 revalidatePath("/dashboard/shipments");
 revalidatePath("/dashboard/quotes");
 revalidatePath("/dashboard/shipments/"+id);
}
