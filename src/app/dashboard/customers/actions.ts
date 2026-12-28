"use server";

import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { PieceType } from "@/generated/prisma/client";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readLocationDefaults, readLocationRole } from "@/lib/location-defaults";
import { readCustomerNotes,customerNotesActivity } from "@/lib/customer-notes";
import {readCommodityHazmat,commodityHazmatMetadata} from "@/lib/commodity-hazmat";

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

export async function createCustomer(formData: FormData) {
  const session = await requireStaffSession();

  const name = cleanValue(formData.get("name"));
  const notes = readCustomerNotes(formData);

  if (!name) {
    throw new Error("Customer name is required.");
  }

  const customer = await prisma.customer.create({
    data: {
      name,
      phone: cleanValue(formData.get("phone")),
      email: cleanValue(formData.get("email")),
      website: cleanValue(formData.get("website")),

      physicalAddress: cleanValue(formData.get("physicalAddress")),
      physicalAddress2: cleanValue(formData.get("physicalAddress2")),
      physicalCity: cleanValue(formData.get("physicalCity")),
      physicalState: cleanValue(formData.get("physicalState")),
      physicalZip: cleanValue(formData.get("physicalZip")),
      physicalCountry: cleanValue(formData.get("physicalCountry")) || "US",

      billingName: cleanValue(formData.get("billingName")),
      billingEmail: cleanValue(formData.get("billingEmail")),
      billingAddress: cleanValue(formData.get("billingAddress")),
      billingAddress2: cleanValue(formData.get("billingAddress2")),
      billingCity: cleanValue(formData.get("billingCity")),
      billingState: cleanValue(formData.get("billingState")),
      billingZip: cleanValue(formData.get("billingZip")),
      billingCountry: cleanValue(formData.get("billingCountry")) || "US",

      activityLogs: {
        create: [
          { action: "CREATED", message: `${session.user.name} created customer ${name}.`, userId: session.user.id },
          ...(notes!==undefined ? [customerNotesActivity(notes,session.user.id)] : []),
        ],
      },
    },
  });

  redirect(`/dashboard/customers/${customer.id}`);
}

export async function updateCustomer(customerId: string, formData: FormData) {
  const session = await requireStaffSession();

  const name = cleanValue(formData.get("name"));
  const notes = readCustomerNotes(formData);

  if (!name) {
    throw new Error("Customer name is required.");
  }

  const customer = await prisma.customer.update({
    where: {
      id: customerId,
    },
    data: {
      name,
      phone: cleanValue(formData.get("phone")),
      email: cleanValue(formData.get("email")),
      website: cleanValue(formData.get("website")),

      physicalAddress: cleanValue(formData.get("physicalAddress")),
      physicalAddress2: cleanValue(formData.get("physicalAddress2")),
      physicalCity: cleanValue(formData.get("physicalCity")),
      physicalState: cleanValue(formData.get("physicalState")),
      physicalZip: cleanValue(formData.get("physicalZip")),
      physicalCountry: cleanValue(formData.get("physicalCountry")) || "US",

      billingName: cleanValue(formData.get("billingName")),
      billingEmail: cleanValue(formData.get("billingEmail")),
      billingAddress: cleanValue(formData.get("billingAddress")),
      billingAddress2: cleanValue(formData.get("billingAddress2")),
      billingCity: cleanValue(formData.get("billingCity")),
      billingState: cleanValue(formData.get("billingState")),
      billingZip: cleanValue(formData.get("billingZip")),
      billingCountry: cleanValue(formData.get("billingCountry")) || "US",

      activityLogs: {
        create: [
          { action: "UPDATED", message: `${session.user.name} updated customer ${name}.`, userId: session.user.id },
          ...(notes!==undefined ? [customerNotesActivity(notes,session.user.id)] : []),
        ],
      },
    },
  });

  revalidatePath(`/dashboard/customers/${customer.id}`);
  revalidatePath("/dashboard/shipments/[id]", "page");
  revalidatePath("/dashboard/quotes/[id]/edit", "page");
  revalidatePath("/dashboard/quotes/new");
  redirect(`/dashboard/customers/${customer.id}`);
}

async function createCustomerUserRecord(customerId: string, formData: FormData, fromStaffList: boolean) {
  const session = await requireStaffSession();

  const firstName = cleanValue(formData.get("firstName"));
  const lastName = cleanValue(formData.get("lastName"));
  const email = cleanValue(formData.get("email"));
  const password = cleanValue(formData.get("password"));

  if (!firstName || !lastName || !email || !password) {
    throw new Error("First name, last name, email, and password are required.");
  }

  const customer = await prisma.customer.findUnique({
    where: {
      id: customerId,
    },
  });

  if (!customer || (fromStaffList && !customer.isActive)) {
    throw new Error("Select an active customer company.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      firstName,
      lastName,
      title: cleanValue(formData.get("title")),
      mobilePhone: cleanValue(formData.get("mobilePhone")),
      officePhone: cleanValue(formData.get("officePhone")),
      email: email.toLowerCase(),
      passwordHash,
      userType: "CUSTOMER",
      customerId,
      isActive: true,
    },
  });

  await prisma.activityLog.create({
    data: {
      action: "CREATED",
      message: `${session.user.name} added customer user ${user.firstName} ${user.lastName} to ${customer.name}.`,
      userId: session.user.id,
      customerId,
    },
  });

  revalidatePath("/dashboard/customers/staff");
  revalidatePath(`/dashboard/customers/${customerId}`);
  revalidatePath(`/dashboard/customers/${customerId}/users`);
  redirect(fromStaffList ? "/dashboard/customers/staff" : `/dashboard/customers/${customerId}`);
}

export async function createCustomerUser(customerId: string, formData: FormData) {
  await createCustomerUserRecord(customerId, formData, false);
}

export async function createCustomerStaff(formData: FormData) {
  const customerId = cleanValue(formData.get("customerId"));
  if (!customerId) throw new Error("Select a company.");
  await createCustomerUserRecord(customerId, formData, true);
}

export async function updateCustomerUser(
  customerId: string,
  userId: string,
  formData: FormData
) {
  const session = await requireStaffSession();

  const firstName = cleanValue(formData.get("firstName"));
  const lastName = cleanValue(formData.get("lastName"));
  const email = cleanValue(formData.get("email"));
  const password = cleanValue(formData.get("password"));
  const isActive = formData.get("isActive") === "on";

  if (!firstName || !lastName || !email) {
    throw new Error("First name, last name, and email are required.");
  }

  const customer = await prisma.customer.findUnique({
    where: {
      id: customerId,
    },
  });

  if (!customer) {
    throw new Error("Customer not found.");
  }

  const updateData: {
    firstName: string;
    lastName: string;
    title: string | null;
    mobilePhone: string | null;
    officePhone: string | null;
    email: string;
    isActive: boolean;
    passwordHash?: string;
  } = {
    firstName,
    lastName,
    title: cleanValue(formData.get("title")),
    mobilePhone: cleanValue(formData.get("mobilePhone")),
    officePhone: cleanValue(formData.get("officePhone")),
    email: email.toLowerCase(),
    isActive,
  };

  if (password) {
    updateData.passwordHash = await bcrypt.hash(password, 12);
  }

  const user = await prisma.user.update({
    where: {
      id: userId,
      customerId,
    },
    data: updateData,
  });

  await prisma.activityLog.create({
    data: {
      action: "UPDATED",
      message: `${session.user.name} updated customer user ${user.firstName} ${user.lastName} for ${customer.name}.`,
      userId: session.user.id,
      customerId,
    },
  });

  redirect(`/dashboard/customers/${customerId}`);
}

export async function createCustomerLocation(
  customerId: string,
  formData: FormData
) {
  const session = await requireStaffSession();

  const address = cleanValue(formData.get("address"));
  const city = cleanValue(formData.get("city"));
  const state = cleanValue(formData.get("state"));
  const zip = cleanValue(formData.get("zip"));

  if (!address || !city || !state || !zip) {
    throw new Error("Address, city, state, and ZIP are required.");
  }

  const customer = await prisma.customer.findUnique({
    where: {
      id: customerId,
    },
  });

  if (!customer) {
    throw new Error("Customer not found.");
  }

  const location = await prisma.customerLocation.create({
    data: {
      customerId,
      locationRole: readLocationRole(formData),
      companyName: cleanValue(formData.get("companyName")),
      address,
      address2: cleanValue(formData.get("address2")),
      city,
      state,
      zip,
      country: cleanValue(formData.get("country")) || "US",
      contactName: cleanValue(formData.get("contactName")),
      contactPhone: cleanValue(formData.get("contactPhone")),
      contactEmail: cleanValue(formData.get("contactEmail")),
      ...readLocationDefaults(formData),
    },
  });

  await prisma.activityLog.create({
    data: {
      action: "CREATED",
      message: `${session.user.name} added saved location ${
        location.nickname || location.companyName || location.address
      } to ${customer.name}.`,
      userId: session.user.id,
      customerId,
    },
  });

  redirect(`/dashboard/customers/${customerId}`);
}

export async function updateCustomerLocation(customerId: string, locationId: string, formData: FormData) {
  const session = await requireStaffSession();
  const staff = await prisma.user.findUnique({where:{id:session.user.id},include:{staffPermissions:true}});
  if (!staff?.isActive || staff.userType !== "STAFF" || staff.staffPermissions.some(p => p.key === "MANAGE_CUSTOMERS" && !p.enabled)) {
    throw new Error("Customer location editing is not permitted.");
  }
  const address = cleanValue(formData.get("address"));
  const city = cleanValue(formData.get("city"));
  const state = cleanValue(formData.get("state"));
  const zip = cleanValue(formData.get("zip"));
  const country = cleanValue(formData.get("country")) || "US";
  if (!address || !city || !state || !zip) throw new Error("Address, city, state, and ZIP are required.");
  if (!/^[A-Z]{2}$/.test(country)) throw new Error("Select a valid country.");
  const contactEmail = cleanValue(formData.get("contactEmail"));
  if (contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) throw new Error("Enter a valid contact email.");

  await prisma.$transaction(async tx => {
    const location = await tx.customerLocation.findFirst({where:{id:locationId,customerId},include:{customer:{select:{name:true}}}});
    if (!location) throw new Error("Saved location not found for this customer.");
    const updated = await tx.customerLocation.update({
      where:{id:locationId,customerId},
      data:{
        locationRole:readLocationRole(formData),
        companyName:cleanValue(formData.get("companyName")),
        address,address2:cleanValue(formData.get("address2")),city,state,zip,country,
        contactName:cleanValue(formData.get("contactName")),
        contactPhone:cleanValue(formData.get("contactPhone")),contactEmail,
        ...readLocationDefaults(formData,location.accessorials),
      },
    });
    await tx.activityLog.create({data:{
      action:"UPDATED",
      message:`${session.user.name} updated saved location ${updated.nickname || updated.companyName || updated.address} for ${location.customer.name}.`,
      userId:session.user.id,customerId,
    }});
  });
  const href = `/dashboard/customers/${customerId}/locations`;
  revalidatePath(`/dashboard/customers/${customerId}`);
  revalidatePath(href);
  revalidatePath("/dashboard/quotes/new");
  redirect(href);
}

export async function createCustomerCommodity(
  customerId: string,
  formData: FormData
) {
  const session = await requireStaffSession();

  const description = cleanValue(formData.get("description"));
  const hazmat=readCommodityHazmat(formData);

  if (!description) {
    throw new Error("Commodity description is required.");
  }

  const customer = await prisma.customer.findUnique({
    where: {
      id: customerId,
    },
  });

  if (!customer) {
    throw new Error("Customer not found.");
  }

  await prisma.$transaction(async tx=>{
  const commodity = await tx.commodity.create({
    data: {
      customerId,
      name: description,
      description,
      freightClass: cleanValue(formData.get("freightClass")),
      nmfc: cleanValue(formData.get("nmfc")),
      pieceType: cleanPieceType(formData.get("pieceType")),
      weightLbs: cleanDecimal(formData.get("weightLbs")),
      lengthIn: cleanDecimal(formData.get("lengthIn")),
      widthIn: cleanDecimal(formData.get("widthIn")),
      heightIn: cleanDecimal(formData.get("heightIn")),
    },
  });

  await tx.activityLog.create({
    data: {
      action: "CREATED",
      message: `${session.user.name} added saved commodity ${commodity.name} to ${customer.name}.`,
      userId: session.user.id,
      customerId,
      ...(hazmat!==undefined?{metadata:commodityHazmatMetadata(commodity.id,hazmat)}:{}),
    },
  });
  });

  redirect(`/dashboard/customers/${customerId}`);
}

export async function updateCustomerCommodity(customerId: string, commodityId: string, formData: FormData) {
  const session = await requireStaffSession();
  const staff = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!staff?.isActive || staff.userType !== "STAFF" || staff.staffPermissions.some(p => p.key === "MANAGE_CUSTOMERS" && !p.enabled)) {
    throw new Error("Customer commodity editing is not permitted.");
  }

  const description = cleanValue(formData.get("description"));
  const hazmat=readCommodityHazmat(formData);
  if (!description) throw new Error("Commodity description is required.");
  const pieceType = cleanPieceType(formData.get("pieceType"));
  if (pieceType && !Object.values(PieceType).includes(pieceType)) throw new Error("Select a valid piece type.");
  function dimension(key: string) {
    const value = cleanDecimal(formData.get(key));
    if (value !== null && (!Number.isFinite(Number(value)) || Number(value) < 0)) throw new Error("Weight and dimensions must be nonnegative numbers.");
    return value;
  }
  const data = {
    name: description,
    description,
    freightClass: cleanValue(formData.get("freightClass")),
    nmfc: cleanValue(formData.get("nmfc")),
    pieceType,
    weightLbs: dimension("weightLbs"),
    lengthIn: dimension("lengthIn"),
    widthIn: dimension("widthIn"),
    heightIn: dimension("heightIn"),
  };

  await prisma.$transaction(async tx => {
    const commodity = await tx.commodity.findFirst({ where: { id: commodityId, customerId }, include: { customer: { select: { name: true } } } });
    if (!commodity) throw new Error("Saved commodity not found for this customer.");
    await tx.commodity.update({ where: { id: commodityId, customerId }, data });
    await tx.activityLog.create({ data: {
      action: "UPDATED",
      message: `${session.user.name} updated saved commodity ${description} for ${commodity.customer.name}.`,
      userId: session.user.id,
      customerId,
      ...(hazmat!==undefined?{metadata:commodityHazmatMetadata(commodityId,hazmat)}:{}),
    } });
  });

  const href = `/dashboard/customers/${customerId}/commodities`;
  revalidatePath(href);
  revalidatePath(`/dashboard/customers/${customerId}`);
  revalidatePath("/dashboard/quotes/new");
  revalidatePath("/dashboard/quotes/[id]/edit", "page");
  redirect(href);
}
