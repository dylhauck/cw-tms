import { prisma } from "@/lib/prisma";
import { chooseCarrier, readReference } from "./shipment-references";

// Exact active matches link to the carrier directory. Unknown or ambiguous
// names stay on this record; they do not create unverified carrier profiles.
export async function readCarrierAssignment(form: FormData, currentId: string | null) {
  if (!form.has("carrierName")) return {};
  const name = readReference(form, "carrierName") || "";
  if (!name) return chooseCarrier("", null, []);
  const current = currentId ? await prisma.carrier.findUnique({ where: { id: currentId }, select: { id: true, name: true } }) : null;
  const matches = await prisma.carrier.findMany({
    where: { isActive: true, name: { equals: name, mode: "insensitive" } },
    select: { id: true, name: true }, take: 2,
  });
  return chooseCarrier(name, current, matches);
}
