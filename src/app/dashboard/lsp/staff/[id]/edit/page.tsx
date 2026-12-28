import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStaffEditor } from "@/lib/staff-management";
import InternalStaffForm from "@/components/operations/InternalStaffForm";
import { updateInternalStaff } from "../../actions";

export default async function EditInternalStaffPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;
  const actor=await getStaffEditor(),self=actor.id===id;
  if(!self&&!actor.canManage)redirect("/dashboard/lsp/staff");
  const person=await prisma.user.findFirst({where:{id,userType:"STAFF"},select:{firstName:true,lastName:true,email:true,title:true,mobilePhone:true,officePhone:true,isActive:true}});
  if(!person)notFound();
  return <div>
    <div className="mb-8"><h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">{self?"Edit My Profile":"Edit Staff Member"}</h1><p className="mt-3 text-lg text-[#5F6B66]">{person.firstName} {person.lastName}</p></div>
    <InternalStaffForm action={updateInternalStaff.bind(null,id)} person={person} self={self}/>
  </div>;
}
