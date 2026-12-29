import {NextResponse} from "next/server";
import {randomUUID} from "node:crypto";
import {prisma} from "@/lib/prisma";
import {shipmentDocumentActor} from "@/lib/shipment-document-auth";
import {shipmentDocumentType} from "@/lib/shipment-documents";
import {attachmentFileName,isAttachmentType,MAX_ATTACHMENT_BYTES} from "@/lib/attachment-types";
import {revalidatePath} from "next/cache";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const actor=await shipmentDocumentActor();
 if(!actor?.canUpload)return NextResponse.json({error:"Document upload access required."},{status:403});
 const site=request.headers.get("sec-fetch-site");
 if(site&&site!=="same-origin"&&site!=="none")return NextResponse.json({error:"Forbidden."},{status:403});
 if(Number(request.headers.get("content-length")||0)>MAX_ATTACHMENT_BYTES+64*1024)return NextResponse.json({error:"Files must be 3 MB or smaller."},{status:413});
 const {id}=await params;
 const shipment=await prisma.shipment.findUnique({where:{id},select:{id:true,customerId:true,quoteId:true,status:true}});
 if(!shipment)return NextResponse.json({error:"Shipment not found."},{status:404});
 if(shipment.status==="CANCELLED")return NextResponse.json({error:"This shipment cannot be edited."},{status:409});
 let form:FormData;
 try{form=await request.formData();}catch{return NextResponse.json({error:"Invalid upload."},{status:400});}
 const file=form.get("file"),type=form.get("type"),notes=form.get("notes");
 if(!(file instanceof File)||!isAttachmentType(type)||typeof notes!=="string"||notes.trim().length>1000)return NextResponse.json({error:"Choose a file, attachment type and valid notes."},{status:400});
 const fileName=attachmentFileName(file.name);
 if(!fileName)return NextResponse.json({error:"Choose a supported file type."},{status:400});
 if(!file.size||file.size>MAX_ATTACHMENT_BYTES)return NextResponse.json({error:"Files must be nonempty and 3 MB or smaller."},{status:413});
 const documentId=randomUUID();
 try{
  const content=Buffer.from(await file.arrayBuffer()).toString("base64");
  await prisma.$transaction(async tx=>{
   const current=await tx.shipment.findUniqueOrThrow({where:{id,status:{not:"CANCELLED"}},select:{customerId:true}});
   await tx.activityLog.create({data:{action:"CREATED",message:"Shipment attachment content.",userId:actor.id,metadata:{kind:"shipment-attachment-content",shipmentId:id,documentId,content,size:file.size}}});
   await tx.document.create({data:{id:documentId,type:shipmentDocumentType(type),fileName,fileUrl:"/api/shipments/"+encodeURIComponent(id)+"/documents/"+documentId,notes:notes.trim()||null,shipmentId:id,customerId:current.customerId,uploadedById:actor.id}});
   await tx.activityLog.create({data:{action:"DOCUMENT_UPLOADED",message:"Uploaded "+type+" document: "+fileName+(notes.trim()?"\nNotes: "+notes.trim():""),userId:actor.id,shipmentId:id,customerId:current.customerId,metadata:{kind:"shipment-attachment",documentId,type,size:file.size}}});
  });
  revalidatePath("/dashboard");revalidatePath("/dashboard/shipments");revalidatePath("/dashboard/shipments/"+(shipment.quoteId||id));revalidatePath("/dashboard/customers/"+shipment.customerId);
  return NextResponse.json({success:true});
 }catch{return NextResponse.json({error:"Unable to save document. Please retry."},{status:500});}
}
