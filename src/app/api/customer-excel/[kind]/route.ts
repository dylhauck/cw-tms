import {NextResponse} from "next/server";
import {prisma} from "@/lib/prisma";
import {customerExcelActor} from "@/lib/customer-excel-auth";
import {customerImport,commodityImport,locationImport,keyFor,isExcelKind,MAX_IMPORT_BYTES,MAX_EXPORT_ROWS,type ExcelKind} from "@/lib/customer-excel";
import {makeWorkbook,readWorkbook} from "@/lib/customer-workbook";
import {customerNotesHistory,storedCustomerNotes,customerNotesActivity} from "@/lib/customer-notes";
import {storedLocationAccessorials,storedLocationNotes} from "@/lib/location-defaults";
import {commodityHazmatMetadata,storedCommodityHazmat} from "@/lib/commodity-hazmat";
import {revalidatePath} from "next/cache";
export const runtime="nodejs";
export const maxDuration=60;
const error=(message:string,status=400)=>NextResponse.json({error:message},{status});
async function scope(request:Request,kind:ExcelKind){
 const id=new URL(request.url).searchParams.get("customerId")??"";
 if(kind==="customers")return id?null:"";
 if(!id||!await prisma.customer.findUnique({where:{id},select:{id:true}}))return null;
 return id;
}
export async function GET(request:Request,{params}:{params:Promise<{kind:string}>}){
 if(!await customerExcelActor())return error("Customer management access required.",403);
 const {kind}=await params;if(!isExcelKind(kind))return error("Unknown directory.",404);
 const id=await scope(request,kind);if(id===null)return error("Customer not found.",404);
 const template=new URL(request.url).searchParams.get("template")==="1";
 let rows:Record<string,unknown>[]=[];
 if(!template){
  if(kind==="customers"){
   const items=await prisma.customer.findMany({orderBy:[{name:"asc"},{id:"asc"}],take:MAX_EXPORT_ROWS+1,include:{activityLogs:customerNotesHistory}});
   rows=items.map(({activityLogs,...item})=>({...item,customerNotes:storedCustomerNotes(activityLogs)??""}));
  }else if(kind==="locations"){
   const items=await prisma.customerLocation.findMany({where:{customerId:id},orderBy:[{companyName:"asc"},{id:"asc"}],take:MAX_EXPORT_ROWS+1});
   rows=items.map(item=>({...item,...storedLocationNotes(item.accessorials),accessorials:storedLocationAccessorials(item.accessorials).join("; ")}));
  }else{
   const [items,logs]=await Promise.all([prisma.commodity.findMany({where:{customerId:id},orderBy:[{name:"asc"},{id:"asc"}],take:MAX_EXPORT_ROWS+1}),prisma.activityLog.findMany({where:{customerId:id,quoteId:null,shipmentId:null,metadata:{path:["kind"],equals:"commodity-hazmat"}},orderBy:[{createdAt:"desc"},{id:"desc"}],select:{metadata:true}})]);
   const latest=new Map<string,ReturnType<typeof storedCommodityHazmat>>();
   for(const {metadata} of logs){if(metadata&&typeof metadata==="object"&&!Array.isArray(metadata)&&typeof metadata.commodityId==="string"&&!latest.has(metadata.commodityId))latest.set(metadata.commodityId,storedCommodityHazmat(metadata));}
   rows=items.map(item=>{const hazmat=latest.get(item.id);return {...item,description:item.description||item.name,hazmat:!!hazmat,...(hazmat??{})};});
  }
  if(rows.length>MAX_EXPORT_ROWS)return error("This directory exceeds the 5,000-row export limit.",413);
 }
 const bytes=await makeWorkbook(kind,rows);
 if(bytes.byteLength>4*1024*1024)return error("Workbook exceeds the download size limit.",413);
 return new Response(bytes as BodyInit,{headers:{"Content-Type":"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","Content-Disposition":'attachment; filename="cw-'+kind+(template?"-template":"")+'.xlsx"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
export async function POST(request:Request,{params}:{params:Promise<{kind:string}>}){
 const actor=await customerExcelActor();if(!actor)return error("Customer management access required.",403);
 const site=request.headers.get("sec-fetch-site");if(site&&site!=="same-origin"&&site!=="none")return error("Forbidden.",403);
 const {kind}=await params;if(!isExcelKind(kind))return error("Unknown directory.",404);
 const id=await scope(request,kind);if(id===null)return error("Customer not found.",404);
 if(Number(request.headers.get("content-length")||0)>MAX_IMPORT_BYTES+65536)return error("Choose an Excel file of 2 MB or less.",413);
 let form:FormData;try{form=await request.formData();}catch{return error("Invalid upload.");}
 const file=form.get("file");
 if(!(file instanceof File)||!file.name.toLowerCase().endsWith(".xlsx")||!file.size||file.size>MAX_IMPORT_BYTES)return error("Choose an .xlsx file of 2 MB or less.");
 let rows:Awaited<ReturnType<typeof readWorkbook>>;
 try{rows=await readWorkbook(kind,Buffer.from(await file.arrayBuffer()));}catch(e){return error(e instanceof Error?e.message:"Invalid Excel workbook.");}
 if(!rows.length)return error("No data rows found.");
 // Validate all rows before any write; reject the whole workbook on a row error.
 const errors:string[]=[];
 for(const {number,row} of rows){try{if(kind==="customers")customerImport(row);else if(kind==="commodities")commodityImport(row);else locationImport(row);}catch(e){errors.push("Row "+number+": "+(e instanceof Error?e.message:"Invalid data."));}}
 if(errors.length)return NextResponse.json({error:"Correct the listed rows. No records were imported.",errors:errors.slice(0,30),errorCount:errors.length},{status:400});
 let added=0,skipped=0;
 try{
 await prisma.$transaction(async tx=>{
  const existing=kind==="customers"?await tx.customer.findMany({select:{name:true}}):kind==="commodities"?await tx.commodity.findMany({where:{customerId:id}}):await tx.customerLocation.findMany({where:{customerId:id}});
  const keys=new Set(existing.map(item=>keyFor(kind,item)));
  for(const {row} of rows){
   if(kind==="customers"){
    const {data,notes}=customerImport(row),key=keyFor(kind,data);
    if(keys.has(key)){skipped++;continue;}
    await tx.customer.create({data:{...data,activityLogs:{create:[{action:"CREATED",message:"Imported customer from Excel.",userId:actor.id},...(notes?[customerNotesActivity(notes,actor.id)]:[])]}}});keys.add(key);
   }else if(kind==="commodities"){
    const {data,hazmat}=commodityImport(row),key=keyFor(kind,data);
    if(keys.has(key)){skipped++;continue;}
    const item=await tx.commodity.create({data:{...data,customerId:id}});
    await tx.activityLog.create({data:{action:"CREATED",message:"Imported saved commodity from Excel: "+data.name,userId:actor.id,customerId:id,metadata:commodityHazmatMetadata(item.id,hazmat)}});keys.add(key);
   }else{
    const {data}=locationImport(row),key=keyFor(kind,data);
    if(keys.has(key)){skipped++;continue;}
    await tx.customerLocation.create({data:{...data,customerId:id}});
    await tx.activityLog.create({data:{action:"CREATED",message:"Imported saved location from Excel: "+(data.companyName||data.address),userId:actor.id,customerId:id}});keys.add(key);
   }
   added++;
  }
 },{isolationLevel:"Serializable",timeout:45000});
 }catch{return error("Import could not be saved. No records were imported. Try again.",409);}
 revalidatePath("/dashboard/customers");if(id)revalidatePath("/dashboard/customers/"+id);
 revalidatePath("/dashboard/customers/[id]/commodities","page");revalidatePath("/dashboard/customers/[id]/locations","page");
 revalidatePath("/dashboard/quotes/new");revalidatePath("/dashboard/quotes/[id]/edit","page");revalidatePath("/dashboard/shipments/[id]","page");
 return NextResponse.json({added,skipped});
}
