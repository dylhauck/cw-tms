import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {carrierActor} from "@/lib/carrier-auth";
import {attachmentFileName,isAttachmentType,MAX_ATTACHMENT_BYTES} from "@/lib/attachment-types";
import {revalidatePath} from "next/cache";
export const runtime="nodejs";
export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
 const actor=await carrierActor();
 if(!actor?.canUploadDocuments)return NextResponse.json({error:"Document upload access required."},{status:403});
 const site=request.headers.get("sec-fetch-site");
 if(site&&site!=="same-origin"&&site!=="none")return NextResponse.json({error:"Forbidden."},{status:403});
 if(Number(request.headers.get("content-length")||0)>MAX_ATTACHMENT_BYTES+64*1024)return NextResponse.json({error:"Files must be 3 MB or smaller."},{status:413});
 const {id}=await params;
 if(!await prisma.carrier.findUnique({where:{id},select:{id:true}}))return NextResponse.json({error:"Carrier not found."},{status:404});
 let form:FormData;
 try{form=await request.formData();}catch{return NextResponse.json({error:"Invalid upload."},{status:400});}
 const file=form.get("file"),type=form.get("type"),notes=form.get("notes");
 if(!(file instanceof File)||!isAttachmentType(type)||typeof notes!=="string"||notes.trim().length>1000)return NextResponse.json({error:"Choose a file, attachment type and valid notes."},{status:400});
 const fileName=attachmentFileName(file.name);
 if(!fileName)return NextResponse.json({error:"Choose a supported PDF, image, Word, Excel or text file."},{status:400});
 if(!file.size||file.size>MAX_ATTACHMENT_BYTES)return NextResponse.json({error:"Files must be nonempty and 3 MB or smaller."},{status:413});
 try{
  const content=Buffer.from(await file.arrayBuffer()).toString("base64");
  await prisma.$transaction(async tx=>{
   const body=await tx.activityLog.create({data:{action:"CREATED",message:"Carrier attachment content.",userId:actor.id,metadata:{kind:"carrier-attachment-content",carrierId:id,content}},select:{id:true}});
   await tx.activityLog.create({data:{action:"CREATED",message:"Uploaded carrier document: "+fileName,userId:actor.id,metadata:{kind:"carrier-attachment",carrierId:id,fileId:body.id,fileName,type,notes:notes.trim(),size:file.size}}});
  });
  revalidatePath("/dashboard/carriers/"+id);
  return NextResponse.json({success:true});
 }catch{return NextResponse.json({error:"Unable to save document. Please retry."},{status:500});}
}
