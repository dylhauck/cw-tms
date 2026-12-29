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
 return <div className="cw-command cw-account-workspace"><header className="cw-command-heading"><h1>Edit Carrier</h1><span>{carrier.name}</span></header><CarrierForm editing initial={{name:carrier.name,scac:carrier.scac??"",mcNumber:carrier.mcNumber??"",dotNumber:carrier.dotNumber??"",phone:carrier.phone??"",email:carrier.email??"",website:carrier.website??"",isActive:carrier.isActive}} details={details} lookupEnabled={!!process.env.FMCSA_API_KEY?.trim()} action={saveCarrier.bind(null,id,carrier.updatedAt.toISOString())} cancelHref={"/dashboard/carriers/"+id}/></div>;
}
