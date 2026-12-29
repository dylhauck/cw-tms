"use server";
import {replacePrimaryAssignment} from "@/lib/record-assignments";
import {auditedShipmentUpdate} from "@/lib/audited-record-update";
import {itemHazmat,recordHazmat,withHazmatAccessorial} from "@/lib/commodity-hazmat";
import {roadMileage} from "@/lib/road-mileage";


import {isShipmentAccessorial, shipmentAccessorialCatalog} from "@/lib/shipment-accessorials";
import {savedRatingSchema} from "@/lib/rating/types";
import {readPricing} from "@/lib/shipment-pricing";
import { readOperationFlags, storedOperationFlags, withOperationFlags } from "@/lib/operations-queues";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readStopDetailSection, readStopNotes, type StopDetailSection } from "@/lib/stop-details";
import { Prisma } from "@/generated/prisma/client";
import { readFreightItems, storedAccessorials, readFullShipmentEdit, editableShipmentStatuses } from "@/lib/shipment-edit";
import { readSchedule, validateSchedule, shipmentSchedule, shipmentScheduleDates, type ScheduleSide } from "@/lib/stop-schedule";
import { readStopAddress, recordStop, stopUpdateData, stopLaneChanged, type StopKind } from "@/lib/stop-address";
import { readCarrierAssignment } from "@/lib/carrier-assignment";
import { readDeclaredValue, readCustomerReferences, readReference, readCarrierReferenceOverrides, readLinehaulPickupReference, withAdditionalReferences } from "@/lib/shipment-references";
import { revalidatePath } from "next/cache";

function cleanValue(value: FormDataEntryValue | null) {
  const stringValue = value?.toString().trim();
  return stringValue ? stringValue : null;
}

async function requireStaffSession() {
  const session = await getServerSession(authOptions);

  if (!session?.user || session.user.userType !== "STAFF") {
    redirect("/login");
  }

  const staff = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, userType: true } });
  if (!staff?.isActive || staff.userType !== "STAFF") redirect("/login");
  return session;
}

export async function cancelShipment(shipmentId: string, formData: FormData) {
  const session = await requireStaffSession();

  const cancellationReason = cleanValue(formData.get("cancellationReason"));

  if (!cancellationReason) {
    throw new Error("Cancellation reason is required.");
  }

  const shipment = await prisma.shipment.findUnique({
    where: {
      id: shipmentId,
    },
    include: {
      quote: true,
    },
  });

  if (!shipment) {
    throw new Error("Shipment not found.");
  }

  await auditedShipmentUpdate(session.user.id,{
    where: {
      id: shipment.id,
    },
    data: {
      status: "CANCELLED",
      activityLogs: {
        create: {
          action: "STATUS_CHANGED",
          message: `${session.user.name} cancelled shipment ${shipment.shipmentNumber}. Reason: ${cancellationReason}`,
          userId: session.user.id,
          customerId: shipment.customerId,
        },
      },
    },
  }, "Cancellation reason: "+cancellationReason);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");
  revalidatePath(`/dashboard/shipments/${shipment.id}`);
  redirect("/dashboard/shipments?status=cancelled");
}

export async function updateShipmentReferences(shipmentId: string, formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_SHIPMENTS" && !p.enabled))
    throw new Error("Shipment reference editing is not permitted.");
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId }, select: { id: true, customerId: true, status: true, carrierId: true, scheduleDetails:true, updatedAt:true } });
  if (!shipment || shipment.status === "CANCELLED") throw new Error("Shipment references cannot be edited.");
  const references = readCustomerReferences(formData);
  const proNumber = readReference(formData, "proNumber");
  const carrierAssignment = await readCarrierAssignment(formData, shipment.carrierId);
  await auditedShipmentUpdate(session.user.id,{
    where: { id: shipment.id, status: { not: "CANCELLED" }, updatedAt:shipment.updatedAt },
    data: {
      scheduleDetails:withAdditionalReferences(shipment.scheduleDetails,shipment.scheduleDetails,formData),
      ...references, ...readDeclaredValue(formData), ...readCarrierReferenceOverrides(formData), ...readLinehaulPickupReference(formData), ...carrierAssignment, proNumber,
      activityLogs: { create: { action: "UPDATED", message: "Updated shipment references.", userId: session.user.id, customerId: shipment.customerId } },
    },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/shipments/" + shipment.id);
  // Refresh the server-rendered values in place; the editor closes after saving.
}

export async function updateShipmentStop(recordId: string, kind: StopKind, formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_SHIPMENTS" && !p.enabled))
    throw new Error("Address editing is not permitted.");
  if (kind !== "origin" && kind !== "destination") throw new Error("Invalid stop.");
  const record = await prisma.shipment.findUnique({ where: { id: recordId } });
  if (!record || record.status === "CANCELLED") throw new Error("Address cannot be edited.");
  const stop = readStopAddress(formData);
  const laneChanged = stopLaneChanged(recordStop(record, kind), stop);
  const calculatedMiles=await roadMileage(kind==='origin'?stop:recordStop(record,'origin'),kind==='destination'?stop:recordStop(record,'destination'));
  await auditedShipmentUpdate(session.user.id,{
    where: { id: record.id, status: { not: "CANCELLED" } },
    data: {
      ...stopUpdateData(kind, stop),
      ...readStopDetailSection(formData, kind, "contact"),
      miles: calculatedMiles,
      activityLogs: { create: { action: "UPDATED", message: "Updated " + (kind === "origin" ? "pickup" : "delivery") + " address and contact information." + (laneChanged ? " Mileage and carrier pricing should be rechecked." : " Verify carrier pricing if applicable."), userId: session.user.id, customerId: record.customerId } },
    },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/shipments/" + record.id);
}


export async function updateShipment(shipmentId: string, formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_SHIPMENTS" && !p.enabled))
    throw new Error("Shipment editing is not permitted.");
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!shipment || shipment.status === "CANCELLED") throw new Error("Shipment cannot be edited.");
  const { pickupDate, deliveryDate, actualPickup, actualDelivery, carrierId, assignedToId, customerId, requestedById, origin, destination, version, buyRate: legacyBuy, sellRate: legacySell, miles, ...data } = readFullShipmentEdit(formData);
  if (shipment.updatedAt.toISOString() !== version) throw new Error("Shipment changed. Reload before saving.");
  if(data.status==="COMPLETED"&&shipment.status!=="COMPLETED"&&process.env.CW_APPLY_COMPLETED_MIGRATION!=="true"&&process.env.CW_AUTO_MIGRATE!=="true")throw new Error("Completed status requires its database migration.");
  if (!(await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } }))) throw new Error("Select a customer.");
  if (requestedById && !(await prisma.user.findFirst({ where: { id: requestedById, customerId, userType: "CUSTOMER", OR: [{ isActive: true }, { id: shipment.requestedById || "" }] }, select: { id: true } }))) throw new Error("Select a contact belonging to this customer.");
  const carrierAssignment = await readCarrierAssignment(formData, shipment.carrierId);
  if (!formData.has("carrierName") && carrierId && carrierId !== shipment.carrierId && !(await prisma.carrier.findFirst({ where: { id: carrierId, isActive: true }, select: { id: true } })))
    throw new Error("Select an active carrier.");
  if (assignedToId && assignedToId !== shipment.assignedToId && !(await prisma.user.findFirst({ where: { id: assignedToId, userType: "STAFF", isActive: true }, select: { id: true } })))
    throw new Error("Select an active staff member.");
  const pricing = formData.has("pricingDetails") ? readPricing(formData) : {buyRate:legacyBuy,sellRate:legacySell};
  const {buyRate,sellRate}=pricing;
  const schedule = {...shipmentSchedule(shipment), ...readSchedule(formData), pickupDate, deliveryDate, actualPickup, actualDelivery};
  validateSchedule(schedule);
  const freight=readFreightItems(formData);
  const assignment=replacePrimaryAssignment(shipment.scheduleDetails,assignedToId);
  await auditedShipmentUpdate(session.user.id,{
    where: { id: shipmentId, status: { not: "CANCELLED" }, updatedAt: shipment.updatedAt },
    data: {
      ...data, ...freight, accessorials:withHazmatAccessorial(data.accessorials,freight.freightItems.some(row=>!!row.hazmat)), status: shipment.status === "PICKED_UP" && data.status === "IN_TRANSIT" ? shipment.status : data.status, carrierId, ...carrierAssignment, assignedToId:assignment.assignedToId, customerId, requestedById,
      ...stopUpdateData("origin", origin), ...stopUpdateData("destination", destination),
      miles: await roadMileage(origin,destination),
      ...pricing, margin: buyRate !== null && sellRate !== null ? new Prisma.Decimal(sellRate).minus(buyRate) : null,
      scheduleDetails: {...withAdditionalReferences(withOperationFlags(schedule, readOperationFlags(formData, shipment.scheduleDetails)),shipment.scheduleDetails,formData),additionalAssigneeIds:assignment.additionalAssigneeIds},
      ...shipmentScheduleDates(schedule, shipment),
      ...(data.status !== shipment.status && !(shipment.status === "PICKED_UP" && data.status === "IN_TRANSIT") ? { trackingEvents: { create: { status: data.status, description: "Manually updated shipment status." } } } : {}),
      activityLogs: { create: { action: "UPDATED", message: "Updated shipment details.", userId: session.user.id, customerId } },
    },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/shipments/" + shipmentId);
}

export async function updateShipmentStopDetails(id: string, kind: StopKind, section: StopDetailSection | "notes", formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_SHIPMENTS" && !p.enabled))
    throw new Error("Location detail editing is not permitted.");
  const details = section === "notes" ? readStopNotes(formData, kind) : readStopDetailSection(formData, kind, section);
  if (!Object.keys(details).length) throw new Error("No location details supplied.");
  const record = await prisma.shipment.findUnique({ where: { id } });
  if (!record || record.status === "CANCELLED") throw new Error("Location details cannot be edited.");
  await auditedShipmentUpdate(session.user.id,{
    where: { id, status: { not: "CANCELLED" } },
    data: { ...details, activityLogs: { create: { action: "UPDATED", message: "Updated " + (kind === "origin" ? "pickup" : "delivery") + " location " + (section === "contact" ? "contact information" : section === "internal" ? "internal notes" : section === "notes" ? "internal notes and instructions" : "instructions") + ".", userId: session.user.id, customerId: record.customerId } } },
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/shipments/" + id);
}


export async function updateShipmentSchedule(id:string,side:ScheduleSide,formData:FormData) {
  const session=await requireStaffSession();
  const user=await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
  if(!user?.isActive||user.userType!=="STAFF"||user.staffPermissions.some(p=>p.key==="MANAGE_SHIPMENTS"&&!p.enabled)) throw new Error("Schedule editing is not permitted.");
  const shipment=await prisma.shipment.findUnique({where:{id}});
  if(!shipment||shipment.status==="CANCELLED") throw new Error("Shipment cannot be edited.");
  const patch=readSchedule(formData,side);
  if(!Object.keys(patch).length) throw new Error("No schedule information supplied.");
  const schedule={...shipmentSchedule(shipment),...patch};
  validateSchedule(schedule);
  await auditedShipmentUpdate(session.user.id,{
    where:{id,status:{not:"CANCELLED"},updatedAt:shipment.updatedAt},
    data:{scheduleDetails:withAdditionalReferences(withOperationFlags(schedule,storedOperationFlags(shipment.scheduleDetails)),shipment.scheduleDetails),...shipmentScheduleDates(schedule,shipment),activityLogs:{create:{action:"UPDATED",message:"Updated "+side+" information.",userId:session.user.id,customerId:shipment.customerId}}},
  });
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/shipments/"+id);
}

export async function updateShipmentPricing(id:string,form:FormData){
 const session=await requireStaffSession();
 const user=await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
 if(!user?.isActive||user.userType!=="STAFF"||user.staffPermissions.some(p=>p.key==="MANAGE_SHIPMENTS"&&!p.enabled))throw new Error("Pricing editing is not permitted.");
 const shipment=await prisma.shipment.findUnique({where:{id}});
 if(!shipment||shipment.status==="CANCELLED"||shipment.updatedAt.toISOString()!==form.get("version"))throw new Error("Shipment changed or cannot be edited.");
 const pricing=readPricing(form);
 const status=editableShipmentStatuses.find(value=>value===form.get("status"));
 if(!status)throw new Error("Invalid shipment status.");
 if(status==="COMPLETED"&&shipment.status!=="COMPLETED"&&process.env.CW_APPLY_COMPLETED_MIGRATION!=="true"&&process.env.CW_AUTO_MIGRATE!=="true")throw new Error("Completed status requires its database migration.");
 const nextStatus=shipment.status==="PICKED_UP"&&status==="IN_TRANSIT"?shipment.status:status;
 const carrierAssignment=await readCarrierAssignment(form,shipment.carrierId);
 await auditedShipmentUpdate(session.user.id,{where:{id,updatedAt:shipment.updatedAt,status:{not:"CANCELLED"}},data:{
  ...pricing,...carrierAssignment,status:nextStatus,...readLinehaulPickupReference(form),
  ...(form.has("proNumber")?{proNumber:readReference(form,"proNumber")}:{ }),
  scheduleDetails:withAdditionalReferences(shipment.scheduleDetails,shipment.scheduleDetails,form),
  margin:pricing.buyRate!==null&&pricing.sellRate!==null?new Prisma.Decimal(pricing.sellRate).minus(pricing.buyRate):null,
  ...(nextStatus!==shipment.status?{trackingEvents:{create:{status:nextStatus,description:"Manually updated shipment status."}}}:{}),
  activityLogs:{create:{action:"UPDATED",message:"Updated shipment linehaul and pricing.",userId:session.user.id,customerId:shipment.customerId}}
 }});
 if(shipment.quoteId)revalidatePath("/dashboard/shipments/"+shipment.quoteId);
 revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");revalidatePath("/dashboard/shipments/"+id);
}

export async function updateShipmentSection(id:string,section:"freight"|"pickup"|"shipment"|"delivery",form:FormData){
 const session=await requireStaffSession();
 const user=await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
 if(!user?.isActive||user.userType!=="STAFF"||user.staffPermissions.some(p=>p.key==="MANAGE_SHIPMENTS"&&!p.enabled))throw new Error("Shipment editing is not permitted.");
 const shipment=await prisma.shipment.findUnique({where:{id},include:{quote:true}});
 if(!shipment||shipment.status==="CANCELLED"||shipment.updatedAt.toISOString()!==form.get("version"))throw new Error("Shipment changed or cannot be edited.");
 let data:Prisma.ShipmentUpdateInput;
 if(section==="freight"){
  const freight=readFreightItems(form);
  const parsed=savedRatingSchema.safeParse(shipment.quote?.carrierRateDetails);
  const previous=storedAccessorials(shipment.accessorials)??(parsed.success?parsed.data.input.accessorials:[]);
  data={...freight,accessorials:withHazmatAccessorial(previous,freight.freightItems.some(row=>!!row.hazmat)),miles:await roadMileage(recordStop(shipment,"origin"),recordStop(shipment,"destination"))};
 }
 else {
  if(!["pickup","shipment","delivery"].includes(section))throw new Error("Invalid section.");
  const selected=form.getAll("accessorial").map(k=>{if(!isShipmentAccessorial(k)||shipmentAccessorialCatalog[k].group!==section)throw new Error("Invalid accessorial.");return k;});
  const parsed=savedRatingSchema.safeParse(shipment.quote?.carrierRateDetails);
  const previous=storedAccessorials(shipment.accessorials)??(parsed.success?parsed.data.input.accessorials:[]);
  data={accessorials:withHazmatAccessorial([...previous.filter(k=>shipmentAccessorialCatalog[k].group!==section),...selected],Array.isArray(shipment.freightItems)&&shipment.freightItems.length?shipment.freightItems.some(row=>!!itemHazmat(row)):!!recordHazmat(shipment.scheduleDetails))};
 }
 await auditedShipmentUpdate(session.user.id,{where:{id,updatedAt:shipment.updatedAt,status:{not:"CANCELLED"}},data:{...data,activityLogs:{create:{action:"UPDATED",message:"Updated "+(section==="freight"?"items to ship":section+" accessorials")+". Verify carrier pricing if applicable.",userId:session.user.id,customerId:shipment.customerId}}}});
 revalidatePath("/dashboard");
  revalidatePath("/dashboard/shipments");revalidatePath("/dashboard/shipments/"+id);
}
