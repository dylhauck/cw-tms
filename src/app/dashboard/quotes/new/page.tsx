import {customerNotesHistory,storedCustomerNotes} from "@/lib/customer-notes";
import { storedLocationNotes, storedLocationAccessorials } from "@/lib/location-defaults";
import QuoteForm from "@/components/QuoteForm";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createQuote } from "../actions";
import { ServiceType } from "@/generated/prisma/enums";

export default async function NewQuotePage({searchParams}:{searchParams:Promise<{duplicateShipment?:string;createShipment?:string;serviceType?:string}>}) {
  const {duplicateShipment,createShipment,serviceType}=await searchParams;
  const shipmentFlow=createShipment==="1"&&!duplicateShipment;
  const initialServiceType=shipmentFlow&&Object.values(ServiceType).some(value=>value===serviceType)?serviceType:undefined;
  const session=await getServerSession(authOptions);
  if (!session?.user || session.user.userType!=="STAFF") redirect("/login");
  const user=await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
  if (!user?.isActive || user.userType!=="STAFF" || user.staffPermissions.some(p=>p.key==="MANAGE_QUOTES"&&!p.enabled)) redirect("/dashboard/quotes");
  const duplicate=duplicateShipment ? await prisma.shipment.findUnique({where:{id:duplicateShipment}}) : null;
  if (duplicateShipment && !duplicate) notFound();
  const customersFromDb = await prisma.customer.findMany({
    orderBy: { name: "asc" },
    include: {
      activityLogs: customerNotesHistory,
      users: {
        where: {
          userType: "CUSTOMER",
          isActive: true,
        },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      },
      locations: {
        where: {
          isActive: true,
        },
        orderBy: [{ nickname: "asc" }, { companyName: "asc" }],
      },
      commodities: {
        where: {
          isActive: true,
        },
        orderBy: {
          name: "asc",
        },
      },
    },
  });

  const customers = customersFromDb.map((customer) => ({
    id: customer.id,
    name: customer.name,
    customerNotes: storedCustomerNotes(customer.activityLogs),
    users: customer.users.map((user) => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
    })),
    locations: customer.locations.map((location) => ({
      id: location.id,
      nickname: location.nickname,
      companyName: location.companyName,
      address: location.address,
      address2: location.address2,
      city: location.city,
      state: location.state,
      zip: location.zip,
      country: location.country,
      locationRole:location.locationRole, openTime:location.openTime, closeTime:location.closeTime, accessorials:storedLocationAccessorials(location.accessorials),
      contactName:location.contactName, contactPhone:location.contactPhone, contactEmail:location.contactEmail,
      ...storedLocationNotes(location.accessorials),
    })),
    commodities: customer.commodities.map((commodity) => ({
      id: commodity.id,
      name: commodity.name,
      description: commodity.description,
      freightClass: commodity.freightClass,
      nmfc: commodity.nmfc,
      pieceType: commodity.pieceType,
      weightLbs: commodity.weightLbs?.toString() || null,
      lengthIn: commodity.lengthIn?.toString() || null,
      widthIn: commodity.widthIn?.toString() || null,
      heightIn: commodity.heightIn?.toString() || null,
    })),
  }));

  const staffUsers = await prisma.user.findMany({
    where: {
      userType: "STAFF",
      isActive: true,
    },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
    },
  });

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">
          {duplicate ? "Duplicate Shipment as New Quote" : shipmentFlow ? "Create Shipment" : "Create Quote"}
        </h1>
        <p className="mt-3 text-lg text-[#5F6B66]">
          {duplicate ? "Review the copied shipment details. No new record is created until you save. Carrier rates and shipment identifiers are not copied." : shipmentFlow ? "Enter the shipment details. Your record starts in the quote list and moves to Active Shipments when booked." : "Select a customer, reuse saved locations and commodities, then create the quote."}
        </p>
      </div>

      <div className="rounded-2xl border border-[#D8DCD8] bg-white p-6 shadow-sm">
        <QuoteForm
          customers={customers}
          staffUsers={staffUsers}
          action={createQuote}
          initialServiceType={initialServiceType}
          quote={duplicate ? {
            id: "", customerId: duplicate.customerId, requestedById: duplicate.requestedById, assignedToId: duplicate.assignedToId, serviceType: duplicate.serviceType,
            originName: duplicate.originName, originAddress: duplicate.originAddress, originAddress2: duplicate.originAddress2, originCity: duplicate.originCity, originState: duplicate.originState, originZip: duplicate.originZip, originCountry: duplicate.originCountry,
            destinationName: duplicate.destinationName, destinationAddress: duplicate.destinationAddress, destinationAddress2: duplicate.destinationAddress2, destinationCity: duplicate.destinationCity, destinationState: duplicate.destinationState, destinationZip: duplicate.destinationZip, destinationCountry: duplicate.destinationCountry,
            pieces: duplicate.pieces, pallets: duplicate.pallets, pieceType: duplicate.pieceType,
            weightLbs: duplicate.weightLbs?.toString() || null, lengthIn: duplicate.lengthIn?.toString() || null, widthIn: duplicate.widthIn?.toString() || null, heightIn: duplicate.heightIn?.toString() || null,
            freightClass: duplicate.freightClass, nmfc: duplicate.nmfc, description: duplicate.description, miles: duplicate.miles,
            buyRate: null, sellRate: null, shipperReference: null, poNumber: null, loadReleaseNumber: null, notes: null
          } : undefined}
        />
      </div>
    </div>
  );
}