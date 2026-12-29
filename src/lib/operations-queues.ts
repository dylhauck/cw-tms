import {assignmentIds} from "./record-assignments";
import { scheduleDateInput, shipmentSchedule, type ScheduleDetails } from "./stop-schedule";
import { carrierDisplayName } from "./shipment-references";

export const operationFlags = {
  appointmentRequested: "Appt Requested",
  pickupSecondAttempt: "Rescheduled Second Attempt",
  pickupThirdAttempt: "Rescheduled Third Attempt",
  guaranteed: "Guaranteed",
  delayed: "Shipment Delayed",
  refused: "Delivery Refused",
  volume: "Volume",
  osd: "Over, Short or Damaged",
} as const;
export type OperationFlag = keyof typeof operationFlags;
export const operationFlagKeys = Object.keys(operationFlags) as OperationFlag[];
function isFlag(value: unknown): value is OperationFlag {
  return typeof value === "string" && Object.hasOwn(operationFlags, value);
}
export function storedOperationFlags(value: unknown): OperationFlag[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  const flags = (value as Record<string, unknown>).operationsFlags;
  return Array.isArray(flags) ? [...new Set(flags.filter(isFlag))] : [];
}
export function readOperationFlags(form: FormData, previous: unknown): OperationFlag[] {
  if (!form.has("operationsFlagsPresent")) return storedOperationFlags(previous);
  const flags = form.getAll("operationFlag").filter(value => value !== "none");
  if (!flags.every(isFlag)) throw new Error("Invalid operation flag.");
  if (flags.includes("pickupSecondAttempt") && flags.includes("pickupThirdAttempt")) throw new Error("Select only one pickup attempt.");
  return [...new Set(flags)];
}
export function withOperationFlags(schedule: ScheduleDetails, flags: OperationFlag[]) {
  return { ...schedule, operationsFlags: flags };
}

export const queueStageStatuses: Record<string, readonly string[]> = {
  open: ["BOOKED", "DISPATCHED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"],
  booked: ["BOOKED"],
  dispatched: ["DISPATCHED"],
  "in-transit": ["PICKED_UP", "IN_TRANSIT"],
  "out-for-delivery": ["OUT_FOR_DELIVERY"],
  delivered: ["DELIVERED"],
};
type QueueShipment = {
  status: string;
  assignedToId: string | null;
  carrierNameOverride: string | null;
  carrier: { name: string } | null;
  proNumber: string | null;
  weightLbs: unknown;
  pickupDate: Date | null;
  deliveryDate: Date | null;
  actualPickup: Date | null;
  actualDelivery: Date | null;
  scheduleDetails: unknown;
  documents: readonly { id: string }[];
};
type QueueTone = "normal" | "alert";
type QueueContext = { shipment: QueueShipment; schedule: ScheduleDetails; flags: OperationFlag[]; today: string };
type OperationQueue = { key: string; label: string; stage: string; tone: QueueTone; match: (context: QueueContext) => boolean };
const has = (flag: OperationFlag) => ({flags}: QueueContext) => flags.includes(flag);
const pickup = (schedule: ScheduleDetails) => schedule.pickupAppointmentDate || schedule.pickupDate;
const delivery = (schedule: ScheduleDetails) => schedule.deliveryAppointmentDate || schedule.deliveryDate;
const weightDiffers = ({ shipment, schedule }: QueueContext) => {
  if (shipment.weightLbs == null || !schedule.carrierPickupWeight) return false;
  const declared = Number(shipment.weightLbs), carrier = Number(schedule.carrierPickupWeight);
  return Number.isFinite(declared) && Number.isFinite(carrier) && declared !== carrier;
};
const baseOperationQueues: readonly OperationQueue[] = [
  {key:"assigned",label:"Assigned Shipments",stage:"open",tone:"normal",match:({shipment})=>assignmentIds(shipment).length>0},
  {key:"unassigned",label:"Unassigned Shipments",stage:"open",tone:"alert",match:({shipment})=>assignmentIds(shipment).length===0},
  {key:"no-carrier",label:"No Carrier",stage:"booked",tone:"alert",match:({shipment})=>!carrierDisplayName(shipment).trim()},
  {key:"appointment-requested",label:"Appt Requested",stage:"booked",tone:"normal",match:has("appointmentRequested")},
  {key:"pickup-today",label:"Pickup Today",stage:"dispatched",tone:"normal",match:({schedule,today})=>pickup(schedule)===today&&!schedule.actualPickup},
  {key:"pickup-past",label:"Pickup Date Passed",stage:"dispatched",tone:"alert",match:({schedule,today})=>(pickup(schedule) || today)<today&&!schedule.actualPickup},
  {key:"pickup-second",label:"Rescheduled Second Attempt",stage:"dispatched",tone:"alert",match:has("pickupSecondAttempt")},
  {key:"pickup-third",label:"Rescheduled Third Attempt",stage:"dispatched",tone:"alert",match:has("pickupThirdAttempt")},
  {key:"pickup-guaranteed",label:"Guaranteed",stage:"dispatched",tone:"normal",match:has("guaranteed")},
  {key:"no-pro",label:"No PRO Number",stage:"in-transit",tone:"alert",match:({shipment})=>!shipment.proNumber?.trim()},
  {key:"weight-different",label:"Carrier Weight Difference",stage:"in-transit",tone:"alert",match:weightDiffers},
  {key:"delayed",label:"Shipment Delayed",stage:"in-transit",tone:"alert",match:has("delayed")},
  {key:"delivery-today",label:"Delivery Today",stage:"in-transit",tone:"normal",match:({schedule,today})=>delivery(schedule)===today&&!schedule.actualDelivery},
  {key:"delivery-past",label:"Delivery Date Passed",stage:"in-transit",tone:"alert",match:({schedule,today})=>(delivery(schedule) || today)<today&&!schedule.actualDelivery},
  {key:"refused",label:"Delivery Refused",stage:"in-transit",tone:"alert",match:has("refused")},
  {key:"delivery-guaranteed",label:"Guaranteed",stage:"in-transit",tone:"normal",match:has("guaranteed")},
  {key:"volume",label:"Volume",stage:"in-transit",tone:"normal",match:has("volume")},
  {key:"no-pod",label:"No POD",stage:"delivered",tone:"alert",match:({shipment})=>shipment.documents.length===0},
  {key:"osd",label:"Over, Short or Damaged",stage:"delivered",tone:"alert",match:has("osd")},
];
// Reuse the same checks, but keep each lifecycle queue scoped to its own stage.
export const outForDeliveryQueueKeys = ["weight-different","no-pro","delayed","delivery-today","delivery-past","refused","delivery-guaranteed","volume"] as const;
export function outForDeliveryQueueKey(key:string):string|null {
  return outForDeliveryQueueKeys.some(value=>value===key) ? "ofd-"+key : null;
}
const outForDeliveryQueues: OperationQueue[] = outForDeliveryQueueKeys.map(key=>{
  const queue=baseOperationQueues.find(item=>item.key===key)!;
  return {...queue,key:"ofd-"+key,stage:"out-for-delivery"};
});
export const operationQueues: readonly OperationQueue[] = [...baseOperationQueues,...outForDeliveryQueues];
export function operationQueue(key: unknown) {
  return typeof key === "string" ? operationQueues.find(queue => queue.key === key) : undefined;
}
export function operationsToday(now = new Date()) {
  return scheduleDateInput(now);
}
export function matchesOperationQueue(queue: OperationQueue, shipment: QueueShipment, today: string) {
  if (!queueStageStatuses[queue.stage]?.includes(shipment.status)) return false;
  return queue.match({ shipment, schedule: shipmentSchedule(shipment), flags: storedOperationFlags(shipment.scheduleDetails), today });
}
