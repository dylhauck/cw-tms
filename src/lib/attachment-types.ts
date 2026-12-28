export const attachmentTypes=[
 "Accessorial Auth","Air Waybill","BOL","Brokerage Agreements","Carrier Bill","Carrier Confirmation","Carrier Packet","Claims Documents","Commercial Invoice","Contract","Credit Applications","Customs Entry Document","Delivery Order","Document","Inspection Cert","Insurance","Invoice","Letter of Authority","Lumper Receipt","Marketplace Agreement","Marketplace Bond","Marketplace Credit Application","Packing List","POD","Return Authorization","Return Receipt","Scale Ticket","Signature","W9"
] as const;
export type AttachmentType=typeof attachmentTypes[number];
export const MAX_ATTACHMENT_BYTES=3*1024*1024;
export const attachmentExtensions=["pdf","png","jpg","jpeg","tif","tiff","doc","docx","xls","xlsx","csv","txt"] as const;
export const attachmentAccept=attachmentExtensions.map(ext=>"."+ext).join(",");
export function isAttachmentType(value:unknown):value is AttachmentType{
 return typeof value==="string"&&attachmentTypes.some(type=>type===value);
}
export function attachmentFileName(value:string){
 const name=value.split(/[\\/]/).pop()?.replace(/[\x00-\x1f\x7f]/g,"").trim()??"";
 const ext=name.split(".").pop()?.toLowerCase();
 if(!name||name.length>200||!ext||!attachmentExtensions.some(x=>x===ext)||!name.includes("."))return null;
 return name;
}
export function attachmentSize(bytes:number){
 return bytes>=1024*1024?(bytes/(1024*1024)).toFixed(1)+" MB":Math.max(1,Math.ceil(bytes/1024))+" KB";
}
