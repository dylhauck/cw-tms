"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getStaffEditor } from "@/lib/staff-management";

function field(form:FormData,key:string,max=250) {
  const value=form.get(key);
  if(typeof value!=="string" || value.trim().length>max)throw new Error("Invalid "+key+".");
  return value.trim();
}
function profile(form:FormData) {
  const firstName=field(form,"firstName"),lastName=field(form,"lastName"),email=field(form,"email").toLowerCase();
  if(!firstName||!lastName||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split("@").length!==2)throw new Error("Enter a first name, last name and valid email.");
  return {firstName,lastName,email,title:field(form,"title")||null,mobilePhone:field(form,"mobilePhone")||null,officePhone:field(form,"officePhone")||null};
}
function password(form:FormData,required=false) {
  const value=form.get("password");
  if(typeof value!=="string")throw new Error("Invalid password.");
  if((required||value.length>0)&&(value.length<12||Buffer.byteLength(value,"utf8")>72))throw new Error("Password must be at least 12 characters and at most 72 bytes.");
  return value;
}
async function finish(id?:string) {
  revalidatePath("/dashboard/lsp/staff");
  if(id)revalidatePath("/dashboard/lsp/staff/"+id+"/edit");
  redirect("/dashboard/lsp/staff");
}
export async function createInternalStaff(form:FormData) {
  const actor=await getStaffEditor();
  if(!actor.canManage)throw new Error("Staff management is not permitted.");
  const data=profile(form);
  const passwordHash=await bcrypt.hash(password(form,true),12);
  await prisma.$transaction(async tx=>{
    const person=await tx.user.create({data:{...data,passwordHash,userType:"STAFF",customerId:null,isActive:true,
      staffPermissions:{create:{key:"MANAGE_STAFF_SETTINGS",enabled:false}}}});
    await tx.activityLog.create({data:{action:"CREATED",message:actor.name+" added internal staff "+person.firstName+" "+person.lastName+".",userId:actor.id}});
  });
  await finish();
}
export async function updateInternalStaff(id:string,form:FormData) {
  const actor=await getStaffEditor();
  const self=actor.id===id;
  if(!self&&!actor.canManage)throw new Error("Staff management is not permitted.");
  const person=await prisma.user.findFirst({where:{id,userType:"STAFF"},select:{id:true,email:true,isActive:true,passwordHash:true,updatedAt:true}});
  if(!person)throw new Error("Staff member not found.");
  const data=profile(form),nextPassword=password(form);
  if(self&&(nextPassword||data.email!==person.email)){
    const current=form.get("currentPassword");
    if(typeof current!=="string"||!await bcrypt.compare(current,person.passwordHash))throw new Error("Enter your current password to change your email or password.");
  }
  const isActive=self?person.isActive:form.get("isActive")==="on";
  const passwordHash=nextPassword?await bcrypt.hash(nextPassword,12):undefined;
  await prisma.$transaction(async tx=>{
    await tx.user.update({where:{id,userType:"STAFF",updatedAt:person.updatedAt},data:{...data,isActive,...(passwordHash?{passwordHash}:{})}});
    await tx.activityLog.create({data:{action:"UPDATED",message:actor.name+" updated internal staff "+data.firstName+" "+data.lastName+".",userId:actor.id}});
  });
  await finish(id);
}
