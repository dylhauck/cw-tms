"use server";
import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
import {auditedShipmentUpdate} from "@/lib/audited-record-update";
import {readSchedule,shipmentSchedule,shipmentScheduleDates,validateSchedule} from "@/lib/stop-schedule";
import {readReference,withAdditionalReferences} from "@/lib/shipment-references";
import {revalidatePath} from "next/cache";

function optionalText(form:FormData,key:string,max:number){
 const value=form.get(key);
 if(typeof value!=="string"||value.trim().length>max)throw new Error("Invalid "+key+".");
 return value.trim();
}
export async function saveTrackingUpdate(id:string,form:FormData){
 const session=await getServerSession(authOptions);
 if(!session?.user||session.user.userType!=="STAFF")throw new Error("Sign in to continue.");
 const user=await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
 if(!user?.isActive||user.userType!=="STAFF"||user.staffPermissions.some(p=>p.key==="MANAGE_SHIPMENTS"&&!p.enabled))throw new Error("Tracking update access required.");
 const shipment=await prisma.shipment.findUnique({where:{id},include:{trackingEvents:{where:{location:{not:null}},orderBy:[{eventTime:"desc"},{createdAt:"desc"}],select:{location:true}}}});
 if(!shipment||shipment.status==="CANCELLED"||shipment.updatedAt.toISOString()!==form.get("version"))throw new Error("Shipment changed. Reopen tracking updates before saving.");
 const before=shipmentSchedule(shipment),patch=readSchedule(form),schedule={...before,...patch};
 validateSchedule(schedule);
 if(!form.has("proNumber")||!form.has("linehaulPickupNumber"))throw new Error("Missing reference fields.");
 const proNumber=readReference(form,"proNumber"),linehaulPickupNumber=readReference(form,"linehaulPickupNumber");
 const location=optionalText(form,"location",300),notes=optionalText(form,"additionalNotes",10000);
 const changed=Object.entries(patch).some(([key,value])=>(before[key as keyof typeof before]??"")!==value)||(proNumber??"")!==(shipment.proNumber??"")||(linehaulPickupNumber??"")!==(shipment.linehaulPickupNumber??"");
 if(!changed&&!location&&!notes)return;
 const lastLocation=shipment.trackingEvents.find(e=>e.location?.trim())?.location;
 const note=[location?"Changed Tracking Location from "+(lastLocation?JSON.stringify(lastLocation):"(blank)")+" to "+JSON.stringify(location)+".":"",notes?"Tracking Notes: "+notes:""].filter(Boolean).join("\n");
 const existing=shipment.scheduleDetails&&typeof shipment.scheduleDetails==="object"&&!Array.isArray(shipment.scheduleDetails)?shipment.scheduleDetails:{};
 await auditedShipmentUpdate(session.user.id,{
  where:{id,updatedAt:shipment.updatedAt,status:{not:"CANCELLED"}},
  data:{proNumber,linehaulPickupNumber,scheduleDetails:withAdditionalReferences({...existing,...schedule},shipment.scheduleDetails),...shipmentScheduleDates(schedule,shipment),
   trackingEvents:{create:{status:shipment.status,location:location||null,description:notes||"Manual tracking update."}}},
 },note||undefined);
 revalidatePath("/dashboard");revalidatePath("/dashboard/shipments");revalidatePath("/dashboard/shipments/"+id);
}
