import ShipmentResultsTable, { type ShipmentResultRow } from "@/components/operations/ShipmentResultsTable";

import { prisma } from "@/lib/prisma";
import { carrierDisplayName } from "@/lib/shipment-references";
import { quoteSchedule, shipmentSchedule, stopListSchedule, type ScheduleSide, type ScheduleDetails } from "@/lib/stop-schedule";
import { savedRatingSchema } from "@/lib/rating/types";
import { shipmentMode, shipmentTypeOptions } from "@/lib/shipment-modes";
import RecordSearchFilters from "@/components/operations/RecordSearchFilters";
import { buildRecordFilterOptions, matchesRecordFilters, recordFilterHref, type SearchFilters } from "@/lib/record-search-filters";
import { recordSearchDirectory } from "@/lib/record-search-directory";
import { selectedSearchStatuses, shipmentStatusOptions, type StatusQuery } from "@/lib/search-statuses";
import { ShipmentStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { matchesOperationQueue, operationQueue, operationsToday } from "@/lib/operations-queues";

const stageFilters: Record<string, { label: string; where: Prisma.ShipmentWhereInput }> = {
  open: { label: "Active Shipments", where: { status: { in: [ShipmentStatus.BOOKED, ShipmentStatus.DISPATCHED, ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT, ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.DELIVERED] } } },
  booked: { label: "Booked Shipments", where: { status: ShipmentStatus.BOOKED } },
  dispatched: { label: "Dispatched Shipments", where: { status: ShipmentStatus.DISPATCHED } },
  "in-transit": { label: "In Transit Shipments", where: { status: { in: [ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT] } } },
  "out-for-delivery": { label: "Out for Delivery", where: { status: ShipmentStatus.OUT_FOR_DELIVERY } },
  delivered: { label: "Delivered Shipments", where: { status: ShipmentStatus.DELIVERED } },
  completed: { label: "Completed Shipments", where: { status: { notIn: [ShipmentStatus.BOOKED, ShipmentStatus.DISPATCHED, ShipmentStatus.PICKED_UP, ShipmentStatus.IN_TRANSIT, ShipmentStatus.OUT_FOR_DELIVERY, ShipmentStatus.DELIVERED, ShipmentStatus.CANCELLED] } } },
  "billing-candidates": { label: "Ready for Billing — Candidates", where: { status: ShipmentStatus.DELIVERED, buyRate: { not: null }, sellRate: { not: null } } },
};

const money = (value: unknown) => value == null ? "—" : Number(value).toLocaleString("en-US", { style: "currency", currency: "USD" });
const quantity = (value: unknown) => value == null ? "—" : Number(value).toLocaleString("en-US",{maximumFractionDigits:3});
function scheduleCell(schedule:ScheduleDetails,side:ScheduleSide) {
  const stop=stopListSchedule(schedule,side);
  const date=side==="pickup"?(schedule.pickupAppointmentDate||schedule.pickupDate):(schedule.deliveryAppointmentDate||schedule.deliveryDate);
  const time=side==="pickup"?(schedule.pickupAppointmentDate?schedule.pickupAppointmentStartTime:schedule.pickupReadyTime):(schedule.deliveryAppointmentDate?schedule.deliveryAppointmentStartTime:schedule.deliveryReadyTime);
  return {text:stop.date?stop.date+(stop.appointment?" · Appt":""):"—",detail:stop.time,sort:date?date+"T"+(time||""):null};
}
function lastOpsCell(log:{createdAt:Date;message:string}|undefined,event?:{createdAt:Date;description:string|null}) {
  const latest=event&&(!log||event.createdAt>log.createdAt)?{date:event.createdAt,message:event.description}:log?{date:log.createdAt,message:log.message}:null;
  return latest?{text:latest.date.toLocaleDateString("en-US",{timeZone:"America/Chicago"}),detail:latest.date.toLocaleTimeString("en-US",{timeZone:"America/Chicago",hour:"numeric",minute:"2-digit"})+" CT",title:latest.message||undefined,sort:latest.date.getTime()}:{text:"—",sort:null};
}
const textCell=(value:string|null|undefined)=>({text:value||"—",sort:value||null});
const numberCell=(value:unknown,format:(v:unknown)=>string)=>({text:format(value),sort:value==null?null:Number(value)});
const statusLabels: Record<string, string> = {
  BOOKED: "Booked", DISPATCHED: "Dispatched", PICKED_UP: "In Transit",
  IN_TRANSIT: "In Transit", OUT_FOR_DELIVERY: "Out for Delivery",
  DELIVERED: "Delivered", COMPLETED: "Completed", CANCELLED: "Cancelled", LOST: "Lost",
};
export default async function ShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<SearchFilters & StatusQuery & { status?: string; stage?: string; queue?: string }>;
}) {
  const params = await searchParams;
  const priorQueue = operationQueue(params.queue);
  const priorStage = priorQueue?.stage ?? params.stage;
  const priorChoice = priorStage === "open" ? "active" : priorStage || params.status || "active";
  const selectedStatuses = selectedSearchStatuses(params,priorChoice,shipmentStatusOptions);
  const multiple = selectedStatuses.length > 1;
  const choice = selectedStatuses[0];
  const changed = multiple || choice !== priorChoice;
  const statusFilter = multiple ? "all" : changed ? (["all","active","cancelled","lost"].includes(choice)?choice:"active") : params.status || "active";
  const selected = shipmentMode(params.mode);
  const queue = changed ? undefined : priorQueue;
  const stageKey = multiple ? undefined : changed ? (Object.hasOwn(stageFilters,choice)?choice:undefined) : priorStage;
  const stage = stageKey && Object.hasOwn(stageFilters, stageKey) ? stageFilters[stageKey] : undefined;
  const statusWhere = (value:string):Prisma.ShipmentWhereInput => value==="lost"?{id:{in:[]}}:value==="all"?{}:value==="cancelled"?{status:ShipmentStatus.CANCELLED}:value==="active"?stageFilters.open.where:stageFilters[value]?.where??{};
  const combinedWhere:Prisma.ShipmentWhereInput = multiple ? {OR:selectedStatuses.map(statusWhere)} : stage?.where??statusWhere(statusFilter);

  // Lost records live in Quote, not Shipment. Keep dashboard queues shipment-only.
  const includeLost = !queue && !stage && (selectedStatuses.includes("all") || selectedStatuses.includes("lost"));
  const [booked,directory,lostQuotes] = await Promise.all([prisma.shipment.findMany({
    where: {
      ...combinedWhere,
      ...(selected ? { serviceType: { in: selected.services } } : {}),
    },
    orderBy: {
      createdAt: "desc",
    },
    include: {
      customer: true,
      carrier: true,
      assignedTo: true,
      createdBy: {select:{firstName:true,lastName:true}},
      activityLogs:{where:{action:{in:["CREATED","UPDATED","ASSIGNED","STATUS_CHANGED","API_DISPATCHED","API_TRACKING_UPDATED","API_ALERT_RECEIVED"]}},orderBy:{createdAt:"desc"},take:1,select:{createdAt:true,message:true}},
      trackingEvents:{orderBy:{createdAt:"desc"},take:1,select:{createdAt:true,description:true}},
      quote: true,
      documents: { where: { type: "POD" }, select: { id: true }, take: 1 },
    },
  }),recordSearchDirectory(),includeLost?prisma.quote.findMany({
    where: {status:"LOST",shipment:{is:null},...(selected?{serviceType:{in:selected.services}}:{})},
    include: {customer:true,carrier:true,assignedTo:true,createdBy:{select:{firstName:true,lastName:true}},activityLogs:{where:{action:{in:["CREATED","UPDATED","ASSIGNED","STATUS_CHANGED","API_DISPATCHED","API_TRACKING_UPDATED","API_ALERT_RECEIVED"]}},orderBy:{createdAt:"desc"},take:1,select:{createdAt:true,message:true}}},
    orderBy:{createdAt:"desc"},
  }):Promise.resolve([])]);

  const today = operationsToday();
  const filterOptions = buildRecordFilterOptions([...booked,...lostQuotes],directory,params);
  const shipments = [
    ...booked.filter(record => (!queue || matchesOperationQueue(queue,record,today)) && matchesRecordFilters(record,params,record,today)).map(record => ({ ...record, recordId: record.quoteId || record.id, isLost:false, lastOps:lastOpsCell(record.activityLogs[0],record.trackingEvents[0]), listSchedule:shipmentSchedule(record) })),
    ...lostQuotes.filter(record=>matchesRecordFilters(record,params,undefined,today)).map(record=>{
      const parsed=savedRatingSchema.safeParse(record.carrierRateDetails);
      const rating=parsed.success?parsed.data:null;
      return {...record,shipmentNumber:record.quoteNumber,recordId:record.id,isLost:true,proNumber:null,lastOps:lastOpsCell(record.activityLogs[0]),listSchedule:quoteSchedule(record.scheduleDetails,{pickupDate:rating?.input.pickupDate,deliveryDate:rating?.rate.deliveryDate})};
    }),
  ].sort((a,b)=>b.createdAt.getTime()-a.createdAt.getTime());
  const rows:ShipmentResultRow[]=shipments.map(shipment=>({
    id:(shipment.isLost?"quote:":"shipment:")+shipment.id,
    href:"/dashboard/shipments/"+shipment.recordId,
    isLost:shipment.isLost,
    cells:[
      textCell(shipment.serviceType.replaceAll("_"," ")),
      textCell(shipment.shipmentNumber),
      textCell(shipment.createdBy?[shipment.createdBy.firstName,shipment.createdBy.lastName].filter(Boolean).join(" "):null),
      textCell(shipment.customer.name),
      scheduleCell(shipment.listSchedule,"pickup"),
      scheduleCell(shipment.listSchedule,"delivery"),
      textCell(shipment.originCity),textCell(shipment.originState),
      textCell(shipment.destinationCity),textCell(shipment.destinationState),
      textCell(carrierDisplayName(shipment)),textCell(shipment.proNumber),
      textCell(statusLabels[shipment.status]||shipment.status.replaceAll("_"," ")),
      shipment.lastOps,
      numberCell(shipment.pallets,quantity),numberCell(shipment.weightLbs,quantity),
      numberCell(shipment.buyRate,money),numberCell(shipment.sellRate,money),
      numberCell(shipment.buyRate==null||shipment.sellRate==null?null:Number(shipment.sellRate)-Number(shipment.buyRate),money),
    ],
  }));

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">
          {selected ? selected.label + " Shipment Search" : "Shipment Management"}
        </h1>

        <p className="mt-3 text-lg text-[#5F6B66]">
          Manage booked freight, shipment status, carrier details, and delivery activity.
        </p>
      </div>

      {stageKey === "billing-candidates" && <p className="mb-4 text-sm text-[#5F6B66]">Delivered shipments with buy and sell rates recorded. Billing and invoice completion still require verification.</p>}
      {selected && selected.services.length === 0 && <p className="mb-4 text-sm text-[#5F6B66]">This shipment type is not yet configured.</p>}
      <RecordSearchFilters key={recordFilterHref("/dashboard/shipments",params,{status:statusFilter,stage:stageKey??"",queue:queue?.key??""})+"|"+selectedStatuses.join(",")} pathname="/dashboard/shipments" filters={params} base={{status:statusFilter,stage:stageKey??"",queue:queue?.key??""}} modes={shipmentTypeOptions} options={filterOptions} selectedStatuses={selectedStatuses}/>

      <div className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#D8DCD8] px-6 py-5">
          <h2 className="text-xl font-bold text-[#111111]">
            {multiple ? "Filtered Shipments" : queue ? queue.label : stage ? stage.label : statusFilter === "cancelled"
              ? "Cancelled Shipments"
              : statusFilter === "lost"
              ? "Lost Shipments"
              : statusFilter === "all"
              ? "All Shipments"
              : "Active Shipments"}
          </h2>

          <p className="text-sm font-semibold text-[#5F6B66]">
            {shipments.length} total
          </p>
        </div>

        <ShipmentResultsTable key={recordFilterHref("/dashboard/shipments",params,{status:statusFilter,stage:stageKey??"",queue:queue?.key??""})+"|"+selectedStatuses.join(",")} rows={rows}/>
        {!shipments.length && <p className="p-8 text-center text-[#5F6B66]">No shipments match this filter.</p>}
      </div>
    </div>
  );
}