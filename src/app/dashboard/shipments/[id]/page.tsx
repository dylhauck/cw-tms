import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { effectiveCarrierReference } from "@/lib/shipment-references";
import { savedRatingSchema } from "@/lib/rating/types";
import CancelShipmentForm from "@/components/CancelShipmentForm";
import ShipmentReferenceEditor from "@/components/operations/ShipmentReferenceEditor";
import StopAddressEditor from "@/components/operations/StopAddressEditor";
import { recordStop, stopMatchesRatedAddress } from "@/lib/stop-address";
import { AccessorialPanels, ActivityList, CustomerCard, dateOnly, dateTime, display, Fields, FreightTable, Panel, PricingPanel, RecordFooter, RecordHeader, statusLabel } from "@/components/operations/RecordView";
import { cancelShipment, updateShipmentReferences, updateShipmentStop } from "../actions";

export default async function ShipmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shipment = await prisma.shipment.findUnique({
    where: { id },
    include: { customer: true, carrier: true, quote: { include: { requestedBy: true } }, assignedTo: true, createdBy: true,
      trackingEvents: { orderBy: { eventTime: "desc" } }, documents: true, activityLogs: { orderBy: { createdAt: "desc" } } },
  });
  if (!shipment) notFound();
  const parsed = savedRatingSchema.safeParse(shipment.quote?.carrierRateDetails);
  const rating = parsed.success ? parsed.data : null;
  const origin = recordStop(shipment, "origin");
  const destination = recordStop(shipment, "destination");
  const addressChanged = !!rating && (!stopMatchesRatedAddress(origin, rating.input.origin) || !stopMatchesRatedAddress(destination, rating.input.destination));
  const freightChanged = !!rating && (shipment.serviceType !== rating.input.serviceType || Number(shipment.pallets) !== rating.input.pallets || Number(shipment.weightLbs) !== rating.input.weightLbs || Number(shipment.freightClass) !== Number(rating.input.freightClass) || (shipment.nmfc || "") !== rating.input.nmfc || (shipment.description || "") !== rating.input.description || shipment.carrier?.scac?.toUpperCase() !== rating.rate.scac.toUpperCase());
  const freight = { ...shipment, lengthIn: shipment.quote?.lengthIn, widthIn: shipment.quote?.widthIn, heightIn: shipment.quote?.heightIn };
  return <div id="record-top" className="cw-record">
    <RecordHeader kind="Shipment" number={shipment.shipmentNumber} serviceType={shipment.serviceType} status={shipment.status} backHref="/dashboard/shipments" actions={<>
      {shipment.status !== "CANCELLED" && <Link className="cw-primary" href={"/dashboard/shipments/" + shipment.id + "/edit"}>Edit Shipment</Link>}
      {shipment.status !== "CANCELLED" && <CancelShipmentForm action={cancelShipment.bind(null, shipment.id)} />}
    </>} />
    <div className="cw-record-tools"><a href="#references">References</a><a href="#freight">Items to Ship</a><a href="#pricing">Pricing</a><a href="#tracking">Tracking</a><a href="#documents">Documents <span>{shipment.documents.length}</span></a><a href="#activity">Activity Log <span>{shipment.activityLogs.length}</span></a></div>
    <div className="cw-grid-overview">
      <CustomerCard customer={shipment.customer} contact={shipment.quote?.requestedBy} assignedTo={shipment.assignedTo} createdBy={shipment.createdBy} />
      <div id="references"><ShipmentReferenceEditor
        shipperReference={shipment.shipperReference} poNumber={shipment.poNumber}
        loadReleaseNumber={shipment.loadReleaseNumber} quoteNumber={effectiveCarrierReference(shipment.carrierQuoteNumberOverride ?? shipment.quote?.carrierQuoteNumberOverride, rating?.rate.quoteNumber)}
        expirationDate={effectiveCarrierReference(shipment.carrierQuoteExpirationOverride ?? shipment.quote?.carrierQuoteExpirationOverride, rating?.rate.expirationDate)} carrier={shipment.carrier?.name} proNumber={shipment.proNumber}
        saveAction={shipment.status !== "CANCELLED" ? updateShipmentReferences.bind(null, shipment.id) : undefined}
      /></div>
      <Panel title="Alerts">
        {rating?.input.accessorials.includes("hazmat") && <p className="cw-alert">Hazardous material</p>}
        {shipment.status === "CANCELLED" && <p className="cw-alert">Shipment cancelled</p>}
        {!rating?.input.accessorials.includes("hazmat") && shipment.status !== "CANCELLED" && <p className="cw-muted">No recorded alerts.</p>}
      </Panel>
    </div>
    <Panel title="Customer Notes" icon="notes"><p className="cw-preline">{shipment.notes || "No notes added."}</p></Panel>
    <div className="cw-grid-two">
      <StopAddressEditor title="First Pickup" {...origin} saveAction={shipment.status !== "CANCELLED" ? updateShipmentStop.bind(null, shipment.id, "origin") : undefined} />
      <StopAddressEditor title="Last Drop" {...destination} saveAction={shipment.status !== "CANCELLED" ? updateShipmentStop.bind(null, shipment.id, "destination") : undefined} />
    </div>
    <div className="cw-grid-two">
      <Panel title="Pickup Information" icon="dates"><Fields items={[["Scheduled pickup date", dateOnly(shipment.pickupDate)], ["Actual pickup", dateTime(shipment.actualPickup)], ["Advertised transit", display(rating?.rate.transit)]]} /></Panel>
      <Panel title="Delivery Information" icon="dates"><Fields items={[["Scheduled delivery date", dateOnly(shipment.deliveryDate)], ["Actual delivery", dateTime(shipment.actualDelivery)], ["Carrier estimated delivery", display(rating?.rate.deliveryDate)]]} /></Panel>
    </div>
    <AccessorialPanels rating={rating} />
    <div id="freight"><FreightTable freight={freight} rating={rating} /></div>
    <div id="pricing"><PricingPanel addressChanged={addressChanged} freightChanged={freightChanged} carrier={shipment.carrier?.name} rating={rating} buy={shipment.buyRate} sell={shipment.sellRate} /></div>
    <div id="tracking"><Panel title="Tracking Events" icon="activity">
      {shipment.trackingEvents.length ? <div className="cw-table-scroll"><table className="cw-table"><thead><tr><th>Status</th><th>Location</th><th>Description</th><th>Date / Time</th></tr></thead><tbody>{shipment.trackingEvents.map(event => <tr key={event.id}><td>{statusLabel(event.status)}</td><td>{display(event.location)}</td><td>{display(event.description)}</td><td>{dateTime(event.eventTime)}</td></tr>)}</tbody></table></div> : <p className="cw-muted">No tracking events yet.</p>}
    </Panel></div>
    <div id="documents"><Panel title="Documents" icon="references">
      {shipment.documents.length ? <div className="cw-table-scroll"><table className="cw-table"><thead><tr><th>Type</th><th>File name</th><th>Added</th></tr></thead><tbody>{shipment.documents.map(doc => <tr key={doc.id}><td>{doc.type.replaceAll("_", " ")}</td><td>{doc.fileName}</td><td>{dateTime(doc.createdAt)}</td></tr>)}</tbody></table></div> : <p className="cw-muted">No documents recorded.</p>}
    </Panel></div>
    <div id="activity"><Panel title="Activity Log" icon="activity"><ActivityList logs={shipment.activityLogs} /></Panel></div>
    <RecordFooter createdAt={shipment.createdAt} updatedAt={shipment.updatedAt} />
  </div>;
}
