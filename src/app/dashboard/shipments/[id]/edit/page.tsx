import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";
import { ServiceType, PieceType } from "@/generated/prisma/enums";
import { shipmentDateInput } from "@/lib/shipment-edit";
import { Panel } from "@/components/operations/RecordView";
import ShipmentEditForm from "@/components/operations/ShipmentEditForm";
import { updateShipment } from "../../actions";

export default async function EditShipmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.userType !== "STAFF") redirect("/login");
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, include: { staffPermissions: true } });
  if (!user?.isActive || user.userType !== "STAFF" || user.staffPermissions.some(p => p.key === "MANAGE_SHIPMENTS" && !p.enabled)) redirect("/dashboard/shipments");
  const shipment = await prisma.shipment.findUnique({ where: { id }, include: { customer: true } });
  if (!shipment) notFound();
  const href = "/dashboard/shipments/" + shipment.id;
  if (shipment.status === "CANCELLED") redirect(href);
  const [carriers, staff] = await Promise.all([
    prisma.carrier.findMany({ where: { OR: [{ isActive: true }, ...(shipment.carrierId ? [{ id: shipment.carrierId }] : [])] }, orderBy: { name: "asc" }, select: { id: true, name: true, isActive: true } }),
    prisma.user.findMany({ where: { userType: "STAFF", OR: [{ isActive: true }, ...(shipment.assignedToId ? [{ id: shipment.assignedToId }] : [])] }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true, isActive: true } }),
  ]);
  return <div className="cw-record">
    <div className="cw-record-title"><Link href={href} className="cw-back"><ArrowLeft size={15} /> Return to shipment</Link><h1>Edit Shipment: {shipment.shipmentNumber}</h1></div>
    <ShipmentEditForm action={updateShipment.bind(null, shipment.id)} returnHref={href}>
      <div className="cw-grid-two">
        <Panel title="Shipment Information" icon="references">
          <div className="cw-reference-inputs cw-stop-inputs">
            <label>Customer<input readOnly value={shipment.customer.name} /></label>
            <label>Service Type<select name="serviceType" defaultValue={shipment.serviceType}>{Object.values(ServiceType).map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
            <label>Carrier<select name="carrierId" defaultValue={shipment.carrierId || ""}><option value="">Unassigned</option>{carriers.map(carrier => <option key={carrier.id} value={carrier.id}>{carrier.name}{carrier.isActive ? "" : " (inactive)"}</option>)}</select></label>
            <label>Assigned To<select name="assignedToId" defaultValue={shipment.assignedToId || ""}><option value="">Unassigned</option>{staff.map(person => <option key={person.id} value={person.id}>{person.firstName} {person.lastName}{person.isActive ? "" : " (inactive)"}</option>)}</select></label>
          </div>
        </Panel>
        <Panel title="Pickup & Delivery Schedule" icon="dates">
          <div className="cw-reference-inputs cw-stop-inputs">
            <label>Scheduled Pickup<input type="date" name="pickupDate" defaultValue={shipmentDateInput(shipment.pickupDate)} /></label>
            <label>Scheduled Delivery<input type="date" name="deliveryDate" defaultValue={shipmentDateInput(shipment.deliveryDate)} /></label>
          </div>
          <p className="cw-muted cw-pricing-note">Actual pickup and delivery timestamps are not changed by this form.</p>
        </Panel>
      </div>
      <Panel title="Items to Ship" icon="freight">
        <div className="cw-reference-inputs">
          <label>Pallets<input name="pallets" type="number" min="0" step="1" defaultValue={shipment.pallets ?? ""} /></label>
          <label>Pieces<input name="pieces" type="number" min="0" step="1" defaultValue={shipment.pieces ?? ""} /></label>
          <label>Piece Type<select name="pieceType" defaultValue={shipment.pieceType || ""}><option value="">Not set</option>{Object.values(PieceType).map(value => <option key={value} value={value}>{value}</option>)}</select></label>
          <label>Total Weight (lb)<input name="weightLbs" type="number" min="0" step="any" defaultValue={shipment.weightLbs?.toString() || ""} /></label>
          <label>Freight Class<input name="freightClass" maxLength={30} defaultValue={shipment.freightClass || ""} /></label>
          <label>NMFC<input name="nmfc" maxLength={50} defaultValue={shipment.nmfc || ""} /></label>
          <label className="cw-stop-wide">Description<textarea name="description" rows={2} maxLength={2000} defaultValue={shipment.description || ""} /></label>
        </div>
        <p className="cw-muted cw-pricing-note">Changing freight or carrier may affect existing carrier pricing.</p>
      </Panel>
      <Panel title="Customer Notes" icon="notes"><label className="cw-edit-notes">Notes<textarea name="notes" rows={4} maxLength={10000} defaultValue={shipment.notes || ""} /></label></Panel>
      <Panel title="Other Shipment Details" icon="stop"><p>Use the green pencils on the <Link className="cw-text-link" href={href + "#references"}>shipment detail page</Link> to edit shipment references and pickup or delivery addresses.</p></Panel>
    </ShipmentEditForm>
  </div>;
}
