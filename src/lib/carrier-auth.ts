import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export async function carrierActor(){
 const session=await getServerSession(authOptions);
 if(!session?.user||session.user.userType!=="STAFF")return null;
 const user=await prisma.user.findUnique({where:{id:session.user.id},select:{id:true,firstName:true,lastName:true,isActive:true,userType:true,staffPermissions:{where:{key:{in:["MANAGE_CARRIERS","MANAGE_DOCUMENTS"]}},select:{key:true,enabled:true}}}});
 if(!user?.isActive||user.userType!=="STAFF")return null;
 return {id:user.id,name:user.firstName+" "+user.lastName,canManage:!user.staffPermissions.some(p=>p.key==="MANAGE_CARRIERS"&&!p.enabled),canUploadDocuments:!user.staffPermissions.some(p=>!p.enabled)};
}
