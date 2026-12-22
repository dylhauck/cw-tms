"use server";

import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readCustomerReferences, readReference, readCarrierReferenceOverrides } from "@/lib/shipment-references";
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

  await prisma.shipment.update({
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
  });

  revalidatePath("/dashboard/shipments");
  revalidatePath(`/dashboard/shipments/${shipment.id}`);
  redirect("/dashboard/shipments?status=cancelled");
}

export async function updateShipmentReferences(shipmentId: string, formData: FormData) {
  const session = await requireStaffSession();
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_SHIPMENTS" && !p.enabled))
    throw new Error("Shipment reference editing is not permitted.");
  const shipment = await prisma.shipment.findUnique({ where: { id: shipmentId }, select: { id: true, customerId: true, status: true } });
  if (!shipment || shipment.status === "CANCELLED") throw new Error("Shipment references cannot be edited.");
  const references = readCustomerReferences(formData);
  const proNumber = readReference(formData, "proNumber");
  await prisma.shipment.update({
    where: { id: shipment.id, status: { not: "CANCELLED" } },
    data: {
      ...references, ...readCarrierReferenceOverrides(formData), proNumber,
      activityLogs: { create: { action: "UPDATED", message: "Updated shipment references.", userId: session.user.id, customerId: shipment.customerId } },
    },
  });
  revalidatePath("/dashboard/shipments");
  revalidatePath("/dashboard/shipments/" + shipment.id);
  // Refresh the server-rendered values in place; the editor closes after saving.
}
