import { locationRoles } from "@/lib/location-defaults";
import SavedLocationDefaultsFields from "@/components/operations/SavedLocationDefaultsFields";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { updateCustomerLocation } from "../../../../actions";

const countries = [
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "MX", label: "Mexico" },
  { value: "GB", label: "United Kingdom" },
  { value: "IE", label: "Ireland" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "ES", label: "Spain" },
  { value: "IT", label: "Italy" },
  { value: "NL", label: "Netherlands" },
  { value: "BE", label: "Belgium" },
  { value: "CH", label: "Switzerland" },
  { value: "AT", label: "Austria" },
  { value: "PL", label: "Poland" },
  { value: "SE", label: "Sweden" },
  { value: "NO", label: "Norway" },
  { value: "DK", label: "Denmark" },
  { value: "FI", label: "Finland" },
  { value: "AU", label: "Australia" },
  { value: "NZ", label: "New Zealand" },
  { value: "CN", label: "China" },
  { value: "JP", label: "Japan" },
  { value: "KR", label: "South Korea" },
  { value: "TW", label: "Taiwan" },
  { value: "HK", label: "Hong Kong" },
  { value: "SG", label: "Singapore" },
  { value: "IN", label: "India" },
  { value: "VN", label: "Vietnam" },
  { value: "TH", label: "Thailand" },
  { value: "MY", label: "Malaysia" },
  { value: "BR", label: "Brazil" },
  { value: "AR", label: "Argentina" },
  { value: "CL", label: "Chile" },
  { value: "CO", label: "Colombia" },
  { value: "AE", label: "United Arab Emirates" },
  { value: "SA", label: "Saudi Arabia" },
  { value: "ZA", label: "South Africa" },
];

export default async function EditCustomerLocationPage({
  params,
}: {
  params: Promise<{ id: string; locationId: string }>;
}) {
  const { id, locationId } = await params;
  const location = await prisma.customerLocation.findFirst({
    where: { id: locationId, customerId: id },
    include: { customer: { select: { id: true, name: true } } },
  });
  if (!location) notFound();
  const customer = location.customer;
  const updateLocation = updateCustomerLocation.bind(null, customer.id, location.id);

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">
          Edit Saved Location
        </h1>
        <p className="mt-3 text-lg text-[#5F6B66]">
          Update a reusable shipping location for {customer.name}.
        </p>
      </div>

      <div className="rounded-2xl border border-[#D8DCD8] bg-white p-6 shadow-sm">
        <form action={updateLocation} className="grid gap-6">
          <label className="grid gap-2 text-sm font-semibold">Location Type
            <select name="locationRole" required defaultValue={location.locationRole} className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3 font-normal">
              {Object.entries(locationRoles).map(([value,label])=><option key={value} value={value}>{label}</option>)}
            </select>
          </label>

          <input
            name="companyName" aria-label="Company Name" defaultValue={location.companyName ?? ""}
            placeholder="Company Name"
            className="rounded-xl border border-[#D8DCD8] px-4 py-3"
          />

          <input
            name="address" aria-label="Street Address" defaultValue={location.address ?? ""}
            required
            placeholder="Street Address"
            className="rounded-xl border border-[#D8DCD8] px-4 py-3"
          />

          <input
            name="address2" aria-label="Street Address (continued)" defaultValue={location.address2 ?? ""}
            placeholder="Street Address (Cont.), example: Dock 4, Suite 200, Building B"
            className="rounded-xl border border-[#D8DCD8] px-4 py-3"
          />

          <div className="grid gap-6 md:grid-cols-4">
            <input
              name="city" aria-label="City" defaultValue={location.city ?? ""}
              required
              placeholder="City"
              className="md:col-span-2 rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <input
              name="state" aria-label="State / Province" defaultValue={location.state ?? ""}
              required
              placeholder="State / Province"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <input
              name="zip" aria-label="ZIP / Postal Code" defaultValue={location.zip ?? ""}
              required
              placeholder="ZIP / Postal Code"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Country
            </label>
            <select
              name="country"
              aria-label="Country"
              defaultValue={location.country}
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3"
            >
              {!countries.some(country => country.value === location.country) && <option value={location.country}>{location.country}</option>}
              {countries.map((country) => (
                <option key={country.value} value={country.value}>
                  {country.label}
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-[#D8DCD8] pt-6">
            <h2 className="text-xl font-bold text-[#111111]">
              Location Contact
            </h2>
          </div>

          <input
            name="contactName" aria-label="Contact Name" defaultValue={location.contactName ?? ""}
            placeholder="Contact Name"
            className="rounded-xl border border-[#D8DCD8] px-4 py-3"
          />

          <div className="grid gap-6 md:grid-cols-2">
            <input
              name="contactPhone" aria-label="Contact Phone" defaultValue={location.contactPhone ?? ""}
              placeholder="Contact Phone"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />

            <input
              name="contactEmail" aria-label="Contact Email" defaultValue={location.contactEmail ?? ""}
              type="email"
              placeholder="Contact Email"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3"
            />
          </div>

          <SavedLocationDefaultsFields location={location}/>
          <div className="flex justify-end gap-3 border-t border-[#D8DCD8] pt-6">
            <a
              href={`/dashboard/customers/${customer.id}/locations`}
              className="rounded-xl border border-[#D8DCD8] px-5 py-3 text-sm font-bold"
            >
              Cancel
            </a>

            <button
              type="submit"
              className="rounded-xl bg-[#0F6B31] px-5 py-3 text-sm font-bold text-white"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}