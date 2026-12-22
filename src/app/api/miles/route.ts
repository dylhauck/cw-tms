import {NextResponse} from "next/server";
import {roadMileage} from "@/lib/road-mileage";
export async function GET(request:Request){
 const p=new URL(request.url).searchParams;
 const miles=await roadMileage({zip:p.get("originZip"),country:p.get("originCountry")||"US"},{zip:p.get("destinationZip"),country:p.get("destinationCountry")||"US"});
 return miles===null?NextResponse.json({error:"Road mileage unavailable for these ZIP codes."},{status:422}):NextResponse.json({miles});
}
