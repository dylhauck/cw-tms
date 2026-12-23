import { prisma } from "./prisma";
export async function recordSearchDirectory() {
  const [staff,customers,carriers]=await Promise.all([
    prisma.user.findMany({where:{userType:"STAFF"},select:{id:true,firstName:true,lastName:true}}),
    prisma.customer.findMany({select:{id:true,name:true}}),
    prisma.carrier.findMany({select:{name:true}}),
  ]);
  return {staff,customers,carriers};
}
