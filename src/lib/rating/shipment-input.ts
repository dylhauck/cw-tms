import { accessorials, ratingInputSchema, savedRatingSchema } from "./types";
import { shipmentSchedule } from "../stop-schedule";
import { storedAccessorials } from "../shipment-edit";

type Freight = {pallets:unknown;weightLbs:unknown;lengthIn:unknown;widthIn:unknown;heightIn:unknown;freightClass:unknown;description:unknown;nmfc:unknown};
type Shipment = Freight & Parameters<typeof shipmentSchedule>[0] & {
  customerId:string;serviceType:string;freightItems:unknown;accessorials:unknown;
  originCity:string|null;originState:string|null;originZip:string|null;originCountry:string|null;originName:string|null;originAddress:string|null;originAddress2:string|null;
  destinationCity:string|null;destinationState:string|null;destinationZip:string|null;destinationCountry:string|null;destinationName:string|null;destinationAddress:string|null;destinationAddress2:string|null;
  quote?:{carrierRateDetails:unknown}|null;
};
export function shipmentRatingInput(shipment:Shipment) {
  if(shipment.serviceType!=="LTL")return {error:"Live rating currently supports LTL only."} as const;
  const rows=Array.isArray(shipment.freightItems)&&shipment.freightItems.length?shipment.freightItems as Freight[]:[shipment];
  const first=rows[0];
  if(!first||rows.some(row=>!row||typeof row!=="object"))return {error:"Invalid shipment freight items."} as const;
  const same=(row:Freight)=>["lengthIn","widthIn","heightIn","freightClass","description","nmfc"].every(key=>String(row[key as keyof Freight]??"")===String(first[key as keyof Freight]??""));
  if(!rows.every(same))return {error:"The current LTL rating adapter supports one commodity, freight class and identical pallet dimensions only. Multi-commodity freight requires manual quoting."} as const;
  if(rows.some(row=>!Number.isInteger(Number(row.pallets))||Number(row.pallets)<=0||!Number.isFinite(Number(row.weightLbs))||Number(row.weightLbs)<=0))return {error:"Every freight item requires a positive handling-unit count and total weight."} as const;
  const saved=savedRatingSchema.safeParse(shipment.quote?.carrierRateDetails);
  const selected=storedAccessorials(shipment.accessorials)??(saved.success?saved.data.input.accessorials:[]);
  if(selected.some(key=>!Object.hasOwn(accessorials,key)))return {error:"One or more selected accessorials are not supported by the current rating adapter. Use manual quoting."} as const;
  const schedule=shipmentSchedule(shipment);
  return {parsed:ratingInputSchema.safeParse({
    customerId:shipment.customerId,serviceType:shipment.serviceType,
    origin:{city:shipment.originCity??"",state:shipment.originState??"",zip:shipment.originZip??"",country:shipment.originCountry??"",name:shipment.originName??"",address:[shipment.originAddress,shipment.originAddress2].filter(Boolean).join(" ")},
    destination:{city:shipment.destinationCity??"",state:shipment.destinationState??"",zip:shipment.destinationZip??"",country:shipment.destinationCountry??"",name:shipment.destinationName??"",address:[shipment.destinationAddress,shipment.destinationAddress2].filter(Boolean).join(" ")},
    pickupDate:schedule.pickupAppointmentDate||schedule.pickupDate||"",
    pallets:rows.reduce((sum,row)=>sum+Number(row.pallets),0),weightLbs:rows.reduce((sum,row)=>sum+Number(row.weightLbs),0),
    lengthIn:Number(first.lengthIn),widthIn:Number(first.widthIn),heightIn:Number(first.heightIn),freightClass:String(first.freightClass??""),description:String(first.description??""),nmfc:String(first.nmfc??""),accessorials:selected,
  })} as const;
}
