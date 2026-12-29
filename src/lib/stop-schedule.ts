// Appointment and operational times are local wall-clock values at the stop.
// Keep them separate from UTC timestamps: no timezone or time is guessed.
type FieldType = "date" | "time" | "number" | "text";
type Field = { key: string; label: string; type: FieldType };
export const scheduleFields = {
  pickup: [
    {key:"pickupDate",label:"Pickup Ready Date",type:"date"},
    {key:"pickupReadyTime",label:"Ready Time",type:"time"},
    {key:"pickupCloseDate",label:"Pickup Close Date",type:"date"},
    {key:"pickupCloseTime",label:"Close Time",type:"time"},
    {key:"pickupAppointmentDate",label:"Pickup Appointment Date",type:"date"},
    {key:"pickupAppointmentStartTime",label:"Start Time",type:"time"},
    {key:"pickupAppointmentCloseDate",label:"Appointment Close Date",type:"date"},
    {key:"pickupAppointmentEndTime",label:"End Time",type:"time"},
    {key:"actualPickup",label:"Actual Pickup Date",type:"date"},
    {key:"pickupArrivalTime",label:"Arrival",type:"time"},
    {key:"pickupDepartureDate",label:"Actual Departure Date",type:"date"},
    {key:"pickupDepartureTime",label:"Departure",type:"time"},
    {key:"estimatedTransitDays",label:"Estimated Transit Days",type:"number"},
    {key:"carrierPickupWeight",label:"Carrier Pickup Weight (lb)",type:"number"},
    {key:"carrierPickupPieces",label:"Pieces Picked Up",type:"number"},
  ],
  delivery: [
    {key:"deliveryDate",label:"Delivery Estimated Date",type:"date"},
    {key:"deliveryReadyTime",label:"Ready Time",type:"time"},
    {key:"deliveryCloseDate",label:"Delivery Close Date",type:"date"},
    {key:"deliveryCloseTime",label:"Close Time",type:"time"},
    {key:"deliveryAppointmentDate",label:"Delivery Appointment Date",type:"date"},
    {key:"deliveryAppointmentStartTime",label:"Start Time",type:"time"},
    {key:"deliveryAppointmentCloseDate",label:"Delivery Appointment Close Date",type:"date"},
    {key:"deliveryAppointmentEndTime",label:"End Time",type:"time"},
    {key:"actualDelivery",label:"Proof of Delivery Date",type:"date"},
    {key:"deliveryArrivalTime",label:"Arrival",type:"time"},
    {key:"deliveryDepartureDate",label:"Actual Departure Date",type:"date"},
    {key:"deliveryDepartureTime",label:"Departure",type:"time"},
    {key:"carrierDeliveryWeight",label:"Carrier Delivery Weight (lb)",type:"number"},
    {key:"carrierDeliveryPieces",label:"Pieces Delivered",type:"number"},
    {key:"deliverySignedBy",label:"Signed By",type:"text"},
  ],
} as const satisfies Record<string, readonly Field[]>;

export type ScheduleSide = keyof typeof scheduleFields;
export type ScheduleDetails = Partial<Record<(typeof scheduleFields)[ScheduleSide][number]["key"], string>>;
const allFields = [...scheduleFields.pickup, ...scheduleFields.delivery];

/** Read-only schedule panels show populated values, never empty placeholders. */
export function populatedScheduleFields(side: ScheduleSide, details: ScheduleDetails) {
  return scheduleFields[side].filter(field => {
    const value = details[field.key];
    return typeof value === "string" && value.trim() !== "";
  });
}

export function scheduleWholeNumber(key:string) {
  return key==="estimatedTransitDays"||key==="carrierPickupPieces"||key==="carrierDeliveryPieces";
}

function validValue(field: Field, value: string) {
  if (value === "") return true;
  if (field.type === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const d = new Date(value + "T12:00:00Z");
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === value;
  }
  if (field.type === "time") return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  if (field.type === "number") return /^\d{1,9}(?:\.\d{1,3})?$/.test(value) && (!scheduleWholeNumber(field.key) || /^\d+$/.test(value));
  return value.length <= 150;
}

export function storedSchedule(value: unknown): ScheduleDetails {
  const result: ScheduleDetails = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  const record = value as Record<string,unknown>;
  for (const field of allFields) {
    const v = record[field.key];
    if (typeof v === "string" && validValue(field,v)) result[field.key] = v;
  }
  return result;
}

export function readSchedule(form: FormData, side?: ScheduleSide): ScheduleDetails {
  if (side !== undefined && side !== "pickup" && side !== "delivery") throw new Error("Invalid schedule section.");
  const result: ScheduleDetails = {};
  for (const field of side ? scheduleFields[side] : allFields) {
    const raw = form.get(field.key);
    if (raw === null) continue;
    if (typeof raw !== "string" || !validValue(field,raw.trim())) throw new Error("Invalid " + field.label + ".");
    result[field.key] = raw.trim();
  }
  return result;
}

export function validateSchedule(details: ScheduleDetails) {
  for (const [start,end,startTime,endTime] of [
    ["pickupDate","pickupCloseDate","pickupReadyTime","pickupCloseTime"],
    ["deliveryDate","deliveryCloseDate","deliveryReadyTime","deliveryCloseTime"],
    ["pickupAppointmentDate","pickupAppointmentCloseDate","pickupAppointmentStartTime","pickupAppointmentEndTime"],
    ["deliveryAppointmentDate","deliveryAppointmentCloseDate","deliveryAppointmentStartTime","deliveryAppointmentEndTime"],
    ["actualPickup","pickupDepartureDate","pickupArrivalTime","pickupDepartureTime"],
    ["actualDelivery","deliveryDepartureDate","deliveryArrivalTime","deliveryDepartureTime"],
  ] as const) {
    const a=details[start], b=details[end], at=details[startTime], bt=details[endTime];
    if (a && b && (a>b || (a===b && at && bt && at>bt))) throw new Error("A closing or departure time cannot precede its start.");
  }
  // Compare dates only across different locations; their local clocks may differ.
  if (details.pickupDate && details.deliveryDate && details.pickupDate > details.deliveryDate) throw new Error("Estimated delivery cannot precede pickup.");
  if (details.actualPickup && details.actualDelivery && details.actualPickup > details.actualDelivery) throw new Error("Actual delivery cannot precede pickup.");
}

export function scheduleDateInput(date: Date | null | undefined) {
  if (!date) return "";
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find(p=>p.type===type)?.value || "";
  return [part("year"),part("month"),part("day")].join("-");
}

export function scheduleDate(value: string, previous: Date | null = null) {
  if (value === scheduleDateInput(previous)) return previous;
  return value ? new Date(value + "T12:00:00Z") : null;
}

type LegacyDates = {pickupDate:Date|null;deliveryDate:Date|null;actualPickup:Date|null;actualDelivery:Date|null};
export function shipmentSchedule(record: LegacyDates & {scheduleDetails:unknown}): ScheduleDetails {
  return {...storedSchedule(record.scheduleDetails), pickupDate:scheduleDateInput(record.pickupDate),deliveryDate:scheduleDateInput(record.deliveryDate),actualPickup:scheduleDateInput(record.actualPickup),actualDelivery:scheduleDateInput(record.actualDelivery)};
}
export function shipmentScheduleDates(details: ScheduleDetails, prior: LegacyDates = {pickupDate:null,deliveryDate:null,actualPickup:null,actualDelivery:null}) {
  return {
    pickupDate:scheduleDate(details.pickupDate || "",prior.pickupDate),
    deliveryDate:scheduleDate(details.deliveryDate || "",prior.deliveryDate),
    actualPickup:scheduleDate(details.actualPickup || "",prior.actualPickup),
    actualDelivery:scheduleDate(details.actualDelivery || "",prior.actualDelivery),
  };
}
export function quoteSchedule(value: unknown, rating?: {pickupDate?:string;deliveryDate?:string;transit?:string}): ScheduleDetails {
  const defaults = storedSchedule({pickupDate:rating?.pickupDate,deliveryDate:rating?.deliveryDate});
  const transit = rating?.transit?.match(/^(\d+)\s+days?$/i)?.[1];
  if (transit) defaults.estimatedTransitDays=transit;
  return {...defaults,...storedSchedule(value)};
}

/** List views prioritize scheduled appointments over ready/estimated windows.
 * Keep the local stop time as saved; never fill in an unknown time.
 */
export function stopListSchedule(details:ScheduleDetails,side:ScheduleSide) {
  const appointment=side==="pickup"?details.pickupAppointmentDate:details.deliveryAppointmentDate;
  const date=appointment || (side==="pickup"?details.pickupDate:details.deliveryDate);
  const start=appointment
    ? (side==="pickup"?details.pickupAppointmentStartTime:details.deliveryAppointmentStartTime)
    : (side==="pickup"?details.pickupReadyTime:details.deliveryReadyTime);
  const end=appointment
    ? (side==="pickup"?details.pickupAppointmentEndTime:details.deliveryAppointmentEndTime)
    : (side==="pickup"?details.pickupCloseTime:details.deliveryCloseTime);
  const endDate=appointment
    ? (side==="pickup"?details.pickupAppointmentCloseDate:details.deliveryAppointmentCloseDate)
    : (side==="pickup"?details.pickupCloseDate:details.deliveryCloseDate);
  const formatDate=(value:string)=>value.slice(5,7)+"/"+value.slice(8,10)+"/"+value.slice(0,4);
  const formatTime=(value:string)=>{
    const [hour,minute]=value.split(":").map(Number);
    return (hour%12||12)+":"+String(minute).padStart(2,"0")+(hour<12?" AM":" PM");
  };
  const day=date?formatDate(date):"";
  const endDay=endDate&&endDate!==date?formatDate(endDate):"";
  const close=[endDay,end?formatTime(end):""].filter(Boolean).join(" ");
  const time=start?[formatTime(start),close].filter(Boolean).join(" – "):close?"Until "+close:"";
  return {date:day,time,appointment:!!appointment};
}
