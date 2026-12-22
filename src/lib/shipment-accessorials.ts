import type { Accessorial } from "./rating/types";

// Operational accessorials are recorded independently of carrier API support.
// Existing keys are retained so saved ABF rates and shipments remain compatible.
export const shipmentAccessorialCatalog = {
  appointmentPickup: { label: "Appointment", group: "pickup" },
  driverAssistPickup: { label: "Driver Assist", group: "pickup" },
  insidePickup: { label: "Inside", group: "pickup" },
  liftgatePickup: { label: "Liftgate", group: "pickup" },
  limitedAccessPickup: { label: "Limited Access", group: "pickup" },
  notifyPickup: { label: "Notify", group: "pickup" },
  residentialPickup: { label: "Residential", group: "pickup" },

  correctedBol: { label: "Corrected BOL", group: "shipment" },
  detention: { label: "Detention", group: "shipment" },
  freezeProtection: { label: "Freeze Protection", group: "shipment" },
  hazmat: { label: "Hazardous Materials", group: "shipment" },
  layover: { label: "Layover", group: "shipment" },
  lumper: { label: "Lumper", group: "shipment" },
  reconsignment: { label: "Reconsignment", group: "shipment" },
  redelivery: { label: "Redelivery", group: "shipment" },
  sortAndSeg: { label: "Sort and Seg", group: "shipment" },
  storage: { label: "Storage", group: "shipment" },
  tonu: { label: "TONU", group: "shipment" },
  weightAndInspection: { label: "Weight and Inspection", group: "shipment" },

  appointmentDelivery: { label: "Appointment", group: "delivery" },
  driverAssistDelivery: { label: "Driver Assist", group: "delivery" },
  insideDelivery: { label: "Inside", group: "delivery" },
  liftgateDelivery: { label: "Liftgate", group: "delivery" },
  limitedAccessDelivery: { label: "Limited Access", group: "delivery" },
  arrivalNotification: { label: "Notify", group: "delivery" },
  residentialDelivery: { label: "Residential", group: "delivery" },
} as const satisfies Record<Accessorial | string, { label: string; group: "pickup" | "shipment" | "delivery" }> & Record<Accessorial, { label: string; group: "pickup" | "shipment" | "delivery" }>;

export type ShipmentAccessorial = keyof typeof shipmentAccessorialCatalog;
export function isShipmentAccessorial(key: unknown): key is ShipmentAccessorial {
  return typeof key === "string" && Object.hasOwn(shipmentAccessorialCatalog, key);
}

const keys = Object.keys(shipmentAccessorialCatalog) as ShipmentAccessorial[];
export function shipmentAccessorialGroups(selected?: readonly ShipmentAccessorial[]) {
  const groups = [
    { title: "Pickup Accessorials", group: "pickup" },
    { title: "Shipment Accessorials", group: "shipment" },
    { title: "Delivery Accessorials", group: "delivery" },
  ] as const;
  return groups.map(({ title, group }) => ({
    title,
    keys: keys.filter(key => shipmentAccessorialCatalog[key].group === group && (selected === undefined || selected.includes(key)))
      .sort((a,b) => shipmentAccessorialCatalog[a].label.localeCompare(shipmentAccessorialCatalog[b].label, "en")),
  }));
}
