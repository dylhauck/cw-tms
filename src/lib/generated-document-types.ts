export const generatedShipmentDocuments=[
 {id:"bill-of-lading",title:"Bill of Lading",description:"Pickup, delivery and freight details for the shipper and carrier."},
 {id:"rate-confirmation",title:"Rate Confirmation",description:"Carrier-facing shipment details and agreed-rate fields."},
 {id:"shipping-labels",title:"Shipping Labels",description:"Printable 4 × 6 inch labels, one per handling unit."},
 {id:"freight-quote",title:"Freight Quote",description:"Customer-facing quote with the quoted sell rate."},
] as const;
export type GeneratedDocumentKind=typeof generatedShipmentDocuments[number]["id"];
export function isGeneratedDocumentKind(value:string):value is GeneratedDocumentKind{
 return generatedShipmentDocuments.some(doc=>doc.id===value);
}
