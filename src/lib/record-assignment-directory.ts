import {prisma} from "./prisma";
import {assignmentIds} from "./record-assignments";

export async function loadAssignmentOptions(record:{assignedToId?:string|null;scheduleDetails:unknown},currentUserId?:string){
 const ids=assignmentIds(record);
 const staff=await prisma.user.findMany({where:{userType:"STAFF",OR:[{isActive:true},{id:{in:ids}}]},select:{id:true,firstName:true,lastName:true,isActive:true},orderBy:[{lastName:"asc"},{firstName:"asc"}]});
 const people=staff.map(p=>({id:p.id,label:[p.firstName,p.lastName].filter(Boolean).join(" "),active:p.isActive}));
 return {selected:ids.map(id=>({id,label:people.find(p=>p.id===id)?.label??"Unavailable staff member"})),options:people.filter(p=>p.active).map(p=>({id:p.id,label:p.label+(p.id===currentUserId?" (Myself)":"")}))};
}
