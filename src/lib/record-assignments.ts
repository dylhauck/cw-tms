// Keep the existing primary assignment relation; store additional staff IDs in the existing schedule JSON.
export function storedAdditionalAssignments(details:unknown):string[]{
 if(!details||typeof details!=="object"||Array.isArray(details))return [];
 const value=(details as Record<string,unknown>).additionalAssigneeIds;
 return Array.isArray(value)?[...new Set(value.filter((id):id is string=>typeof id==="string"&&id.length>0&&id.length<=100))]:[];
}
export function assignmentIds(record:{assignedToId?:string|null;scheduleDetails:unknown}):string[]{
 return [...new Set([...(record.assignedToId?[record.assignedToId]:[]),...storedAdditionalAssignments(record.scheduleDetails)])];
}
export function assignmentSelection(ids:readonly string[]){
 const unique=[...new Set(ids.filter(Boolean))];
 return {assignedToId:unique[0]??null,additionalAssigneeIds:unique.slice(1)};
}
export function replacePrimaryAssignment(details:unknown,primary:string|null){
 return assignmentSelection([...(primary?[primary]:[]),...storedAdditionalAssignments(details)]);
}
export function matchesAssignment(record:{assignedToId?:string|null;scheduleDetails:unknown},filter:string,unassigned:string){
 const ids=assignmentIds(record);
 return filter===unassigned?ids.length===0:ids.includes(filter);
}
