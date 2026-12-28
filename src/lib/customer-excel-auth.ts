import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export async function customerExcelActor(){
 const session=await getServerSession(authOptions);
 if(!session?.user||session.user.userType!=="STAFF")return null;
 const actor=await prisma.user.findUnique({where:{id:session.user.id},select:{id:true,isActive:true,userType:true,staffPermissions:{where:{key:"MANAGE_CUSTOMERS"},select:{enabled:true}}}});
 if(!actor?.isActive||actor.userType!=="STAFF"||actor.staffPermissions.some(p=>!p.enabled))return null;
 return actor;
}
