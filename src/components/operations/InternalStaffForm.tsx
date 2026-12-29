import Link from "next/link";
import {UserRound, ShieldCheck} from "lucide-react";

type StaffProfile={firstName:string;lastName:string;title:string|null;email:string;mobilePhone:string|null;officePhone:string|null;isActive:boolean};
const fields=[{name:"firstName",label:"First Name",required:true},{name:"lastName",label:"Last Name",required:true},{name:"title",label:"Title / Position"},{name:"email",label:"Email",type:"email",required:true},{name:"mobilePhone",label:"Mobile Phone",type:"tel"},{name:"officePhone",label:"Office Phone",type:"tel"}] as const;
const inputClass="rounded-xl border border-[#D8DCD8] px-4 py-3 font-normal";
export default function InternalStaffForm({action,person,self=false}:{action:(data:FormData)=>Promise<void>;person?:StaffProfile;self?:boolean}){
  return <form action={action} className="cw-account-form">
    <section className="cw-command-section cw-account-form-section">
      <header className="cw-command-section-heading"><div><h2><UserRound size={19} aria-hidden="true"/>Staff Information</h2><p>Name, position and contact details.</p></div></header>
      <div className="grid gap-6 md:grid-cols-2">
        {fields.map(field=><label key={field.name} className="grid gap-2 text-sm font-semibold">{field.label}
          <input name={field.name} defaultValue={person?.[field.name]??""} type={"type" in field?field.type:"text"} required={"required" in field&&field.required} maxLength={250} className={inputClass}/>
        </label>)}
      </div>
    </section>
    <section className="cw-command-section cw-account-form-section">
      <header className="cw-command-section-heading"><div><h2><ShieldCheck size={19} aria-hidden="true"/>Account &amp; Security</h2><p>Login credentials and account status.</p></div></header>
      {self&&<label className="grid gap-2 text-sm font-semibold">Current Password (required to change email or password)
        <input name="currentPassword" type="password" autoComplete="current-password" className={inputClass}/>
      </label>}
      <label className="grid gap-2 text-sm font-semibold">{person?"New Password (leave blank to keep current)":"Initial Password"}
        <input name="password" type="password" autoComplete="new-password" required={!person} minLength={12} maxLength={72} className={inputClass}/>
        <span className="text-xs font-normal text-[#5F6B66]">Use at least 12 characters. {person?"":"The new staff member can sign in and change their password from Edit My Profile."}</span>
      </label>
      {person&&!self&&<label className="flex items-center gap-2 text-sm font-semibold"><input name="isActive" type="checkbox" defaultChecked={person.isActive} className="h-4 w-4 accent-[#0F6B31]"/> Active Staff Member</label>}
      {!person&&<p className="text-sm text-[#5F6B66]">Creates an internal CW login, not a customer account. New staff cannot manage other staff accounts.</p>}
    </section>
      <div className="cw-command-section cw-account-form-footer">
        <Link href="/dashboard/lsp/staff" className="cw-secondary">Cancel</Link>
        <button type="submit" className="cw-primary">{person?"Save Changes":"Create Staff Member"}</button>
      </div>
  </form>;
}
