import {prisma} from "@/lib/prisma";
import {storedCommodityHazmat,type CatalogCommodity} from "./commodity-hazmat";

export async function savedCommodityCatalog(customerIds:string[]):Promise<CatalogCommodity[]> {
 if(!customerIds.length)return [];
 const [items,logs]=await Promise.all([
  prisma.commodity.findMany({where:{customerId:{in:customerIds},isActive:true},orderBy:[{name:"asc"},{id:"asc"}]}),
  prisma.activityLog.findMany({where:{customerId:{in:customerIds},quoteId:null,shipmentId:null,metadata:{path:["kind"],equals:"commodity-hazmat"}},orderBy:[{createdAt:"desc"},{id:"desc"}],select:{customerId:true,metadata:true}}),
 ]);
 const latest=new Map<string,ReturnType<typeof storedCommodityHazmat>>();
 for(const log of logs){
  const metadata=log.metadata;
  if(!metadata||typeof metadata!=="object"||Array.isArray(metadata)||typeof metadata.commodityId!=="string")continue;
  const key=log.customerId+":"+metadata.commodityId;
  if(!latest.has(key))latest.set(key,storedCommodityHazmat(metadata));
 }
 return items.map(item=>({id:item.id,customerId:item.customerId,name:item.name,description:item.description,freightClass:item.freightClass,nmfc:item.nmfc,pieceType:item.pieceType,weightLbs:item.weightLbs?.toString()??null,lengthIn:item.lengthIn?.toString()??null,widthIn:item.widthIn?.toString()??null,heightIn:item.heightIn?.toString()??null,hazmat:latest.get(item.customerId+":"+item.id)??null}));
}
