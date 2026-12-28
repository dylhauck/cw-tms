import {prisma} from "@/lib/prisma";
import {carrierMetadataWhere,storedCarrierDetails} from "./carrier-profile";
export async function loadCarrierDetails(id:string){
 const log=await prisma.activityLog.findFirst({where:carrierMetadataWhere(id),orderBy:[{createdAt:"desc"},{id:"desc"}],select:{metadata:true}});
 return storedCarrierDetails(log?.metadata);
}
