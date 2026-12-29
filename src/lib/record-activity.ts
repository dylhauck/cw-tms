import {prisma} from "@/lib/prisma";

export type RecordActivityEntry={id:string;action:string;message:string;actor:string;occurredAt:string};

export async function loadRecordActivity({shipmentId,quoteId}:{shipmentId?:string|null;quoteId?:string|null}):Promise<RecordActivityEntry[]>{
 const scopes=[...(shipmentId?[{shipmentId}]:[]),...(quoteId?[{quoteId}]:[])];
 if(!scopes.length)return [];
 const logs=await prisma.activityLog.findMany({
  where:{OR:scopes},
  orderBy:[{createdAt:"desc"},{id:"desc"}],
  select:{id:true,action:true,message:true,createdAt:true,user:{select:{firstName:true,lastName:true}}},
 });
 return logs.map(log=>({id:log.id,action:log.action,message:log.message,
  actor:log.user?[log.user.firstName,log.user.lastName].filter(Boolean).join(" ")||"Not recorded":"Not recorded",
  occurredAt:log.createdAt.toISOString()}));
}
