import {NextResponse} from "next/server";
import {shipmentDocumentActor} from "@/lib/shipment-document-auth";
import {shipmentAttachment} from "@/lib/shipment-documents";
export const runtime="nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{id:string;documentId:string}>}){
 if(!await shipmentDocumentActor())return NextResponse.json({error:"Unauthorized."},{status:401});
 const {id,documentId}=await params;
 const file=await shipmentAttachment(id,documentId);
 if(!file)return NextResponse.json({error:"Document not found."},{status:404});
 const fallback=file.fileName.replace(/[^a-zA-Z0-9._ -]/g,"_");
 const encoded=encodeURIComponent(file.fileName).replace(/['()*]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase());
 return new Response(new Uint8Array(file.bytes),{headers:{"Content-Type":"application/octet-stream","Content-Disposition":'attachment; filename="'+fallback+'"; filename*=UTF-8\'\''+encoded,"Content-Length":String(file.bytes.length),"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
