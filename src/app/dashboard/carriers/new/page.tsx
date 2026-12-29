import {redirect} from "next/navigation";
import {carrierActor} from "@/lib/carrier-auth";
import {emptyCarrierDetails} from "@/lib/carrier-profile";
import CarrierForm from "@/components/operations/CarrierForm";
import {saveCarrier} from "../actions";
export default async function NewCarrierPage(){
 const actor=await carrierActor();if(!actor?.canManage)redirect("/dashboard/carriers");
 return <div className="cw-command cw-account-workspace"><header className="cw-command-heading"><h1>Add Carrier</h1><span>Look up or manually enter a carrier for any service type.</span></header><CarrierForm initial={{name:"",scac:"",mcNumber:"",dotNumber:"",phone:"",email:"",website:"",isActive:false}} details={emptyCarrierDetails()} lookupEnabled={!!process.env.FMCSA_API_KEY?.trim()} action={saveCarrier.bind(null,null,"")} cancelHref="/dashboard/carriers"/></div>;
}
