import {NextResponse} from "next/server";
import {carrierActor} from "@/lib/carrier-auth";
import {lookupPath,parseCarrierResults} from "@/lib/fmcsa-carrier";
export const runtime="nodejs";
export async function GET(request:Request){
 const actor=await carrierActor();
 if(!actor?.canManage)return NextResponse.json({error:"Carrier management access required."},{status:403});
 const key=process.env.FMCSA_API_KEY?.trim();
 if(!key)return NextResponse.json({error:"FMCSA lookup is not configured. Enter carrier details manually."},{status:503});
 const params=new URL(request.url).searchParams,type=params.get("type")??"",q=params.get("q")??"";
 let path:string;
 try{path=lookupPath(type,q);}catch{return NextResponse.json({error:"Enter a valid carrier name, MC number or DOT number."},{status:400});}
 try{
  const url=new URL(path,"https://mobile.fmcsa.dot.gov/qc/services/");
  url.searchParams.set("webKey",key);
  if(type==="name")url.searchParams.set("size","50");
  const response=await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(12000),redirect:"error"});
  if(response.status===404)return NextResponse.json({results:[]});
  if(!response.ok)return NextResponse.json({error:"FMCSA lookup unavailable. You can still enter details manually."},{status:502});
  const payload:unknown=await response.json();
  if(!payload||typeof payload!=="object"||!("content" in payload))return NextResponse.json({error:"FMCSA returned an unexpected response. Enter details manually."},{status:502});
  const results=parseCarrierResults(payload,type==="mc"?q.trim().replace(/^MC[\s-]*/i,""):"");
  return NextResponse.json({results},{headers:{"Cache-Control":"no-store"}});
 }catch{return NextResponse.json({error:"FMCSA lookup could not be completed. Enter details manually."},{status:502});}
}
