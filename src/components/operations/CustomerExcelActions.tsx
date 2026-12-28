import {customerExcelActor} from "@/lib/customer-excel-auth";
import type {ExcelKind} from "@/lib/customer-excel";
import CustomerExcelButtons from "./CustomerExcelButtons";
export default async function CustomerExcelActions({kind,customerId}:{kind:ExcelKind;customerId?:string}){
 if(!await customerExcelActor())return null;
 return <CustomerExcelButtons kind={kind} customerId={customerId}/>;
}
