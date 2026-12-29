import {prisma} from "@/lib/prisma";
import {isAttachmentType,MAX_ATTACHMENT_BYTES,attachmentFileName} from "./attachment-types";
import type {DocumentType} from "@/generated/prisma/enums";
export function shipmentDocumentType(type:string):DocumentType{
 if(type==="BOL")return "BOL";
 if(type==="POD")return "POD";
 if(type==="Invoice"||type==="Carrier Bill"||type==="Commercial Invoice")return "INVOICE";
 if(type==="Carrier Confirmation")return "RATE_CONFIRMATION";
 return "OTHER";
}
export async function loadShipmentDocuments(id:string){
 const [docs,logs]=await Promise.all([
  prisma.document.findMany({where:{shipmentId:id},select:{id:true,type:true,fileName:true,fileUrl:true,notes:true,createdAt:true,uploadedBy:{select:{firstName:true,lastName:true}}},orderBy:{createdAt:"desc"}}),
  prisma.activityLog.findMany({where:{shipmentId:id,action:"DOCUMENT_UPLOADED",metadata:{path:["kind"],equals:"shipment-attachment"}},select:{metadata:true}}),
 ]);
 const labels=new Map<string,{type:string;size:number}>();
 for(const {metadata:m} of logs)if(m&&typeof m==="object"&&!Array.isArray(m)&&typeof m.documentId==="string"&&isAttachmentType(m.type)&&typeof m.size==="number")labels.set(m.documentId,{type:m.type,size:m.size});
 return docs.map(doc=>{
  const meta=labels.get(doc.id),ownUrl="/api/shipments/"+encodeURIComponent(id)+"/documents/"+encodeURIComponent(doc.id);
  const safeUrl=doc.fileUrl===ownUrl?ownUrl:/^https?:\/\//i.test(doc.fileUrl)?doc.fileUrl:"";
  return {id:doc.id,type:meta?.type??doc.type.replaceAll("_"," "),fileName:doc.fileName,href:safeUrl,notes:doc.notes??"",size:meta?.size??null,uploadedAt:doc.createdAt.toISOString(),uploadedBy:doc.uploadedBy?[doc.uploadedBy.firstName,doc.uploadedBy.lastName].join(" "):"Not recorded"};
 });
}
export async function shipmentAttachment(id:string,documentId:string){
 const doc=await prisma.document.findFirst({where:{id:documentId,shipmentId:id},select:{fileName:true}});
 if(!doc||!attachmentFileName(doc.fileName))return null;
 const body=await prisma.activityLog.findFirst({where:{customerId:null,quoteId:null,shipmentId:null,AND:[{metadata:{path:["kind"],equals:"shipment-attachment-content"}},{metadata:{path:["shipmentId"],equals:id}},{metadata:{path:["documentId"],equals:documentId}}]},select:{metadata:true}});
 const m=body?.metadata;
 if(!m||typeof m!=="object"||Array.isArray(m)||typeof m.content!=="string"||typeof m.size!=="number")return null;
 const bytes=Buffer.from(m.content,"base64");
 if(!bytes.length||bytes.length!==m.size||bytes.length>MAX_ATTACHMENT_BYTES)return null;
 return {fileName:doc.fileName,bytes};
}
