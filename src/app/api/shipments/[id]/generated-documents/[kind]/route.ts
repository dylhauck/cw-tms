import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {shipmentDocumentActor} from "@/lib/shipment-document-auth";
import {isGeneratedDocumentKind} from "@/lib/generated-document-types";
import {generateShipmentPdf} from "@/lib/generated-shipment-pdf";
export const runtime="nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{id:string;kind:string}>}){
 if(!await shipmentDocumentActor())return NextResponse.json({error:"Unauthorized."},{status:401});
 const {id,kind}=await params;
 if(!isGeneratedDocumentKind(kind))return NextResponse.json({error:"Document not found."},{status:404});
 const shipment=await prisma.shipment.findUnique({where:{id},include:{customer:{select:{name:true}},carrier:{select:{name:true}},quote:{include:{carrier:{select:{name:true}}}}}});
 if(!shipment)return NextResponse.json({error:"Shipment not found."},{status:404});
 if(shipment.status==="CANCELLED"&&kind==="shipping-labels")return NextResponse.json({error:"Cannot generate labels for a cancelled shipment."},{status:409});
 try{
  const pdf=generateShipmentPdf(kind,shipment);
  const filename=shipment.shipmentNumber.replace(/[^a-zA-Z0-9_-]/g,"_")+"-"+kind+".pdf";
  return new Response(new Uint8Array(pdf),{headers:{"Content-Type":"application/pdf","Content-Disposition":'attachment; filename="'+filename+'"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Unable to generate document."},{status:400});}
}
