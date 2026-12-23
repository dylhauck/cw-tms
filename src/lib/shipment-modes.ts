import { ServiceType } from "@/generated/prisma/enums";

export const shipmentModes: Record<string, { label: string; services: ServiceType[] }> = {
  ltl: { label: "LTL", services: [ServiceType.LTL] },
  truckload: { label: "Truckload", services: [ServiceType.FULL_TRUCKLOAD] },
  drayage: { label: "Drayage", services: [] },
  domestic: { label: "Domestic Freight", services: [] },
  parcel: { label: "Parcel", services: [ServiceType.PARCEL] },
  intermodal: { label: "Intermodal", services: [ServiceType.INTERMODAL] },
  cartage: { label: "Cartage", services: [ServiceType.CARTAGE] },
  air: { label: "Air", services: [ServiceType.AIR] },
  ocean: { label: "Ocean", services: [ServiceType.OCEAN] },
  international: { label: "International", services: [ServiceType.AIR, ServiceType.OCEAN] },
  expedited: { label: "Expedited", services: [ServiceType.EXPEDITED] },
  warehousing: { label: "Warehousing", services: [ServiceType.WAREHOUSING] },
};

export function shipmentMode(value: unknown) {
  return typeof value === "string" && Object.hasOwn(shipmentModes, value) ? shipmentModes[value] : undefined;
}

export const shipmentTypeOptions = ["ltl", "truckload", "intermodal", "parcel", "cartage", "drayage", "domestic", "international", "air", "ocean", "expedited", "warehousing"].map(value => ({ value, label: shipmentModes[value].label }));
