import { redirect } from "next/navigation";
import { getStaffEditor } from "@/lib/staff-management";
import InternalStaffForm from "@/components/operations/InternalStaffForm";
import { createInternalStaff } from "../actions";

export default async function NewInternalStaffPage(){
  const actor=await getStaffEditor();
  if(!actor.canManage)redirect("/dashboard/lsp/staff");
  return <div>
    <div className="mb-8"><h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">Create New Staff</h1><p className="mt-3 text-lg text-[#5F6B66]">Create an internal CW Worldwide staff login.</p></div>
    <InternalStaffForm action={createInternalStaff}/>
  </div>;
}
