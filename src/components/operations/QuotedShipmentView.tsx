import {recordHazmat} from "@/lib/commodity-hazmat";
import CustomerNotesPanel from "@/components/operations/CustomerNotesPanel";
import {customerNotesHistory,storedCustomerNotes} from "@/lib/customer-notes";
import {storedQuoteAccessorials} from "@/lib/location-defaults";
import Link from "next/link";
import ShipmentReferenceEditor from "@/components/operations/ShipmentReferenceEditor";
import StopAddressEditor from "@/components/operations/StopAddressEditor";
import StopSchedulePanels from "@/components/operations/StopSchedulePanels";
import { quoteSchedule, shipmentSchedule } from "@/lib/stop-schedule";
import StopDetailPanels from "@/components/operations/StopDetailPanels";
import { pickStopDetails } from "@/lib/stop-details";
import { recordStop, stopMatchesRatedAddress } from "@/lib/stop-address";
import { effectiveCarrierReference, carrierDisplayName, storedAdditionalReferences, shipmentTariff } from "@/lib/shipment-references";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { savedRatingSchema } from "@/lib/rating/types";
import QuoteStatusForm from "@/components/QuoteStatusForm";
import { AccessorialPanels, ActivityList, CustomerCard, display, FreightTable, Panel, PricingPanel, RecordFooter, RecordHeader, RecordToolbar } from "@/components/operations/RecordView";
import { updateQuoteStatus, updateQuoteReferences, updateQuoteStop, updateQuoteStopDetails, updateQuoteSchedule } from "@/app/dashboard/quotes/actions";

export default async function QuotedShipmentView({ id }: { id: string }) {
  const quote = await prisma.quote.findUnique({
    where: { id },
    include: { customer: {include:{activityLogs:customerNotesHistory}}, requestedBy: true, assignedTo: true, createdBy: true, carrier: true, shipment: { include: { carrier: true } }, activityLogs: { orderBy: { createdAt: "desc" } } },
  });
  if (!quote) notFound();
  const customerNotes = storedCustomerNotes(quote.customer.activityLogs);
  const parsed = savedRatingSchema.safeParse(quote.carrierRateDetails);
  const rating = parsed.success ? parsed.data : null;
  const selectedAccessorials=storedQuoteAccessorials(quote.scheduleDetails)??rating?.input.accessorials??null;
  const stopDetails = pickStopDetails(quote);
  const origin = recordStop(quote, "origin");
  const destination = recordStop(quote, "destination");
  const addressChanged = !!rating && (!stopMatchesRatedAddress(origin, rating.input.origin) || !stopMatchesRatedAddress(destination, rating.input.destination));
  const editable = !quote.shipment && quote.status === "QUOTED";
  const carrierOptions = editable ? (await prisma.carrier.findMany({where:{isActive:true},orderBy:{name:"asc"},select:{name:true}})).map(c=>c.name) : [];
  const carrierName = carrierDisplayName(quote);
  const carrierChanged = !!rating && quote.carrier?.scac?.toUpperCase() !== rating.rate.scac.toUpperCase();
  const editHref = "/dashboard/quotes/" + quote.id + "/edit";
  return <div id="record-top" className="cw-record">
    <RecordHeader kind="Shipment" number={quote.quoteNumber} serviceType={quote.serviceType} status={quote.status} actions={
      quote.shipment ? <Link className="cw-primary" href={"/dashboard/shipments/" + quote.shipment.id}>View Shipment</Link> :
      editable ? <Link className="cw-primary" href={editHref}>Edit Shipment</Link> : null
    } />
    <RecordToolbar backHref="/dashboard/quotes"><a href="#activity">Activity Log <span>{quote.activityLogs.length}</span></a><a href="#assignments">Assignments</a><a href="#alerts">Alerts</a><button type="button" className="cw-tool-disabled" disabled>Tracking Updates</button><a href="#pricing">Accounting</a><button type="button" className="cw-tool-disabled" disabled>Duplicate</button><button type="button" className="cw-tool-disabled" disabled>Documents</button></RecordToolbar>
    <div className="cw-grid-overview">
      <div id="assignments"><CustomerCard customer={quote.customer} contact={quote.requestedBy} assignedTo={quote.assignedTo} createdBy={quote.createdBy} /></div>
      <div id="references"><ShipmentReferenceEditor
        additionalReferences={storedAdditionalReferences((quote.shipment??quote).scheduleDetails)}
        shipperReference={quote.shipment ? quote.shipment.shipperReference : quote.shipperReference}
        poNumber={quote.shipment ? quote.shipment.poNumber : quote.poNumber}
        loadReleaseNumber={quote.shipment ? quote.shipment.loadReleaseNumber : quote.loadReleaseNumber}
        quoteNumber={effectiveCarrierReference(quote.shipment?.carrierQuoteNumberOverride ?? quote.carrierQuoteNumberOverride, rating?.rate.quoteNumber)}
        expirationDate={effectiveCarrierReference(quote.shipment?.carrierQuoteExpirationOverride ?? quote.carrierQuoteExpirationOverride, rating?.rate.expirationDate)}
        carrier={carrierDisplayName(quote.shipment || quote)} carrierOptions={carrierOptions} linehaulPickupNumber={quote.shipment ? quote.shipment.linehaulPickupNumber : quote.linehaulPickupNumber} proNumber={quote.shipment?.proNumber}
        editProNumber={false} saveAction={editable ? updateQuoteReferences.bind(null, quote.id) : undefined}
      /></div>
      <div id="alerts" className="cw-stack">
        {selectedAccessorials?.includes("hazmat") && <Panel title="Alerts"><p className="cw-alert">Hazardous material</p></Panel>}
        {editable && <Panel title="Quote Action"><QuoteStatusForm currentStatus={quote.status} action={updateQuoteStatus.bind(null, quote.id)} /></Panel>}
        {quote.cancellationReason && <Panel title="Cancellation Reason"><p className="cw-alert cw-preline">{quote.cancellationReason}</p></Panel>}
        {quote.status === "LOST" && <Panel title="Lost Rate"><p>{display(quote.lostRate)}</p></Panel>}
        {!editable && !quote.cancellationReason && quote.status !== "LOST" && <Panel title="Record Status"><p>{quote.shipment ? "Shipment created" : "Quote closed"}</p></Panel>}
      </div>
    </div>
    <CustomerNotesPanel notes={customerNotes}/>
    {quote.notes && quote.notes!==customerNotes && <Panel title="Quote Notes" icon="notes"><p className="cw-preline">{quote.notes}</p></Panel>}
    <div className="cw-grid-two">
      <StopAddressEditor title="First Pickup" kind="origin" details={stopDetails} {...origin} saveAction={editable ? updateQuoteStop.bind(null, quote.id, "origin") : undefined} />
      <StopAddressEditor title="Last Drop" kind="destination" details={stopDetails} {...destination} saveAction={editable ? updateQuoteStop.bind(null, quote.id, "destination") : undefined} />
    </div>
    <StopDetailPanels details={stopDetails} saveAction={editable ? updateQuoteStopDetails.bind(null, quote.id) : undefined}/>
    <StopSchedulePanels details={quote.shipment ? shipmentSchedule(quote.shipment) : quoteSchedule(quote.scheduleDetails, rating ? {pickupDate:rating.input.pickupDate,deliveryDate:rating.rate.deliveryDate,transit:rating.rate.transit} : undefined)} saveAction={editable ? updateQuoteSchedule.bind(null,quote.id) : undefined}/>
    <AccessorialPanels rating={rating} selectedAccessorials={selectedAccessorials}/>
    <div id="freight"><FreightTable freight={{...quote,hazmat:recordHazmat(quote.scheduleDetails)}} rating={rating} selectedAccessorials={selectedAccessorials}/></div>
    <div id="pricing"><PricingPanel addressChanged={addressChanged} freightChanged={carrierChanged} carrier={carrierName} tariff={shipmentTariff(quote.shipment??quote)} rating={rating} buy={quote.buyRate} sell={quote.sellRate} action={editable ? <Link className="cw-text-link" href={editHref + "#rating-pricing"}>Edit Pricing</Link> : null} /></div>
    <div id="activity"><Panel title="Activity Log" icon="activity"><ActivityList logs={quote.activityLogs} /></Panel></div>
    <RecordFooter createdAt={quote.createdAt} updatedAt={quote.updatedAt} />
  </div>;
}
