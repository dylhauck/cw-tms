import CustomerExcelActions from "@/components/operations/CustomerExcelActions";
import { storedLocationAccessorials, locationRoles, type LocationRole } from "@/lib/location-defaults";
import { shipmentAccessorialCatalog } from "@/lib/shipment-accessorials";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import SavedLocationMap from "@/components/operations/SavedLocationMap";

export default async function CustomerLocationsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      locations: {
        orderBy: {
          createdAt: "desc",
        },
      },
    },
  });

  if (!customer) notFound();

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">
            Saved Locations
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">
            {customer.name}
          </h1>
          <p className="mt-3 text-lg text-[#5F6B66]">
            Manage this customer&apos;s saved locations for faster quoting.
          </p>
        </div>

        <Link
          href={`/dashboard/customers/${customer.id}/locations/new`}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F6B31] px-5 py-3 text-sm font-bold text-white"
        >
          <Plus size={16} />
          Add Location
        </Link>
      </div>

      <CustomerExcelActions kind="locations" customerId={customer.id}/>
      <div className="space-y-4">
        {customer.locations.map((location) => (
          <div
            key={location.id}
            className="rounded-2xl border border-[#D8DCD8] bg-white p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="grid min-w-0 flex-1 gap-5 md:grid-cols-2">
              <div className="min-w-0">
                <h2 className="font-bold text-lg">
                  {location.companyName || location.nickname || "Location"} <span className="ml-2 text-sm font-medium text-[#0F6B31]">({locationRoles[location.locationRole as LocationRole] || "Both"})</span>
                </h2>

                <p className="mt-2 text-[#5F6B66]">
                  {location.address}
                </p>

                {location.address2 && (
                  <p className="text-[#5F6B66]">
                    {location.address2}
                  </p>
                )}

                <p className="text-[#5F6B66]">
                  {location.city}, {location.state} {location.zip}
                </p>
                {(location.openTime||location.closeTime)&&<p className="mt-2 text-[#5F6B66]">Hours: {location.openTime||"—"} – {location.closeTime||"—"} (local)</p>}
                {storedLocationAccessorials(location.accessorials).length>0&&<p className="mt-1 text-[#5F6B66]">Defaults: {storedLocationAccessorials(location.accessorials).map(key=>shipmentAccessorialCatalog[key].label+" ("+shipmentAccessorialCatalog[key].group+")").join(", ")}</p>}
              </div>
              <div className="min-w-0 space-y-1 text-sm text-[#5F6B66]">
                <h3 className="mb-2 font-semibold text-[#29333c]">Location Contact</h3>
                <p><span className="font-medium">Name:</span> {location.contactName || "—"}</p>
                <p><span className="font-medium">Phone:</span> {location.contactPhone || "—"}</p>
                <p className="break-words"><span className="font-medium">Email:</span> {location.contactEmail || "—"}</p>
              </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 self-start">
  <SavedLocationMap
    title={location.companyName || location.nickname || "Saved Location"}
    address={[location.address, location.address2, [location.city, location.state, location.zip].filter(Boolean).join(" "), location.country].filter(Boolean).join(", ")}
    mapAddress={[location.address, [location.city, location.state, location.zip].filter(Boolean).join(" "), location.country].filter(Boolean).join(", ")}
  />
  <Link
    href={`/dashboard/customers/${customer.id}/locations/${location.id}/edit`}
    className="rounded-lg border border-[#D8DCD8] bg-white px-4 py-2 text-sm font-bold text-[#0F6B31] transition hover:bg-[#EEF7F1]"
  >
    Edit
  </Link>
</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}