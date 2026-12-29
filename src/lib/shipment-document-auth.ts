import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export async function shipmentDocumentActor(){
 const session=await getServerSession(authOptions);
 if(!session?.user||session.user.userType!=="STAFF")return null;
 const user=await prisma.user.findUnique({where:{id:session.user.id},select:{id:true,isActive:true,userType:true,staffPermissions:{where:{key:{in:["MANAGE_SHIPMENTS","MANAGE_DOCUMENTS"]}},select:{enabled:true}}}});
 if(!user?.isActive||user.userType!=="STAFF")return null;
 return {id:user.id,canUpload:!user.staffPermissions.some(p=>!p.enabled)};
}
