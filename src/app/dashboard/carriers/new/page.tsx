import {redirect} from "next/navigation";
import {carrierActor} from "@/lib/carrier-auth";
import {emptyCarrierDetails} from "@/lib/carrier-profile";
import CarrierForm from "@/components/operations/CarrierForm";
import {saveCarrier} from "../actions";
export default async function NewCarrierPage(){
 const actor=await carrierActor();if(!actor?.canManage)redirect("/dashboard/carriers");
 return <div><div className="mb-8"><h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">Add Carrier</h1><p className="mt-3 text-lg text-[#5F6B66]">Look up or manually enter a carrier for any service type.</p></div><CarrierForm initial={{name:"",scac:"",mcNumber:"",dotNumber:"",phone:"",email:"",website:"",isActive:false}} details={emptyCarrierDetails()} lookupEnabled={!!process.env.FMCSA_API_KEY?.trim()} action={saveCarrier.bind(null,null,"")} cancelHref="/dashboard/carriers"/></div>;
}
