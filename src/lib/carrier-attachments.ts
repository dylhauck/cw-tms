import {prisma} from "@/lib/prisma";
import {z} from "zod";
import type {Prisma} from "@/generated/prisma/client";
import {attachmentTypes,attachmentFileName,MAX_ATTACHMENT_BYTES} from "./attachment-types";
const metadataSchema=z.object({kind:z.literal("carrier-attachment"),carrierId:z.string(),fileId:z.string(),fileName:z.string(),type:z.enum(attachmentTypes),notes:z.string(),size:z.number().int().positive().max(MAX_ATTACHMENT_BYTES)});
export type CarrierAttachment=z.infer<typeof metadataSchema>;
export function attachmentWhere(carrierId:string,kind:"carrier-attachment"|"carrier-attachment-content"="carrier-attachment"):Prisma.ActivityLogWhereInput{
 return {customerId:null,quoteId:null,shipmentId:null,AND:[{metadata:{path:["kind"],equals:kind}},{metadata:{path:["carrierId"],equals:carrierId}}]};
}
export async function carrierAttachments(carrierId:string){
 const logs=await prisma.activityLog.findMany({where:attachmentWhere(carrierId),orderBy:[{createdAt:"desc"},{id:"desc"}],select:{id:true,metadata:true,createdAt:true}});
 return logs.flatMap(log=>{const parsed=metadataSchema.safeParse(log.metadata);return parsed.success?[{...parsed.data,id:log.id,createdAt:log.createdAt}]:[];});
}
export async function carrierAttachment(carrierId:string,documentId:string){
 const log=await prisma.activityLog.findFirst({where:{id:documentId,...attachmentWhere(carrierId)},select:{metadata:true}});
 const parsed=metadataSchema.safeParse(log?.metadata);
 if(!parsed.success||parsed.data.carrierId!==carrierId||!attachmentFileName(parsed.data.fileName))return null;
 const file=await prisma.activityLog.findFirst({where:{id:parsed.data.fileId,...attachmentWhere(carrierId,"carrier-attachment-content")},select:{metadata:true}});
 const metadata=file?.metadata;
 if(!metadata||typeof metadata!=="object"||Array.isArray(metadata)||typeof metadata.content!=="string")return null;
 const bytes=Buffer.from(metadata.content,"base64");
 if(bytes.length!==parsed.data.size)return null;
 return {fileName:parsed.data.fileName,bytes};
}
