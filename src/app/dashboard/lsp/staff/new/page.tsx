import { redirect } from "next/navigation";
import { getStaffEditor } from "@/lib/staff-management";
import InternalStaffForm from "@/components/operations/InternalStaffForm";
import { createInternalStaff } from "../actions";

export default async function NewInternalStaffPage(){
  const actor=await getStaffEditor();
  if(!actor.canManage)redirect("/dashboard/lsp/staff");
  return <div className="cw-command cw-account-workspace">
    <header className="cw-command-heading"><h1>Create New Staff</h1><span>Create an internal CW Worldwide staff login.</span></header>
    <InternalStaffForm action={createInternalStaff}/>
  </div>;
}
