import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { savedRatingSchema } from "@/lib/rating/types";
import CancelShipmentForm from "@/components/CancelShipmentForm";
import { AccessorialPanels, ActivityList, CustomerCard, dateOnly, dateTime, display, Fields, FreightTable, Panel, PricingPanel, RecordFooter, RecordHeader, ShipmentReferences, statusLabel, StopCard } from "@/components/operations/RecordView";
import { cancelShipment, updateShipmentReferences } from "../actions";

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
  const freight = { ...shipment, lengthIn: shipment.quote?.lengthIn, widthIn: shipment.quote?.widthIn, heightIn: shipment.quote?.heightIn };
  return <div id="record-top" className="cw-record">
    <RecordHeader kind="Shipment" number={shipment.shipmentNumber} serviceType={shipment.serviceType} status={shipment.status} backHref="/dashboard/shipments" actions={<>
      {shipment.quote && <Link className="cw-secondary" href={"/dashboard/quotes/" + shipment.quote.id}>View Quote</Link>}
      {shipment.status !== "CANCELLED" && <CancelShipmentForm action={cancelShipment.bind(null, shipment.id)} />}
    </>} />
    <div className="cw-record-tools"><a href="#references">References</a><a href="#freight">Items to Ship</a><a href="#pricing">Pricing</a><a href="#tracking">Tracking</a><a href="#documents">Documents <span>{shipment.documents.length}</span></a><a href="#activity">Activity Log <span>{shipment.activityLogs.length}</span></a></div>
    <div className="cw-grid-overview">
      <CustomerCard customer={shipment.customer} contact={shipment.quote?.requestedBy} assignedTo={shipment.assignedTo} createdBy={shipment.createdBy} />
      <div id="references"><ShipmentReferences
        shipperReference={shipment.shipperReference} poNumber={shipment.poNumber}
        loadReleaseNumber={shipment.loadReleaseNumber} quoteNumber={rating?.rate.quoteNumber}
        expirationDate={rating?.rate.expirationDate} carrier={shipment.carrier?.name} proNumber={shipment.proNumber}
      >
        {shipment.status !== "CANCELLED" && <details className="cw-reference-edit">
          <summary>Edit references</summary>
          <form action={updateShipmentReferences.bind(null, shipment.id)} className="cw-reference-form">
            <div className="cw-reference-inputs">
              <label>Shipper Reference<input name="shipperReference" maxLength={150} defaultValue={shipment.shipperReference || ""} /></label>
              <label>Purchase Order<input name="poNumber" maxLength={150} defaultValue={shipment.poNumber || ""} /></label>
              <label>Load Release Number<input name="loadReleaseNumber" maxLength={150} defaultValue={shipment.loadReleaseNumber || ""} /></label>
              <label>PRO Number<input name="proNumber" maxLength={150} defaultValue={shipment.proNumber || ""} /></label>
            </div>
            <button className="cw-primary" type="submit">Save References</button>
          </form>
        </details>}
      </ShipmentReferences></div>
      <Panel title="Alerts">
        {rating?.input.accessorials.includes("hazmat") && <p className="cw-alert">Hazardous material</p>}
        {shipment.status === "CANCELLED" && <p className="cw-alert">Shipment cancelled</p>}
        {!rating?.input.accessorials.includes("hazmat") && shipment.status !== "CANCELLED" && <p className="cw-muted">No recorded alerts.</p>}
      </Panel>
    </div>
    <Panel title="Invoice Notes" icon="notes"><p className="cw-preline">{shipment.notes || "No notes added."}</p></Panel>
    <div className="cw-grid-two">
      <StopCard title="First Pickup" name={shipment.originName} address={shipment.originAddress} address2={shipment.originAddress2} city={shipment.originCity} state={shipment.originState} zip={shipment.originZip} country={shipment.originCountry} miles={shipment.miles} />
      <StopCard title="Last Drop" name={shipment.destinationName} address={shipment.destinationAddress} address2={shipment.destinationAddress2} city={shipment.destinationCity} state={shipment.destinationState} zip={shipment.destinationZip} country={shipment.destinationCountry} />
    </div>
    <div className="cw-grid-two">
      <Panel title="Pickup Information" icon="dates"><Fields items={[["Scheduled pickup date", dateOnly(shipment.pickupDate)], ["Actual pickup", dateTime(shipment.actualPickup)], ["Advertised transit", display(rating?.rate.transit)]]} /></Panel>
      <Panel title="Delivery Information" icon="dates"><Fields items={[["Scheduled delivery date", dateOnly(shipment.deliveryDate)], ["Actual delivery", dateTime(shipment.actualDelivery)], ["Carrier estimated delivery", display(rating?.rate.deliveryDate)]]} /></Panel>
    </div>
    <AccessorialPanels rating={rating} />
    <div id="freight"><FreightTable freight={freight} rating={rating} /></div>
    <div id="pricing"><PricingPanel carrier={shipment.carrier?.name} rating={rating} buy={shipment.buyRate} sell={shipment.sellRate} /></div>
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
