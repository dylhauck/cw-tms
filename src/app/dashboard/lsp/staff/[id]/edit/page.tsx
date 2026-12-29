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
  return <div className="cw-command cw-account-workspace">
    <header className="cw-command-heading"><h1>{self?"Edit My Profile":"Edit Staff Member"}</h1><span>{person.firstName} {person.lastName}</span></header>
    <InternalStaffForm action={updateInternalStaff.bind(null,id)} person={person} self={self}/>
  </div>;
}
