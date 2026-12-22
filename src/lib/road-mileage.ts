import {normalizeCountry} from "./stop-address";
type Point={lat:number;lng:number};
type Location={zip:string|null;country:string|null};
async function coordinates(location:Location):Promise<Point|null>{
 const country=normalizeCountry(location.country)||"US";
 const zip=location.zip?.trim().match(/^\d{5}(?:-\d{4})?$/)?.[0].slice(0,5);
 if(country!=="US"||!zip)return null;
 const response=await fetch("https://api.zippopotam.us/us/"+zip,{next:{revalidate:86400},signal:AbortSignal.timeout(5000)});
 if(!response.ok)return null;
 const data=await response.json();const p=data.places?.[0];
 if(!p)return null;
 const lat=Number(p.latitude),lng=Number(p.longitude);
 return Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180?{lat,lng}:null;
}
export async function roadMileage(origin:Location,destination:Location):Promise<number|null>{
 try{
 const [a,b]=await Promise.all([coordinates(origin),coordinates(destination)]);
 if(!a||!b)return null;
 const base=process.env.ROAD_ROUTING_URL||"https://router.project-osrm.org";
 const response=await fetch(base.replace(/\/$/,"")+"/route/v1/driving/"+a.lng+","+a.lat+";"+b.lng+","+b.lat+"?overview=false&alternatives=false&steps=false",{next:{revalidate:86400},signal:AbortSignal.timeout(8000)});
 if(!response.ok)return null;
 const data=await response.json();const distance=data.routes?.[0]?.distance;
 return data.code==="Ok"&&typeof distance==="number"&&Number.isFinite(distance)&&distance>=0?Math.round(distance/1609.344):null;
 }catch{return null;}
}
