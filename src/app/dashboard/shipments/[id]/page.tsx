import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ServiceType, PieceType } from "@/generated/prisma/enums";
import { editableShipmentStatuses, shipmentDateInput, storedAccessorials } from "@/lib/shipment-edit";
import ShipmentEditForm from "@/components/operations/ShipmentEditForm";
import ShipmentCustomerFields from "@/components/operations/ShipmentCustomerFields";
import { StopFields, AccessorialFields } from "@/components/operations/ShipmentFullEditFields";
import CarrierNameField from "@/components/operations/CarrierNameField";
import { effectiveCarrierReference, carrierDisplayName } from "@/lib/shipment-references";
import { savedRatingSchema } from "@/lib/rating/types";
import CancelShipmentForm from "@/components/CancelShipmentForm";
import ShipmentReferenceEditor from "@/components/operations/ShipmentReferenceEditor";
import StopAddressEditor from "@/components/operations/StopAddressEditor";
import StopDetailPanels from "@/components/operations/StopDetailPanels";
import { pickStopDetails } from "@/lib/stop-details";
import { recordStop, stopMatchesRatedAddress } from "@/lib/stop-address";
import { AccessorialPanels, ActivityList, CustomerCard, dateOnly, dateTime, display, Fields, FreightTable, Panel, PricingPanel, RecordFooter, RecordHeader, RecordToolbar, statusLabel } from "@/components/operations/RecordView";
import { cancelShipment, updateShipmentReferences, updateShipmentStop, updateShipment, updateShipmentStopDetails } from "../actions";

export default async function ShipmentDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { id } = await params;
  const shipment = await prisma.shipment.findUnique({
    where: { id },
    include: { customer: true, requestedBy: true, carrier: true, quote: { include: { requestedBy: true } }, assignedTo: true, createdBy: true,
      trackingEvents: { orderBy: { eventTime: "desc" } }, documents: true, activityLogs: { orderBy: { createdAt: "desc" } } },
  });
  if (!shipment) notFound();
  const href = "/dashboard/shipments/" + shipment.id;
  const editing = (await searchParams).edit === "1";
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.userType !== "STAFF") redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  const canEdit = !!user?.isActive && user.userType === "STAFF" && !user.staffPermissions.some(p => p.key === "MANAGE_SHIPMENTS" && !p.enabled) && shipment.status !== "CANCELLED";
  if (editing && !canEdit) redirect(href);
  const [customers, contacts, staff] = editing ? await Promise.all([
    prisma.customer.findMany({orderBy:{name:"asc"},select:{id:true,name:true}}),
    prisma.user.findMany({where:{userType:"CUSTOMER",OR:[{isActive:true},{id:shipment.requestedById || ""}]},select:{id:true,firstName:true,lastName:true,customerId:true}}),
    prisma.user.findMany({where:{userType:"STAFF",OR:[{isActive:true},{id:shipment.assignedToId || ""}]},orderBy:{lastName:"asc"},select:{id:true,firstName:true,lastName:true}}),
  ]) : [[],[],[]];
  const carrierOptions = canEdit ? (await prisma.carrier.findMany({where:{isActive:true},orderBy:{name:"asc"},select:{name:true}})).map(c=>c.name) : [];
  const carrierName = carrierDisplayName(shipment);
  const parsed = savedRatingSchema.safeParse(shipment.quote?.carrierRateDetails);
  const rating = parsed.success ? parsed.data : null;
  const stopDetails = pickStopDetails(shipment);
  const origin = recordStop(shipment, "origin");
  const destination = recordStop(shipment, "destination");
  const addressChanged = !!rating && (!stopMatchesRatedAddress(origin, rating.input.origin) || !stopMatchesRatedAddress(destination, rating.input.destination));
  const freightChanged = !!rating && (shipment.serviceType !== rating.input.serviceType || Number(shipment.pallets) !== rating.input.pallets || Number(shipment.weightLbs) !== rating.input.weightLbs || Number(shipment.freightClass) !== Number(rating.input.freightClass) || (shipment.nmfc || "") !== rating.input.nmfc || (shipment.description || "") !== rating.input.description || shipment.carrier?.scac?.toUpperCase() !== rating.rate.scac.toUpperCase());
  const selectedAccessorials = storedAccessorials(shipment.accessorials) ?? rating?.input.accessorials ?? null;
  const freight = shipment;
  const rateChanged = freightChanged || (!!rating && (Number(shipment.lengthIn) !== rating.input.lengthIn || Number(shipment.widthIn) !== rating.input.widthIn || Number(shipment.heightIn) !== rating.input.heightIn || JSON.stringify([...(selectedAccessorials || [])].sort()) !== JSON.stringify([...rating.input.accessorials].sort()) || shipmentDateInput(shipment.pickupDate) !== rating.input.pickupDate || shipment.customerId !== rating.input.customerId));
  const quoteNumber = effectiveCarrierReference(shipment.carrierQuoteNumberOverride ?? shipment.quote?.carrierQuoteNumberOverride, rating?.rate.quoteNumber);
  const expiration = effectiveCarrierReference(shipment.carrierQuoteExpirationOverride ?? shipment.quote?.carrierQuoteExpirationOverride, rating?.rate.expirationDate);
  const content = <>
    {editing && <input type="hidden" name="version" value={shipment.updatedAt.toISOString()} />}
    <RecordHeader kind="Shipment" number={shipment.shipmentNumber} serviceType={shipment.serviceType} status={shipment.status} actions={<>
      {editing ? <><Link className="cw-secondary" href={href}>Cancel</Link><button className="cw-primary" type="submit">Save Shipment</button></> : <>{canEdit && <Link className="cw-primary" href={href + "?edit=1"}>Edit Shipment</Link>}{canEdit && <CancelShipmentForm action={cancelShipment.bind(null, shipment.id)} />}</>}
    </>} />
    <RecordToolbar backHref="/dashboard/shipments"><a href="#activity">Activity Log <span>{shipment.activityLogs.length}</span></a><a href="#assignments">Assignments</a><a href="#alerts">Alerts</a><a href="#tracking">Tracking Updates</a><a href="#pricing">Accounting</a>{editing ? <span className="cw-tool-disabled" title="Save or cancel editing first">Duplicate</span> : <Link href={"/dashboard/quotes/new?duplicateShipment=" + encodeURIComponent(shipment.id)}>Duplicate</Link>}<a href="#documents">Documents <span>{shipment.documents.length}</span></a></RecordToolbar>
    <div className="cw-grid-overview">
      <div id="assignments">{editing ? <Panel title="Customer" icon="customer">
        <ShipmentCustomerFields customers={customers} contacts={contacts} customerId={shipment.customerId} requestedById={shipment.requestedById}/>
        <div className="cw-reference-inputs cw-stop-inputs cw-edit-gap">
          <label className="cw-stop-wide">Assigned To<select name="assignedToId" defaultValue={shipment.assignedToId||""}><option value="">Unassigned</option>{staff.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>
          <label>Service Type<select name="serviceType" defaultValue={shipment.serviceType}>{Object.values(ServiceType).map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></label>
          <label>Status<select name="status" defaultValue={shipment.status==="PICKED_UP"?"IN_TRANSIT":shipment.status}>{editableShipmentStatuses.map(s=><option key={s} value={s}>{statusLabel(s)}</option>)}</select></label>
        </div>
      </Panel> : <CustomerCard customer={shipment.customer} contact={shipment.requestedBy} assignedTo={shipment.assignedTo} createdBy={shipment.createdBy}/>}</div>
      <div id="references">{editing ? <Panel title="Shipment References" icon="references"><div className="cw-reference-inputs">
        <label>Shipper Reference<input name="shipperReference" maxLength={150} defaultValue={shipment.shipperReference||""}/></label>
        <label>Purchase Order<input name="poNumber" maxLength={150} defaultValue={shipment.poNumber||""}/></label>
        <label>Load Release Number<input name="loadReleaseNumber" maxLength={150} defaultValue={shipment.loadReleaseNumber||""}/></label>
        <label>Quote Number<input name="carrierQuoteNumber" maxLength={150} defaultValue={quoteNumber}/></label>
        <label>Quote Expiration Date<input type="date" name="carrierQuoteExpiration" defaultValue={expiration}/></label>
      </div><div className="cw-reference-carrier cw-reference-inputs cw-reference-inline-carrier">
        <CarrierNameField name={carrierName} options={carrierOptions}/>
        <label>Linehaul Pickup Number<input name="linehaulPickupNumber" maxLength={150} defaultValue={shipment.linehaulPickupNumber||""}/></label>
        <label>PRO Number<input name="proNumber" maxLength={150} defaultValue={shipment.proNumber||""}/></label>
      </div></Panel> : <ShipmentReferenceEditor shipperReference={shipment.shipperReference} poNumber={shipment.poNumber} loadReleaseNumber={shipment.loadReleaseNumber} quoteNumber={quoteNumber} expirationDate={expiration} carrier={carrierName} carrierOptions={carrierOptions} linehaulPickupNumber={shipment.linehaulPickupNumber} proNumber={shipment.proNumber} saveAction={canEdit ? updateShipmentReferences.bind(null,shipment.id) : undefined}/>}</div>
      <div id="alerts">      <Panel title="Alerts">
        {selectedAccessorials?.includes("hazmat") && <p className="cw-alert">Hazardous material</p>}
        {shipment.status === "CANCELLED" && <p className="cw-alert">Shipment cancelled</p>}
        {!selectedAccessorials?.includes("hazmat") && shipment.status !== "CANCELLED" && <p className="cw-muted">No recorded alerts.</p>}
      </Panel></div>
    </div>
    <Panel title="Customer Notes" icon="notes">{editing ? <label className="cw-edit-notes">Notes<textarea name="notes" rows={3} maxLength={10000} defaultValue={shipment.notes||""}/></label> : <p className="cw-preline">{shipment.notes || "No notes added."}</p>}</Panel>
    <div className="cw-grid-two">
      {editing ? <><StopFields title="First Pickup" prefix="origin" stop={origin} details={stopDetails}/><StopFields title="Last Drop" prefix="destination" stop={destination} details={stopDetails}/></> : <>
        <StopAddressEditor title="First Pickup" kind="origin" details={stopDetails} {...origin} saveAction={canEdit ? updateShipmentStop.bind(null,shipment.id,"origin") : undefined}/>
        <StopAddressEditor title="Last Drop" kind="destination" details={stopDetails} {...destination} saveAction={canEdit ? updateShipmentStop.bind(null,shipment.id,"destination") : undefined}/>
      </>}
    </div>
    <StopDetailPanels details={stopDetails} fullEdit={editing} saveAction={!editing && canEdit ? updateShipmentStopDetails.bind(null,shipment.id) : undefined}/>
    <div className="cw-grid-two">
      <Panel title="Pickup Information" icon="dates">{editing ? <div className="cw-reference-inputs cw-stop-inputs"><label>Scheduled pickup date<input type="date" name="pickupDate" defaultValue={shipmentDateInput(shipment.pickupDate)}/></label><label>Actual pickup date<input type="date" name="actualPickup" defaultValue={shipmentDateInput(shipment.actualPickup)}/></label></div> : <Fields items={[["Scheduled pickup date",dateOnly(shipment.pickupDate)],["Actual pickup",dateTime(shipment.actualPickup)],["Advertised transit",display(rating?.rate.transit)]]}/>}</Panel>
      <Panel title="Delivery Information" icon="dates">{editing ? <div className="cw-reference-inputs cw-stop-inputs"><label>Scheduled delivery date<input type="date" name="deliveryDate" defaultValue={shipmentDateInput(shipment.deliveryDate)}/></label><label>Actual delivery date<input type="date" name="actualDelivery" defaultValue={shipmentDateInput(shipment.actualDelivery)}/></label></div> : <Fields items={[["Scheduled delivery date",dateOnly(shipment.deliveryDate)],["Actual delivery",dateTime(shipment.actualDelivery)],["Carrier estimated delivery",display(rating?.rate.deliveryDate)]]}/>}</Panel>
    </div>
    {editing ? <AccessorialFields selected={selectedAccessorials||[]}/> : <AccessorialPanels rating={rating} selectedAccessorials={selectedAccessorials}/>}
    <div id="freight">{editing ? <Panel title="Items to Ship" icon="freight"><div className="cw-reference-inputs">
      <label>Pallets<input name="pallets" type="number" min="0" step="1" defaultValue={shipment.pallets??""}/></label>
      <label>Pieces<input name="pieces" type="number" min="0" step="1" defaultValue={shipment.pieces??""}/></label>
      <label>Piece Type<select name="pieceType" defaultValue={shipment.pieceType||""}><option value="">Not set</option>{Object.values(PieceType).map(s=><option key={s} value={s}>{s}</option>)}</select></label>
      <label>Total Weight (lb)<input name="weightLbs" type="number" min="0" step="any" defaultValue={shipment.weightLbs?.toString()||""}/></label>
      <label>Freight Class<input name="freightClass" maxLength={30} defaultValue={shipment.freightClass||""}/></label>
      <label>NMFC<input name="nmfc" maxLength={50} defaultValue={shipment.nmfc||""}/></label>
      {([["lengthIn","Length (in)"],["widthIn","Width (in)"],["heightIn","Height (in)"]] as const).map(([key,label])=><label key={key}>{label}<input name={key} type="number" min="0" step="any" defaultValue={shipment[key]?.toString()||""}/></label>)}
      <label>Mileage<input name="miles" type="number" min="0" step="1" defaultValue={shipment.miles??""}/></label>
      <label className="cw-stop-wide">Description<textarea name="description" rows={2} maxLength={2000} defaultValue={shipment.description||""}/></label>
    </div></Panel> : <FreightTable freight={freight} rating={rating} selectedAccessorials={selectedAccessorials}/>}</div>
    <div id="pricing">{editing ? <Panel title="Cost Calculations" icon="pricing"><div className="cw-reference-inputs cw-stop-inputs">
      <label>Buy Rate ($)<input name="buyRate" type="number" min="0" step="0.01" defaultValue={shipment.buyRate?.toString()||""}/></label>
      <label>Sell Rate ($)<input name="sellRate" type="number" min="0" step="0.01" defaultValue={shipment.sellRate?.toString()||""}/></label>
    </div><p className="cw-muted cw-pricing-note">Changing shipment details may affect the original carrier rate. Verify pricing before tendering.</p></Panel> : <PricingPanel addressChanged={addressChanged} freightChanged={rateChanged} carrier={carrierName} rating={rating} buy={shipment.buyRate} sell={shipment.sellRate}/>}</div>
    <div id="tracking"><Panel title="Tracking Updates" icon="activity">
      {shipment.trackingEvents.length ? <div className="cw-table-scroll"><table className="cw-table"><thead><tr><th>Status</th><th>Location</th><th>Description</th><th>Date / Time</th></tr></thead><tbody>{shipment.trackingEvents.map(event => <tr key={event.id}><td>{statusLabel(event.status)}</td><td>{display(event.location)}</td><td>{display(event.description)}</td><td>{dateTime(event.eventTime)}</td></tr>)}</tbody></table></div> : <p className="cw-muted">No tracking events yet.</p>}
    </Panel></div>
    <div id="documents"><Panel title="Documents" icon="references">
      {shipment.documents.length ? <div className="cw-table-scroll"><table className="cw-table"><thead><tr><th>Type</th><th>File name</th><th>Added</th></tr></thead><tbody>{shipment.documents.map(doc => <tr key={doc.id}><td>{doc.type.replaceAll("_", " ")}</td><td>{doc.fileName}</td><td>{dateTime(doc.createdAt)}</td></tr>)}</tbody></table></div> : <p className="cw-muted">No documents recorded.</p>}
    </Panel></div>
    <div id="activity"><Panel title="Activity Log" icon="activity"><ActivityList logs={shipment.activityLogs} /></Panel></div>
    <RecordFooter createdAt={shipment.createdAt} updatedAt={shipment.updatedAt} />
  </>;
  return <div id="record-top" className="cw-record">{editing ? <ShipmentEditForm action={updateShipment.bind(null,shipment.id)} returnHref={href}>{content}</ShipmentEditForm> : content}</div>;
}
