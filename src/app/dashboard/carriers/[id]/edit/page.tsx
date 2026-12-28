import {notFound,redirect} from "next/navigation";
import {prisma} from "@/lib/prisma";
import {carrierActor} from "@/lib/carrier-auth";
import {loadCarrierDetails} from "@/lib/carrier-storage";
import CarrierForm from "@/components/operations/CarrierForm";
import {saveCarrier} from "../../actions";
export default async function EditCarrierPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params,actor=await carrierActor();if(!actor?.canManage)redirect("/dashboard/carriers");
 const carrier=await prisma.carrier.findUnique({where:{id}});if(!carrier)notFound();
 const details=await loadCarrierDetails(id);
 return <div><div className="mb-8"><h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">Edit Carrier</h1><p className="mt-3 text-lg text-[#5F6B66]">{carrier.name}</p></div><CarrierForm editing initial={{name:carrier.name,scac:carrier.scac??"",mcNumber:carrier.mcNumber??"",dotNumber:carrier.dotNumber??"",phone:carrier.phone??"",email:carrier.email??"",website:carrier.website??"",isActive:carrier.isActive}} details={details} lookupEnabled={!!process.env.FMCSA_API_KEY?.trim()} action={saveCarrier.bind(null,id,carrier.updatedAt.toISOString())} cancelHref={"/dashboard/carriers/"+id}/></div>;
}
