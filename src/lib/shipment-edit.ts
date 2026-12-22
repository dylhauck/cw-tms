import { z } from "zod";
import { ServiceType, PieceType } from "@/generated/prisma/enums";

const optionalText = (max: number) => z.string().trim().max(max).transform(value => value || null);
const count = z.string().trim().refine(value => !value || (/^\d+$/.test(value) && Number(value) <= 2147483647), "Invalid count.").transform(value => value ? Number(value) : null);
const weight = z.string().trim().refine(value => !value || /^\d{1,12}(?:\.\d{1,12})?$/.test(value), "Invalid weight.").transform(value => value || null);
const date = z.string().refine(value => {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + "T12:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === value;
}, "Invalid date.");

const schema = z.object({
  serviceType: z.enum(ServiceType),
  carrierId: optionalText(100),
  assignedToId: optionalText(100),
  pickupDate: date, deliveryDate: date,
  pieces: count, pallets: count, weightLbs: weight,
  pieceType: z.union([z.enum(PieceType), z.literal("")]).transform(value => value || null),
  freightClass: optionalText(30), nmfc: optionalText(50),
  description: optionalText(2000), notes: optionalText(10000),
});

export function readShipmentEdit(form: FormData) {
  const keys = Object.keys(schema.shape);
  const data = schema.parse(Object.fromEntries(keys.map(key => [key, form.get(key)])));
  if (data.pickupDate && data.deliveryDate && data.pickupDate > data.deliveryDate)
    throw new Error("Delivery date cannot be before pickup date.");
  return data;
}

export function shipmentDateInput(date: Date | null) {
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find(p => p.type === type)?.value || "";
  return [part("year"), part("month"), part("day")].join("-");
}

export function updateScheduledDate(value: string, previous: Date | null) {
  if (value === shipmentDateInput(previous)) return previous;
  return value ? new Date(value + "T12:00:00Z") : null;
}
