"use server";
import {replacePrimaryAssignment} from "@/lib/record-assignments";
import {auditedQuoteUpdate} from "@/lib/audited-record-update";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { PieceType, ServiceType, Prisma } from "@/generated/prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readSchedule, validateSchedule, quoteSchedule, shipmentScheduleDates, type ScheduleSide } from "@/lib/stop-schedule";
import { readStopDetails, pickStopDetails, readStopDetailSection, readStopNotes, type StopDetailSection } from "@/lib/stop-details";
import { readStopAddress, recordStop, stopUpdateData, stopLaneChanged, type StopKind } from "@/lib/stop-address";
import { revalidatePath } from "next/cache";
import { readCarrierAssignment } from "@/lib/carrier-assignment";
import { readCustomerReferences, readCarrierReferenceOverrides, readLinehaulPickupReference, withAdditionalReferences } from "@/lib/shipment-references";
import { storedQuoteAccessorials } from "@/lib/location-defaults";
import { readRatingInput, savedRatingSchema } from "@/lib/rating/types";
import { verifyRate } from "@/lib/rating/engine";

async function resolveRating(formData: FormData, userId: string, existing?: { carrierId: string | null; carrierRateDetails: unknown }) {
  const token = cleanValue(formData.get("ratingToken"));
  const parsed = readRatingInput(formData);
  const prior = savedRatingSchema.safeParse(existing?.carrierRateDetails);
  if (!token) {
    if (prior.success && parsed.success && JSON.stringify(prior.data.input) === JSON.stringify(parsed.data) &&
        Number(formData.get("buyRate")) === Number(prior.data.rate.buyRate)) {
      return { carrierId: existing?.carrierId || null, carrierRateDetails: prior.data, ratedBuyRate: null };
    }
    return { carrierId: existing?.carrierId ?? null, carrierRateDetails: Prisma.DbNull, ratedBuyRate: null };
  }
  if (!parsed.success) throw new Error("Freight details changed. Request new rates.");
  const saved = verifyRate(token, parsed.data, userId);
  if (saved.rate.deliveryTime) throw new Error("Guaranteed service is not yet selectable.");
  const carrier = await prisma.carrier.findFirst({
    where: { OR: [{ scac: { equals: saved.rate.scac, mode: "insensitive" } }, { name: { equals: saved.rate.carrier, mode: "insensitive" } }] },
    orderBy: { createdAt: "asc" },
  });
  const selectedCarrier = carrier || await prisma.carrier.create({ data: { name: saved.rate.carrier, scac: saved.rate.scac } });
  if (!selectedCarrier.isActive) throw new Error("The selected carrier is inactive.");
  return { carrierId: selectedCarrier.id, carrierRateDetails: saved, ratedBuyRate: saved.rate.buyRate };
}
function ratingAccessorials(value: unknown, details:unknown) {
  const stored=storedQuoteAccessorials(details);
  if(stored!==null)return stored;
  const result = savedRatingSchema.safeParse(value);
  return result.success ? result.data.input.accessorials : Prisma.DbNull;
}
function editedQuoteSchedule(form:FormData,prior:unknown={}){
  const base=quoteSchedule(prior);
  const patch=readSchedule(form);
  const pickup=form.get("ratingPickupDate");
  if(typeof pickup==="string"&&pickup){
    const dateForm=new FormData();dateForm.set("pickupDate",pickup);Object.assign(patch,readSchedule(dateForm));
  }
  const schedule={...base,...patch};
  validateSchedule(schedule);
  return withAdditionalReferences(schedule,prior,form);
}
function quoteScheduleDetails(quote: { scheduleDetails: unknown; carrierRateDetails: unknown }) {
  const parsed = savedRatingSchema.safeParse(quote.carrierRateDetails);
  return quoteSchedule(quote.scheduleDetails, parsed.success ? {pickupDate:parsed.data.input.pickupDate,deliveryDate:parsed.data.rate.deliveryDate,transit:parsed.data.rate.transit} : undefined);
}
function quoteScheduleForShipment(quote: {scheduleDetails:unknown;carrierRateDetails:unknown}) {
  const schedule = quoteScheduleDetails(quote);
  return {scheduleDetails:withAdditionalReferences(schedule,quote.scheduleDetails),...shipmentScheduleDates(schedule)};
}

function cleanValue(value: FormDataEntryValue | null) {
  const stringValue = value?.toString().trim();
  return stringValue ? stringValue : null;
}

function cleanDecimal(value: FormDataEntryValue | null) {
  const stringValue = cleanValue(value);
  return stringValue ? stringValue : null;
}

function cleanPieceType(value: FormDataEntryValue | null) {
  const stringValue = cleanValue(value);
  return stringValue ? (stringValue as PieceType) : null;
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

async function getNextQuoteNumber() {
  const year = new Date().getFullYear();

  const count = await prisma.quote.count({
    where: {
      quoteNumber: {
        startsWith: `CWQ${year}`,
      },
    },
  });

  return `CWQ${year}${count + 1}`;
}

export async function createQuote(formData: FormData) {
  const session = await requireStaffSession();

  const customerId = cleanValue(formData.get("customerId"));
  const serviceType = cleanValue(formData.get("serviceType")) as
    | ServiceType
    | null;

  if (!customerId || !serviceType) {
    throw new Error("Customer and service type are required.");
  }

  const sellRate = cleanDecimal(formData.get("sellRate"));
  const { ratedBuyRate, ...ratingData } = await resolveRating(formData, session.user.id);
  const buyRate = ratedBuyRate ?? cleanDecimal(formData.get("buyRate"));
  const margin =
    sellRate && buyRate ? String(Number(sellRate) - Number(buyRate)) : null;

  const quoteNumber = await getNextQuoteNumber();

  const quote = await prisma.quote.create({
    data: {
      quoteNumber,
      customerId,
      serviceType,
      status: "QUOTED",
      requestedById: cleanValue(formData.get("requestedById")),
      assignedToId: cleanValue(formData.get("assignedToId")),
      createdById: session.user.id,

      originName: cleanValue(formData.get("originName")),
      originAddress: cleanValue(formData.get("originAddress")),
      originAddress2: cleanValue(formData.get("originAddress2")),
      originCity: cleanValue(formData.get("originCity")),
      originState: cleanValue(formData.get("originState")),
      originZip: cleanValue(formData.get("originZip")),
      originCountry: cleanValue(formData.get("originCountry")) || "US",

      destinationName: cleanValue(formData.get("destinationName")),
      destinationAddress: cleanValue(formData.get("destinationAddress")),
      destinationAddress2: cleanValue(formData.get("destinationAddress2")),
      destinationCity: cleanValue(formData.get("destinationCity")),
      destinationState: cleanValue(formData.get("destinationState")),
      destinationZip: cleanValue(formData.get("destinationZip")),
      destinationCountry:
        cleanValue(formData.get("destinationCountry")) || "US",

      pieces: cleanValue(formData.get("pieces"))
        ? Number(cleanValue(formData.get("pieces")))
        : null,
      pieceType: cleanPieceType(formData.get("pieceType")),
      pallets: cleanValue(formData.get("pallets"))
        ? Number(cleanValue(formData.get("pallets")))
        : null,
      weightLbs: cleanDecimal(formData.get("weightLbs")),
      lengthIn: cleanDecimal(formData.get("lengthIn")),
      widthIn: cleanDecimal(formData.get("widthIn")),
      heightIn: cleanDecimal(formData.get("heightIn")),
      freightClass: cleanValue(formData.get("freightClass")),
      nmfc: cleanValue(formData.get("nmfc")),
      miles: cleanValue(formData.get("miles"))
        ? Number(cleanValue(formData.get("miles")))
        : null,
      description: cleanValue(formData.get("description")),

      scheduleDetails:editedQuoteSchedule(formData),
      ...readCustomerReferences(formData),
      ...readStopDetails(formData),
      ...ratingData,
      sellRate,
      buyRate,
      margin,
      notes: cleanValue(formData.get("notes")),

      activityLogs: {
        create: {
          action: "CREATED",
          message: `${session.user.name} created quote ${quoteNumber}.`,
          userId: session.user.id,
          customerId,
        },
      },
    },
  });

  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  redirect(`/dashboard/shipments/${quote.id}`);
}

export async function updateQuote(quoteId: string, formData: FormData) {
  const session = await requireStaffSession();

  const customerId = cleanValue(formData.get("customerId"));
  const serviceType = cleanValue(formData.get("serviceType")) as
    | ServiceType
    | null;

  if (!customerId || !serviceType) {
    throw new Error("Customer and service type are required.");
  }

  const sellRate = cleanDecimal(formData.get("sellRate"));
  const existingQuote = await prisma.quote.findUnique({ where: { id: quoteId }, select: { carrierId: true, carrierRateDetails: true, status: true, scheduleDetails:true, updatedAt:true } });
  if (!existingQuote || existingQuote.status === "CONVERTED") throw new Error("Quote cannot be edited.");
  const { ratedBuyRate, ...ratingData } = await resolveRating(formData, session.user.id, existingQuote);
  const buyRate = ratedBuyRate ?? cleanDecimal(formData.get("buyRate"));
  const margin =
    sellRate && buyRate ? String(Number(sellRate) - Number(buyRate)) : null;

  const assignment=replacePrimaryAssignment(existingQuote.scheduleDetails,cleanValue(formData.get("assignedToId")));
  const quote = await auditedQuoteUpdate(session.user.id,{
    where: {
      id: quoteId, updatedAt:existingQuote.updatedAt,
    },
    data: {
      customerId,
      serviceType,
      requestedById: cleanValue(formData.get("requestedById")),
      assignedToId: assignment.assignedToId,

      originName: cleanValue(formData.get("originName")),
      originAddress: cleanValue(formData.get("originAddress")),
      originAddress2: cleanValue(formData.get("originAddress2")),
      originCity: cleanValue(formData.get("originCity")),
      originState: cleanValue(formData.get("originState")),
      originZip: cleanValue(formData.get("originZip")),
      originCountry: cleanValue(formData.get("originCountry")) || "US",

      destinationName: cleanValue(formData.get("destinationName")),
      destinationAddress: cleanValue(formData.get("destinationAddress")),
      destinationAddress2: cleanValue(formData.get("destinationAddress2")),
      destinationCity: cleanValue(formData.get("destinationCity")),
      destinationState: cleanValue(formData.get("destinationState")),
      destinationZip: cleanValue(formData.get("destinationZip")),
      destinationCountry:
        cleanValue(formData.get("destinationCountry")) || "US",

      pieces: cleanValue(formData.get("pieces"))
        ? Number(cleanValue(formData.get("pieces")))
        : null,
      pieceType: cleanPieceType(formData.get("pieceType")),
      pallets: cleanValue(formData.get("pallets"))
        ? Number(cleanValue(formData.get("pallets")))
        : null,
      weightLbs: cleanDecimal(formData.get("weightLbs")),
      lengthIn: cleanDecimal(formData.get("lengthIn")),
      widthIn: cleanDecimal(formData.get("widthIn")),
      heightIn: cleanDecimal(formData.get("heightIn")),
      freightClass: cleanValue(formData.get("freightClass")),
      nmfc: cleanValue(formData.get("nmfc")),
      miles: cleanValue(formData.get("miles"))
        ? Number(cleanValue(formData.get("miles")))
        : null,
      description: cleanValue(formData.get("description")),

      scheduleDetails:{...editedQuoteSchedule(formData,existingQuote.scheduleDetails),additionalAssigneeIds:assignment.additionalAssigneeIds},
      ...readCustomerReferences(formData),
      ...readStopDetails(formData),
      ...ratingData,
      ...(ratedBuyRate !== null ? { carrierQuoteNumberOverride: null, carrierQuoteExpirationOverride: null, carrierNameOverride: null } : {}),
      sellRate,
      buyRate,
      margin,
      notes: cleanValue(formData.get("notes")),

      activityLogs: {
        create: {
          action: "UPDATED",
          message: `${session.user.name} updated quote.`,
          userId: session.user.id,
          customerId,
        },
      },
    },
  });

  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  redirect(`/dashboard/shipments/${quote.id}`);
}

export async function convertQuoteToShipment(quoteId: string) {
  const session = await requireStaffSession();

  const quote = await prisma.quote.findUnique({
    where: {
      id: quoteId,
    },
    include: {
      shipment: true,
      customer: true,
    },
  });

  if (!quote) {
    throw new Error("Quote not found.");
  }

  if (quote.shipment) {
    redirect(`/dashboard/shipments/${quote.id}`);
  }

  const shipment = await prisma.$transaction(async (tx) => {
    const createdShipment = await tx.shipment.create({
      data: {
        shipmentNumber: quote.quoteNumber,
        serviceType: quote.serviceType,
        status: "BOOKED",
        carrierId: quote.carrierId,
        ...quoteScheduleForShipment(quote),
        bolNumber: quote.quoteNumber,
        shipperReference: quote.shipperReference,
        poNumber: quote.poNumber,
        loadReleaseNumber: quote.loadReleaseNumber,
        carrierQuoteNumberOverride: quote.carrierQuoteNumberOverride,
        carrierNameOverride: quote.carrierNameOverride,
        linehaulPickupNumber: quote.linehaulPickupNumber,
        carrierQuoteExpirationOverride: quote.carrierQuoteExpirationOverride,

        customerId: quote.customerId,
        quoteId: quote.id,
        requestedById: quote.requestedById,
        createdById: session.user.id,
        assignedToId: quote.assignedToId,

        originName: quote.originName,
        originAddress: quote.originAddress,
        originAddress2: quote.originAddress2,
        originCity: quote.originCity,
        originState: quote.originState,
        originZip: quote.originZip,
        originCountry: quote.originCountry,

        destinationName: quote.destinationName,
        destinationAddress: quote.destinationAddress,
        destinationAddress2: quote.destinationAddress2,
        destinationCity: quote.destinationCity,
        destinationState: quote.destinationState,
        destinationZip: quote.destinationZip,
        destinationCountry: quote.destinationCountry,
        ...pickStopDetails(quote),

        pieces: quote.pieces,
        pieceType: quote.pieceType,
        pallets: quote.pallets,
        weightLbs: quote.weightLbs,
        lengthIn: quote.lengthIn,
        widthIn: quote.widthIn,
        heightIn: quote.heightIn,
        accessorials: ratingAccessorials(quote.carrierRateDetails,quote.scheduleDetails),
        freightClass: quote.freightClass,
        nmfc: quote.nmfc,
        miles: quote.miles,
        description: quote.description,

        sellRate: quote.sellRate,
        buyRate: quote.buyRate,
        margin: quote.margin,

        notes: quote.notes,
      },
    });

    await tx.quote.update({
      where: {
        id: quote.id,
      },
      data: {
        status: "CONVERTED",
      },
    });

    await tx.activityLog.createMany({
      data: [
        {
          action: "UPDATED",
          message: `${session.user.name} converted quote ${quote.quoteNumber} to shipment.`,
          userId: session.user.id,
          quoteId: quote.id,
          customerId: quote.customerId,
        },
        {
          action: "CREATED",
          message: `${session.user.name} created shipment ${quote.quoteNumber} from quote ${quote.quoteNumber}.`,
          userId: session.user.id,
          shipmentId: createdShipment.id,
          customerId: quote.customerId,
        },
      ],
    });

    return createdShipment;
  });

  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  redirect(`/dashboard/shipments/${shipment.quoteId || shipment.id}`);
}

export async function updateQuoteStatus(quoteId: string, formData: FormData) {
  const session = await requireStaffSession();

  const status = cleanValue(formData.get("status"));
  const cancellationReason = cleanValue(formData.get("cancellationReason"));
  const lostRate = cleanDecimal(formData.get("lostRate"));

  if (!status) {
    throw new Error("Status is required.");
  }

  const quote = await prisma.quote.findUnique({
    where: { id: quoteId },
    include: {
      shipment: true,
    },
  });

  if (!quote) {
    throw new Error("Quote not found.");
  }

  if (status === "CANCELLED" && !cancellationReason) {
    throw new Error("Cancellation reason is required.");
  }

  if (status === "LOST" && !lostRate) {
    throw new Error("Rate lost to is required.");
  }

  if (status === "CONVERTED") {
    if (quote.shipment) {
      redirect(`/dashboard/shipments/${quote.id}`);
    }

    const shipment = await prisma.$transaction(async (tx) => {
      const createdShipment = await tx.shipment.create({
        data: {
          shipmentNumber: quote.quoteNumber,
          serviceType: quote.serviceType,
          status: "BOOKED",
          carrierId: quote.carrierId,
          ...quoteScheduleForShipment(quote),
          bolNumber: quote.quoteNumber,
          shipperReference: quote.shipperReference,
          poNumber: quote.poNumber,
          loadReleaseNumber: quote.loadReleaseNumber,
          carrierQuoteNumberOverride: quote.carrierQuoteNumberOverride,
          carrierNameOverride: quote.carrierNameOverride,
          linehaulPickupNumber: quote.linehaulPickupNumber,
          carrierQuoteExpirationOverride: quote.carrierQuoteExpirationOverride,

          customerId: quote.customerId,
          quoteId: quote.id,
          requestedById: quote.requestedById,
          createdById: session.user.id,
          assignedToId: quote.assignedToId,

          originName: quote.originName,
          originAddress: quote.originAddress,
          originAddress2: quote.originAddress2,
          originCity: quote.originCity,
          originState: quote.originState,
          originZip: quote.originZip,
          originCountry: quote.originCountry,

          destinationName: quote.destinationName,
          destinationAddress: quote.destinationAddress,
          destinationAddress2: quote.destinationAddress2,
          destinationCity: quote.destinationCity,
          destinationState: quote.destinationState,
          destinationZip: quote.destinationZip,
          destinationCountry: quote.destinationCountry,
          ...pickStopDetails(quote),

          pieces: quote.pieces,
          pieceType: quote.pieceType,
          pallets: quote.pallets,
          weightLbs: quote.weightLbs,
          lengthIn: quote.lengthIn,
          widthIn: quote.widthIn,
          heightIn: quote.heightIn,
          accessorials: ratingAccessorials(quote.carrierRateDetails,quote.scheduleDetails),
          freightClass: quote.freightClass,
          nmfc: quote.nmfc,
          miles: quote.miles,
          description: quote.description,

          sellRate: quote.sellRate,
          buyRate: quote.buyRate,
          margin: quote.margin,

          notes: quote.notes,
        },
      });

      await tx.quote.update({
        where: { id: quote.id },
        data: {
          status: "CONVERTED",
        },
      });

      await tx.activityLog.createMany({
        data: [
          {
            action: "STATUS_CHANGED",
            message: `${session.user.name} converted quote ${quote.quoteNumber}.`,
            userId: session.user.id,
            quoteId: quote.id,
            customerId: quote.customerId,
          },
          {
            action: "CREATED",
            message: `${session.user.name} created shipment ${quote.quoteNumber} from quote ${quote.quoteNumber}.`,
            userId: session.user.id,
            shipmentId: createdShipment.id,
            customerId: quote.customerId,
          },
        ],
      });

      return createdShipment;
    });

    revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  redirect(`/dashboard/shipments/${shipment.quoteId || shipment.id}`);
  }

  await auditedQuoteUpdate(session.user.id,{
    where: { id: quote.id },
    data: {
      status: status as "QUOTED" | "LOST" | "CANCELLED",
      lostRate: status === "LOST" ? lostRate : null,
      cancellationReason: status === "CANCELLED" ? cancellationReason : null,
      activityLogs: {
        create: {
          action: "STATUS_CHANGED",
          message:
            status === "CANCELLED"
              ? `${session.user.name} cancelled quote ${quote.quoteNumber}. Reason: ${cancellationReason}`
              : status === "LOST"
              ? `${session.user.name} marked quote ${quote.quoteNumber} as lost. Rate lost to: $${lostRate}`
              : `${session.user.name} changed quote ${quote.quoteNumber} status to ${status}.`,
          userId: session.user.id,
          customerId: quote.customerId,
        },
      },
    },
  });

  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  redirect(`/dashboard/shipments/${quote.id}`);
}

export async function updateQuoteReferences(quoteId: string, formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_QUOTES" && !p.enabled))
    throw new Error("Quote reference editing is not permitted.");
  const quote = await prisma.quote.findUnique({ where: { id: quoteId }, select: { id: true, customerId: true, status: true, carrierId: true, scheduleDetails:true, updatedAt:true, shipment: { select: { id: true } } } });
  if (!quote || quote.shipment || quote.status === "CANCELLED" || quote.status === "CONVERTED") throw new Error("Quote references cannot be edited.");
  const carrierAssignment = await readCarrierAssignment(formData, quote.carrierId);
  await auditedQuoteUpdate(session.user.id,{
    where: { id: quote.id, status: { notIn: ["CANCELLED", "CONVERTED"] }, shipment: { is: null }, updatedAt:quote.updatedAt },
    data: {
      scheduleDetails:withAdditionalReferences(quote.scheduleDetails,quote.scheduleDetails,formData),
      ...readCustomerReferences(formData), ...readCarrierReferenceOverrides(formData), ...readLinehaulPickupReference(formData), ...carrierAssignment,
      activityLogs: { create: { action: "UPDATED", message: "Updated quote references.", userId: session.user.id, customerId: quote.customerId } },
    },
  });
  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/quotes/" + quote.id);
  revalidatePath("/dashboard/shipments/" + quote.id);
}

export async function updateQuoteStop(recordId: string, kind: StopKind, formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_QUOTES" && !p.enabled))
    throw new Error("Address editing is not permitted.");
  if (kind !== "origin" && kind !== "destination") throw new Error("Invalid stop.");
  const record = await prisma.quote.findUnique({ where: { id: recordId }, include: { shipment: { select: { id: true } } } });
  if (!record || record.status === "CANCELLED" || record.status === "CONVERTED" || record.shipment) throw new Error("Address cannot be edited.");
  const stop = readStopAddress(formData);
  const laneChanged = stopLaneChanged(recordStop(record, kind), stop);
  await auditedQuoteUpdate(session.user.id,{
    where: { id: record.id, status: { notIn: ["CANCELLED", "CONVERTED"] }, shipment: { is: null } },
    data: {
      ...stopUpdateData(kind, stop),
      ...readStopDetailSection(formData, kind, "contact"),
      ...(laneChanged ? { miles: null } : {}),
      activityLogs: { create: { action: "UPDATED", message: "Updated " + (kind === "origin" ? "pickup" : "delivery") + " address and contact information." + (laneChanged ? " Mileage and carrier pricing should be rechecked." : " Verify carrier pricing if applicable."), userId: session.user.id, customerId: record.customerId } },
    },
  });
  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/quotes/" + record.id);
  revalidatePath("/dashboard/shipments/" + record.id);
}

export async function updateQuoteStopDetails(id: string, kind: StopKind, section: StopDetailSection | "notes", formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_QUOTES" && !p.enabled))
    throw new Error("Location detail editing is not permitted.");
  const details = section === "notes" ? readStopNotes(formData, kind) : readStopDetailSection(formData, kind, section);
  if (!Object.keys(details).length) throw new Error("No location details supplied.");
  const record = await prisma.quote.findUnique({ where: { id }, include: { shipment: { select: { id: true } } } });
  if (!record || record.status === "CANCELLED" || record.status === "CONVERTED" || record.shipment) throw new Error("Location details cannot be edited.");
  await auditedQuoteUpdate(session.user.id,{
    where: { id, status: { notIn: ["CANCELLED", "CONVERTED"] }, shipment: { is: null } },
    data: { ...details, activityLogs: { create: { action: "UPDATED", message: "Updated " + (kind === "origin" ? "pickup" : "delivery") + " location " + (section === "contact" ? "contact information" : section === "internal" ? "internal notes" : section === "notes" ? "internal notes and instructions" : "instructions") + ".", userId: session.user.id, customerId: record.customerId } } },
  });
  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/quotes/" + id);
  revalidatePath("/dashboard/shipments/" + id);
}


export async function updateQuoteSchedule(id:string,side:ScheduleSide,formData:FormData) {
  const session=await requireStaffSession();
  const user=await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
  if(!user?.isActive||user.userType!=="STAFF"||user.staffPermissions.some(p=>p.key==="MANAGE_QUOTES"&&!p.enabled)) throw new Error("Schedule editing is not permitted.");
  const quote=await prisma.quote.findUnique({where:{id},include:{shipment:{select:{id:true}}}});
  if(!quote||quote.shipment||quote.status==="CONVERTED"||quote.status==="CANCELLED") throw new Error("Quote cannot be edited.");
  const patch=readSchedule(formData,side);
  if(!Object.keys(patch).length) throw new Error("No schedule information supplied.");
  const schedule={...quoteScheduleDetails(quote),...patch};
  validateSchedule(schedule);
  await auditedQuoteUpdate(session.user.id,{
    where:{id,status:{notIn:["CONVERTED","CANCELLED"]},shipment:{is:null},updatedAt:quote.updatedAt},
    data:{scheduleDetails:withAdditionalReferences(schedule,quote.scheduleDetails),activityLogs:{create:{action:"UPDATED",message:"Updated "+side+" information.",userId:session.user.id,customerId:quote.customerId}}},
  });
  revalidatePath("/dashboard/quotes");
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/quotes/" + id);
  revalidatePath("/dashboard/shipments/" + id);
}
