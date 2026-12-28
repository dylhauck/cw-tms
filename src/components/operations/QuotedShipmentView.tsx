import {ShipmentWorkspaceHeader,ShipmentWorkspaceNav,ShipmentWorkspaceSection,ShipmentRoute} from "@/components/operations/ShipmentWorkspace";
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
import { AccessorialPanels, ActivityList, CustomerCard, display, FreightTable, Panel, PricingPanel, RecordFooter,  } from "@/components/operations/RecordView";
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
  return <div id="record-top" className="cw-record cw-shipment-workspace">
    <ShipmentWorkspaceHeader backHref="/dashboard/quotes" number={quote.quoteNumber} serviceType={quote.serviceType} status={quote.status} actions={
      quote.shipment ? <Link className="cw-primary" href={"/dashboard/shipments/" + quote.shipment.id}>View Shipment</Link> :
      editable ? <Link className="cw-primary" href={editHref}>Edit Shipment</Link> : null
    } />
    <ShipmentWorkspaceNav><a href="#activity">Activity Log <span>{quote.activityLogs.length}</span></a><a href="#assignments">Assignments</a><a href="#alerts">Alerts</a><button type="button" className="cw-tool-disabled" disabled>Tracking Updates</button><a href="#pricing">Accounting</a><button type="button" className="cw-tool-disabled" disabled>Duplicate</button><button type="button" className="cw-tool-disabled" disabled>Documents</button></ShipmentWorkspaceNav>
    <ShipmentWorkspaceSection id="overview" icon="overview" title="Shipment Overview" description="Customer, references and operational requirements.">
    <div className="cw-workspace-overview"><div className="cw-workspace-overview-side">
      <div id="assignments"><CustomerCard customer={quote.customer} contact={quote.requestedBy} assignedTo={quote.assignedTo} createdBy={quote.createdBy} /></div>
      <div id="alerts" className="cw-stack">
        {selectedAccessorials?.includes("hazmat") && <Panel title="Alerts"><p className="cw-alert">Hazardous material</p></Panel>}
        {editable && <Panel title="Quote Action"><QuoteStatusForm currentStatus={quote.status} action={updateQuoteStatus.bind(null, quote.id)} /></Panel>}
        {quote.cancellationReason && <Panel title="Cancellation Reason"><p className="cw-alert cw-preline">{quote.cancellationReason}</p></Panel>}
        {quote.status === "LOST" && <Panel title="Lost Rate"><p>{display(quote.lostRate)}</p></Panel>}
        {!editable && !quote.cancellationReason && quote.status !== "LOST" && <Panel title="Record Status"><p>{quote.shipment ? "Shipment created" : "Quote closed"}</p></Panel>}
      </div>
    </div>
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
    </div>
    <CustomerNotesPanel notes={customerNotes}/>
    {quote.notes && quote.notes!==customerNotes && <Panel title="Quote Notes" icon="notes"><p className="cw-preline">{quote.notes}</p></Panel>}
    </ShipmentWorkspaceSection>
    <ShipmentWorkspaceSection id="route" icon="route" title="Route & Schedule" description="Keep the address, contact, timing and instructions for each stop together.">
      <ShipmentRoute pickup={<>
        <StopAddressEditor title="First Pickup" kind="origin" details={stopDetails} {...origin} saveAction={editable ? updateQuoteStop.bind(null, quote.id, "origin") : undefined}/>
        <StopSchedulePanels only="pickup" details={quote.shipment ? shipmentSchedule(quote.shipment) : quoteSchedule(quote.scheduleDetails, rating ? {pickupDate:rating.input.pickupDate,deliveryDate:rating.rate.deliveryDate,transit:rating.rate.transit} : undefined)} saveAction={editable ? updateQuoteSchedule.bind(null,quote.id) : undefined}/>
        <StopDetailPanels only="origin" details={stopDetails} saveAction={editable ? updateQuoteStopDetails.bind(null, quote.id) : undefined}/>
      </>} delivery={<>
        <StopAddressEditor title="Last Drop" kind="destination" details={stopDetails} {...destination} saveAction={editable ? updateQuoteStop.bind(null, quote.id, "destination") : undefined}/>
        <StopSchedulePanels only="delivery" details={quote.shipment ? shipmentSchedule(quote.shipment) : quoteSchedule(quote.scheduleDetails, rating ? {pickupDate:rating.input.pickupDate,deliveryDate:rating.rate.deliveryDate,transit:rating.rate.transit} : undefined)} saveAction={editable ? updateQuoteSchedule.bind(null,quote.id) : undefined}/>
        <StopDetailPanels only="destination" details={stopDetails} saveAction={editable ? updateQuoteStopDetails.bind(null, quote.id) : undefined}/>
      </>}/>
    </ShipmentWorkspaceSection>
    <ShipmentWorkspaceSection id="freight" icon="freight" title="Freight & Handling" description="Shipment accessorials, line items and handling requirements.">
    <AccessorialPanels rating={rating} selectedAccessorials={selectedAccessorials}/>
    <div><FreightTable freight={{...quote,hazmat:recordHazmat(quote.scheduleDetails)}} rating={rating} selectedAccessorials={selectedAccessorials}/></div>
    </ShipmentWorkspaceSection>
    <ShipmentWorkspaceSection id="pricing" icon="pricing" title="Carrier & Pricing" description="Carrier rating and shipment margins."><div><PricingPanel addressChanged={addressChanged} freightChanged={carrierChanged} carrier={carrierName} tariff={shipmentTariff(quote.shipment??quote)} rating={rating} buy={quote.buyRate} sell={quote.sellRate} action={editable ? <Link className="cw-text-link" href={editHref + "#rating-pricing"}>Edit Pricing</Link> : null} /></div>
    </ShipmentWorkspaceSection>
    <ShipmentWorkspaceSection id="activity" icon="activity" title="Record Activity"><Panel title="Activity Log" icon="activity"><ActivityList logs={quote.activityLogs} /></Panel></ShipmentWorkspaceSection>
    <RecordFooter createdAt={quote.createdAt} updatedAt={quote.updatedAt} />
  </div>;
}
