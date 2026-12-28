import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function getStaffEditor() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.userType !== "STAFF") redirect("/login");
  const actor = await prisma.user.findUnique({ where: { id: session.user.id }, select: {
    id:true, firstName:true,lastName:true,isActive:true,userType:true,
    staffPermissions:{where:{key:"MANAGE_STAFF_SETTINGS"},select:{enabled:true}},
  } });
  if (!actor?.isActive || actor.userType !== "STAFF") redirect("/login");
  // Preserve existing staff permission semantics: an explicit denial blocks management.
  return {id:actor.id,name:actor.firstName+" "+actor.lastName,canManage:!actor.staffPermissions.some(p=>!p.enabled)};
}
