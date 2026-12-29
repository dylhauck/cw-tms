import TrackingUpdatesDialog from "@/components/operations/TrackingUpdatesDialog";
import ShipmentDocumentsDialog from "@/components/operations/ShipmentDocumentsDialog";
import {saveTrackingUpdate} from "@/app/dashboard/shipments/tracking-actions";
import {loadShipmentDocuments} from "@/lib/shipment-documents";
import RecordSelectionDialog from "@/components/operations/RecordSelectionDialog";
import {loadAssignmentOptions} from "@/lib/record-assignment-directory";
import {changeRecordSelection} from "@/app/dashboard/shipments/selection-actions";
import RecordActivityDialog from "@/components/operations/RecordActivityDialog";
import {loadRecordActivity} from "@/lib/record-activity";
import {ShipmentWorkspaceHeader,ShipmentWorkspaceNav,ShipmentWorkspaceSection,ShipmentRoute} from "@/components/operations/ShipmentWorkspace";
import {savedCommodityCatalog} from "@/lib/saved-commodity-catalog";
import {recordHazmat,itemHazmat} from "@/lib/commodity-hazmat";
import CustomerNotesPanel from "@/components/operations/CustomerNotesPanel";
import {customerNotesHistory,storedCustomerNotes} from "@/lib/customer-notes";
import {roadMileage} from "@/lib/road-mileage";
import QuotedShipmentView from "@/components/operations/QuotedShipmentView";
import FreightItemFields from "@/components/operations/FreightItemFields";
import ShipmentQuoteActions from "@/components/operations/ShipmentQuoteActions";
import { InlineShipmentSection } from "@/components/operations/InlineShipmentSection";
import { shipmentAccessorialGroups, shipmentAccessorialColumns, shipmentAccessorialCatalog } from "@/lib/shipment-accessorials";
import ShipmentPricing from "@/components/operations/ShipmentPricing";
import {pricingRows} from "@/lib/shipment-pricing";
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
import { LinehaulField } from "@/components/operations/LinehaulFields";
import { effectiveCarrierReference, carrierDisplayName, additionalReferenceFields, storedAdditionalReferences, shipmentTariff } from "@/lib/shipment-references";
import { savedRatingSchema } from "@/lib/rating/types";
import CancelShipmentForm from "@/components/CancelShipmentForm";
import ShipmentReferenceEditor from "@/components/operations/ShipmentReferenceEditor";
import StopAddressEditor from "@/components/operations/StopAddressEditor";
import StopSchedulePanels from "@/components/operations/StopSchedulePanels";
import { shipmentSchedule } from "@/lib/stop-schedule";
import { operationFlagKeys, operationFlags, storedOperationFlags } from "@/lib/operations-queues";
import StopDetailPanels from "@/components/operations/StopDetailPanels";
import { pickStopDetails } from "@/lib/stop-details";
import { recordStop, stopMatchesRatedAddress } from "@/lib/stop-address";
import { CustomerCard, Fields, FreightTable, Panel, RecordFooter, statusLabel } from "@/components/operations/RecordView";
import { cancelShipment, updateShipmentReferences, updateShipmentStop, updateShipment, updateShipmentStopDetails, updateShipmentSchedule, updateShipmentPricing, updateShipmentSection } from "../actions";

export default async function ShipmentDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { id } = await params;
  const shipment = await prisma.shipment.findFirst({
    where: { OR: [{ id }, { quoteId: id }] },
    include: { customer: {include:{activityLogs:customerNotesHistory}}, requestedBy: true, carrier: true, quote: { include: { requestedBy: true } }, assignedTo: true, createdBy: true,
      trackingEvents: { orderBy: [{ eventTime: "desc" }, {createdAt:"desc"}] } },
  });
  if (!shipment) return <QuotedShipmentView id={id}/>;
  const href = "/dashboard/shipments/" + (shipment.quoteId || shipment.id);
  const editing = (await searchParams).edit === "1";
  if (shipment.quoteId && id !== shipment.quoteId) redirect(href + (editing ? "?edit=1" : ""));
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
  const catalog=canEdit?await savedCommodityCatalog(editing?customers.map(c=>c.id):[shipment.customerId]):[];
  const carrierOptions = canEdit ? (await prisma.carrier.findMany({where:{isActive:true},orderBy:{name:"asc"},select:{name:true}})).map(c=>c.name) : [];
  const carrierName = carrierDisplayName(shipment);
  const linehaulStatus=shipment.status==="PICKED_UP"?"IN_TRANSIT":shipment.status;
  const linehaulStatusOptions=editableShipmentStatuses.filter(s=>s!=="COMPLETED"||process.env.CW_APPLY_COMPLETED_MIGRATION==="true"||process.env.CW_AUTO_MIGRATE==="true"||shipment.status==="COMPLETED");
  const linehaul={carrierName,status:linehaulStatus,linehaulPickupNumber:shipment.linehaulPickupNumber||"",proNumber:shipment.proNumber||""};
  const parsed = savedRatingSchema.safeParse(shipment.quote?.carrierRateDetails);
  const rating = parsed.success ? parsed.data : null;
  const flags = storedOperationFlags(shipment.scheduleDetails);
  const assignments=await loadAssignmentOptions(shipment,session.user.id);
  const stopDetails = pickStopDetails(shipment);
  const origin = recordStop(shipment, "origin");
  const destination = recordStop(shipment, "destination");
  const addressChanged = !!rating && (!stopMatchesRatedAddress(origin, rating.input.origin) || !stopMatchesRatedAddress(destination, rating.input.destination));
  const freightChanged = !!rating && (shipment.serviceType !== rating.input.serviceType || Number(shipment.pallets) !== rating.input.pallets || Number(shipment.weightLbs) !== rating.input.weightLbs || Number(shipment.freightClass) !== Number(rating.input.freightClass) || (shipment.nmfc || "") !== rating.input.nmfc || (shipment.description || "") !== rating.input.description || shipment.carrier?.scac?.toUpperCase() !== rating.rate.scac.toUpperCase());
  const selectedAccessorials = storedAccessorials(shipment.accessorials) ?? rating?.input.accessorials ?? null;
  const calculatedMiles=await roadMileage(origin,destination);
  const freight = {...shipment,miles:calculatedMiles};
  const freightRows = Array.isArray(shipment.freightItems) && shipment.freightItems.length ? shipment.freightItems as unknown as (typeof shipment)[] : [{...shipment,hazmat:recordHazmat(shipment.scheduleDetails)}];
  const shipmentFreightOptions = freightRows[0] as {stackable?:boolean};
  const stackable = shipmentFreightOptions.stackable===true;
  const itemFields = freightRows.map(r=>({pallets:String(r.pallets??""),pieces:String(r.pieces??""),pieceType:r.pieceType||"",weightLbs:String(r.weightLbs??""),freightClass:r.freightClass||"",nmfc:r.nmfc||"",lengthIn:String(r.lengthIn??""),widthIn:String(r.widthIn??""),heightIn:String(r.heightIn??""),description:r.description||"",hazmat:itemHazmat(r)}));
  const rateChanged = freightChanged || (!!rating && (Number(shipment.lengthIn) !== rating.input.lengthIn || Number(shipment.widthIn) !== rating.input.widthIn || Number(shipment.heightIn) !== rating.input.heightIn || JSON.stringify([...(selectedAccessorials || [])].sort()) !== JSON.stringify([...rating.input.accessorials].sort()) || shipmentDateInput(shipment.pickupDate) !== rating.input.pickupDate || shipment.customerId !== rating.input.customerId));
  const quoteNumber = effectiveCarrierReference(shipment.carrierQuoteNumberOverride ?? shipment.quote?.carrierQuoteNumberOverride, rating?.rate.quoteNumber);
  const expiration = effectiveCarrierReference(shipment.carrierQuoteExpirationOverride ?? shipment.quote?.carrierQuoteExpirationOverride, rating?.rate.expirationDate);
  const customerNotes = storedCustomerNotes(shipment.customer.activityLogs);
  const [activityEntries,shipmentDocuments]=await Promise.all([loadRecordActivity({shipmentId:shipment.id,quoteId:shipment.quoteId}),loadShipmentDocuments(shipment.id)]);
  const content = <>
    {editing && <input type="hidden" name="version" value={shipment.updatedAt.toISOString()} />}
    <ShipmentWorkspaceHeader editing={editing} number={shipment.shipmentNumber} serviceType={shipment.serviceType} status={shipment.status} actions={<>
      {editing ? <><Link className="cw-secondary" href={href}>Cancel</Link><button className="cw-primary" type="submit">Save Shipment</button></> : <>{canEdit && <Link className="cw-primary" href={href + "?edit=1"}>Edit Shipment</Link>}{canEdit && <CancelShipmentForm action={cancelShipment.bind(null, shipment.id)} />}</>}
    </>} />
    <ShipmentWorkspaceNav><RecordActivityDialog number={shipment.shipmentNumber} entries={activityEntries}/><RecordSelectionDialog number={shipment.shipmentNumber} category="assignment" selected={assignments.selected} options={assignments.options} readOnly={!canEdit||editing} changeAction={changeRecordSelection.bind(null,"shipment",shipment.id,"assignment")}/><RecordSelectionDialog number={shipment.shipmentNumber} category="alert" selected={flags.map(id=>({id,label:operationFlags[id]}))} options={operationFlagKeys.map(id=>({id,label:operationFlags[id]}))} readOnly={!canEdit||editing} readOnlyItems={[...(selectedAccessorials?.includes("hazmat")?["Hazardous Material"]:[]),...(shipment.status==="CANCELLED"?["Shipment cancelled"]:[])]} changeAction={changeRecordSelection.bind(null,"shipment",shipment.id,"alert")}/><TrackingUpdatesDialog number={shipment.shipmentNumber} details={shipmentSchedule(shipment)} origin={origin} destination={destination} originContact={{name:stopDetails.originContactName,phone:stopDetails.originContactPhone,email:stopDetails.originContactEmail}} destinationContact={{name:stopDetails.destinationContactName,phone:stopDetails.destinationContactPhone,email:stopDetails.destinationContactEmail}} pro={shipment.proNumber||""} pickup={shipment.linehaulPickupNumber||""} events={shipment.trackingEvents.map(event=>({id:event.id,status:event.status,location:event.location,description:event.description,eventTime:event.eventTime.toISOString()}))} version={shipment.updatedAt.toISOString()} readOnly={!canEdit||editing} saveAction={saveTrackingUpdate.bind(null,shipment.id)}/><a href="#pricing">Accounting</a>{editing ? <span className="cw-tool-disabled" title="Save or cancel editing first">Duplicate</span> : <Link href={"/dashboard/quotes/new?duplicateShipment=" + encodeURIComponent(shipment.id)}>Duplicate</Link>}<ShipmentDocumentsDialog id={shipment.id} number={shipment.shipmentNumber} documents={shipmentDocuments} readOnly={!canEdit||editing||!!user?.staffPermissions.some(p=>p.key==="MANAGE_DOCUMENTS"&&!p.enabled)}/></ShipmentWorkspaceNav>
    <ShipmentWorkspaceSection id="overview" icon="overview" title="Shipment Overview" description="Customer, references and operational requirements.">
    <div className="cw-workspace-overview"><div className="cw-workspace-overview-side">
      <div id="assignments">{editing ? <Panel title="Customer" icon="customer">
        <ShipmentCustomerFields customers={customers} contacts={contacts} customerId={shipment.customerId} requestedById={shipment.requestedById}/>
        <div className="cw-reference-inputs cw-stop-inputs cw-edit-gap">
          <label className="cw-stop-wide">Primary Assignee<select name="assignedToId" defaultValue={shipment.assignedToId||""}><option value="">Unassigned</option>{staff.map(s=><option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></label>
          {assignments.selected.length>1&&<p className="cw-muted cw-stop-wide">Additional staff: {assignments.selected.slice(1).map(p=>p.label).join(", ")}. Manage all assignments from the Assignments popup after saving.</p>}
          <label>Service Type<select name="serviceType" defaultValue={shipment.serviceType}>{Object.values(ServiceType).map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></label>
          <label>Status<LinehaulField field="status" statusOptions={linehaulStatusOptions}/></label>
        </div>
      </Panel> : <CustomerCard customer={shipment.customer} contact={shipment.requestedBy} assignedTo={shipment.assignedTo} assignedNames={assignments.selected.map(p=>p.label)} createdBy={shipment.createdBy}/>}</div>
      <div id="alerts">      <Panel title="Alerts">
        {selectedAccessorials?.includes("hazmat") && !flags.includes("hazardousMaterial") && <p className="cw-alert">Hazardous Material</p>}
        {shipment.status === "CANCELLED" && <p className="cw-alert">Shipment cancelled</p>}
        {editing ? <div className="cw-edit-accessorials cw-operation-flags">
          <input type="hidden" name="operationsFlagsPresent" value="1"/>
          {operationFlagKeys.filter(key=>key!=="pickupSecondAttempt"&&key!=="pickupThirdAttempt").map(key=><label key={key}><input type="checkbox" name="operationFlag" value={key} defaultChecked={flags.includes(key)}/><span>{operationFlags[key]}</span></label>)}
          <label className="cw-operation-attempt">Pickup attempt<select name="operationFlag" defaultValue={flags.includes("pickupThirdAttempt")?"pickupThirdAttempt":flags.includes("pickupSecondAttempt")?"pickupSecondAttempt":"none"}><option value="none">First / not rescheduled</option><option value="pickupSecondAttempt">Rescheduled Pickup Second Attempt</option><option value="pickupThirdAttempt">Rescheduled Pickup Third Attempt</option></select></label>
        </div> : <>
          {flags.map(key=><p key={key} className="cw-muted">{operationFlags[key]}</p>)}
          {!flags.length && !selectedAccessorials?.includes("hazmat") && shipment.status !== "CANCELLED" && <p className="cw-muted">No recorded alerts.</p>}
        </>}
      </Panel></div>
    </div>
      <div id="references">{editing ? <Panel title="Shipment References" icon="references"><div className="cw-reference-inputs">
        <label>Shipper Reference<input name="shipperReference" maxLength={150} defaultValue={shipment.shipperReference||""}/></label>
        <label>Purchase Order<input name="poNumber" maxLength={150} defaultValue={shipment.poNumber||""}/></label>
        <label>Load Release Number<input name="loadReleaseNumber" maxLength={150} defaultValue={shipment.loadReleaseNumber||""}/></label>
        {additionalReferenceFields.filter(({key})=>key!=="tariff").map(({key,label})=><label key={key}>{label}<input name={key} maxLength={150} defaultValue={storedAdditionalReferences(shipment.scheduleDetails)[key]??""}/></label>)}
        <label>Quote Number<input name="carrierQuoteNumber" maxLength={150} defaultValue={quoteNumber}/></label>
        <label>Quote Expiration Date<input type="date" name="carrierQuoteExpiration" defaultValue={expiration}/></label>
        <label>Declared Value ($)<input name="declaredValue" type="number" min="0" max="9999999999.99" step="0.01" defaultValue={shipment.declaredValue?.toString()??""}/></label>
      </div><div className="cw-reference-carrier cw-reference-inputs cw-reference-inline-carrier">
        <label>Carrier<LinehaulField field="carrierName" options={carrierOptions}/></label>
        <label>Linehaul Pickup Number<LinehaulField field="linehaulPickupNumber"/></label>
        <label>PRO Number<LinehaulField field="proNumber"/></label>
      </div></Panel> : <ShipmentReferenceEditor additionalReferences={storedAdditionalReferences(shipment.scheduleDetails)} shipperReference={shipment.shipperReference} poNumber={shipment.poNumber} loadReleaseNumber={shipment.loadReleaseNumber} quoteNumber={quoteNumber} expirationDate={expiration} declaredValue={shipment.declaredValue?.toString()??null} carrier={carrierName} carrierOptions={carrierOptions} linehaulPickupNumber={shipment.linehaulPickupNumber} proNumber={shipment.proNumber} saveAction={canEdit ? updateShipmentReferences.bind(null,shipment.id) : undefined}/>}</div>
    </div>
    <CustomerNotesPanel notes={customerNotes} />
    {(editing || (shipment.notes && shipment.notes!==customerNotes)) && <Panel title="Shipment Notes" icon="notes">{editing ? <label className="cw-edit-notes">Notes<textarea name="notes" rows={3} maxLength={10000} defaultValue={shipment.notes||""}/></label> : <p className="cw-preline">{shipment.notes}</p>}</Panel>}
    </ShipmentWorkspaceSection>
    <ShipmentWorkspaceSection id="route" icon="route" title="Route & Schedule" description="Keep the address, contact, timing and instructions for each stop together.">
      <ShipmentRoute pickup={<>
        {editing ? <StopFields title="First Pickup" prefix="origin" stop={origin} details={stopDetails}/> : <StopAddressEditor title="First Pickup" kind="origin" details={stopDetails} {...origin} saveAction={canEdit ? updateShipmentStop.bind(null,shipment.id,"origin") : undefined}/>}
        <StopSchedulePanels only="pickup" details={shipmentSchedule(shipment)} fullEdit={editing} saveAction={!editing && canEdit ? updateShipmentSchedule.bind(null,shipment.id) : undefined}/>
        <StopDetailPanels only="origin" details={stopDetails} fullEdit={editing} saveAction={!editing && canEdit ? updateShipmentStopDetails.bind(null,shipment.id) : undefined}/>
      </>} delivery={<>
        {editing ? <StopFields title="Last Drop" prefix="destination" stop={destination} details={stopDetails}/> : <StopAddressEditor title="Last Drop" kind="destination" details={stopDetails} {...destination} saveAction={canEdit ? updateShipmentStop.bind(null,shipment.id,"destination") : undefined}/>}
        <StopSchedulePanels only="delivery" details={shipmentSchedule(shipment)} fullEdit={editing} saveAction={!editing && canEdit ? updateShipmentSchedule.bind(null,shipment.id) : undefined}/>
        <StopDetailPanels only="destination" details={stopDetails} fullEdit={editing} saveAction={!editing && canEdit ? updateShipmentStopDetails.bind(null,shipment.id) : undefined}/>
      </>}/>
    </ShipmentWorkspaceSection>
    <ShipmentWorkspaceSection id="freight" icon="freight" title="Freight & Handling" description="Shipment accessorials, line items and handling requirements.">
    {editing ? <AccessorialFields selected={selectedAccessorials||[]}/> : <div className="cw-grid-three cw-accessorial-panels">{shipmentAccessorialGroups().map((group,index)=><InlineShipmentSection key={group.title+shipment.updatedAt.toISOString()} title={group.title} version={shipment.updatedAt.toISOString()} saveAction={canEdit?updateShipmentSection.bind(null,shipment.id,(["pickup","shipment","delivery"] as const)[index]):undefined} view={group.keys.some(k=>selectedAccessorials?.includes(k))?<div className="cw-accessorial-columns">{shipmentAccessorialColumns(group.keys.filter(k=>selectedAccessorials?.includes(k))).map(column=><ul className="cw-accessorial-list" key={column[0]}>{column.map(k=><li key={k}>{shipmentAccessorialCatalog[k].label}</li>)}</ul>)}</div>:<p className="cw-muted">{selectedAccessorials?"None selected":"Not recorded"}</p>} fields={<div className="cw-accessorial-columns">{shipmentAccessorialColumns(group.keys).map(column=><div className="cw-edit-accessorials" key={column[0]}>{column.map(k=><label key={k}><input type="checkbox" name="accessorial" value={k} defaultChecked={selectedAccessorials?.includes(k)}/><span>{shipmentAccessorialCatalog[k].label}</span></label>)}</div>)}</div>}/>)}</div>}
    <div>{editing ? <Panel title="Items to Ship" icon="freight"><FreightItemFields catalog={catalog} customerId={shipment.customerId} initial={itemFields} miles={String(freight.miles??"")} stackable={stackable}/></Panel> : <InlineShipmentSection key={shipment.updatedAt.toISOString()} title="Items to Ship" freight version={shipment.updatedAt.toISOString()} saveAction={canEdit?updateShipmentSection.bind(null,shipment.id,"freight"):undefined} view={<><FreightTable freight={{...freight,stackable}} items={freightRows} rating={rating} selectedAccessorials={selectedAccessorials} bare/></>} fields={<><FreightItemFields catalog={catalog} customerId={shipment.customerId} initial={itemFields} miles={String(freight.miles??"")} stackable={stackable}/></>}/>}</div>
    </ShipmentWorkspaceSection>
    <ShipmentWorkspaceSection id="pricing" icon="pricing" title="Carrier & Pricing" description="Quote options, linehaul charges and shipment margins.">
    <ShipmentQuoteActions shipmentId={shipment.id} editing={editing} disabled={shipment.status==="CANCELLED"}/>
    <div><ShipmentPricing key={shipment.updatedAt.toISOString()} initial={pricingRows(shipment.pricingDetails,shipment.buyRate?.toString()||"",shipment.sellRate?.toString()||"")} carrier={carrierName||""} tariff={shipmentTariff(shipment)} savedTariff={storedAdditionalReferences(shipment.scheduleDetails).tariff??""} status={linehaulStatus} statusOptions={linehaulStatusOptions} carrierOptions={carrierOptions} pro={shipment.proNumber||""} pickup={shipment.linehaulPickupNumber||""} fullEdit={editing} warning={addressChanged||rateChanged} version={shipment.updatedAt.toISOString()} saveAction={!editing&&canEdit?updateShipmentPricing.bind(null,shipment.id):undefined}/></div>
    </ShipmentWorkspaceSection>
    <RecordFooter createdAt={shipment.createdAt} updatedAt={shipment.updatedAt} />
  </>;
  return <div id="record-top" className="cw-record cw-shipment-workspace">{editing ? <ShipmentEditForm action={updateShipment.bind(null,shipment.id)} returnHref={href} linehaul={linehaul} customerId={shipment.customerId}>{content}</ShipmentEditForm> : content}</div>;
}
