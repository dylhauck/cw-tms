import CustomerNotesPanel from "@/components/operations/CustomerNotesPanel";
import {customerNotesHistory,storedCustomerNotes,suggestedCustomerNotes} from "@/lib/customer-notes";
import { notFound } from "next/navigation";
import {
  Building2,
  FileText,
  MapPin,
  Package,
  Plus,
  Users,
  ArrowLeft,
  Pencil,
  Clock,
} from "lucide-react";
import Link from "next/link";

import { prisma } from "@/lib/prisma";

function formatAddress({
  address,
  address2,
  city,
  state,
  zip,
  country,
}: {
  address?: string | null;
  address2?: string | null;
  city?: string | null;
  state?: string | null;
  zip?: string | null;
  country?: string | null;
}) {
  const cityStateZip = [city, state, zip].filter(Boolean).join(", ");

  return [address, address2, cityStateZip, country]
    .filter(Boolean)
    .join("\n");
}

function MapPreview({ title, address }: { title: string; address: string }) {
  const mapQuery = encodeURIComponent(address);
  const mapUrl = address
    ? `https://maps.google.com/maps?q=${mapQuery}&output=embed`
    : "";

  return (
    <div className="mt-5 rounded-2xl border border-dashed border-[#D8DCD8] bg-[#F6F8F6] p-5">
      <div className="flex items-center gap-3">
        <MapPin size={20} color="#0F6B31" />
        <p className="text-sm font-bold text-[#111111]">{title}</p>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-[#D8DCD8] bg-white">
        {mapUrl ? (
          <iframe
            src={mapUrl}
            className="h-64 w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : (
          <div className="flex h-64 items-center justify-center text-center">
            <p className="text-sm text-[#5F6B66]">No address available yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      users: true,
      quotes: true,
      shipments: true,
      documents: true,
      locations: true,
      commodities: true,
      activityLogs: {
        orderBy: {
          createdAt: "desc",
        },
        take: 10,
      },
    },
  });

  if (!customer) {
    notFound();
  }

  const notes = storedCustomerNotes(await prisma.activityLog.findMany({ ...customerNotesHistory, where: { ...customerNotesHistory.where, customerId: customer.id } }));
  const physicalAddress = formatAddress({
    address: customer.physicalAddress,
    address2: customer.physicalAddress2,
    city: customer.physicalCity,
    state: customer.physicalState,
    zip: customer.physicalZip,
    country: customer.physicalCountry,
  });

  const billingAddress = formatAddress({
    address: customer.billingAddress,
    address2: customer.billingAddress2,
    city: customer.billingCity,
    state: customer.billingState,
    zip: customer.billingZip,
    country: customer.billingCountry,
  });

  return (
    <div className="cw-command cw-account-workspace">
      <header className="cw-command-heading"><h1>{customer.name}</h1><span>Customer profile · Account information and operational activity</span></header>
      <div className="cw-account-navigation">
        <Link className="cw-secondary" href="/dashboard/customers"><ArrowLeft size={15} aria-hidden="true"/>Return to Companies</Link>
        <Link className="cw-primary" href={`/dashboard/customers/${customer.id}/edit`}><Pencil size={15} aria-hidden="true"/>Edit Customer</Link>
      </div>
      <div className="cw-account-metrics">
        {[
          {label:"Users",count:customer.users.length,Icon:Users},
          {label:"Quotes",count:customer.quotes.length,Icon:FileText},
          {label:"Shipments",count:customer.shipments.length,Icon:Package},
          {label:"Documents",count:customer.documents.length,Icon:Building2},
        ].map(({label,count,Icon})=><section key={label} className="cw-command-metric"><div className="cw-command-metric-top"><h2><Icon size={17} aria-hidden="true"/>{label}</h2></div><strong>{count.toLocaleString("en-US")}</strong></section>)}
      </div>
      <div className="cw-account-notes"><CustomerNotesPanel notes={notes} suggested={notes===null?suggestedCustomerNotes(customer.shipments):""} customerId={customer.id} editable /></div>

      <div className="cw-account-profile-grid">
        <div className="cw-command-section cw-account-profile-card">
          <h2 className="cw-account-card-title"><Building2 size={19} aria-hidden="true"/>Customer Details</h2>

          <div className="mt-5 space-y-3 text-sm text-[#5F6B66]">
            <p>
              <span className="font-bold text-[#111111]">Phone:</span>{" "}
              {customer.phone || "Not set"}
            </p>
            <p>
              <span className="font-bold text-[#111111]">Email:</span>{" "}
              {customer.email || "Not set"}
            </p>
            <p>
              <span className="font-bold text-[#111111]">Website:</span>{" "}
              {customer.website || "Not set"}
            </p>
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-bold text-[#111111]">
              Physical Address
            </h3>
            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#5F6B66]">
              {physicalAddress || "Not set"}
            </p>
            <MapPreview title="Physical Location" address={physicalAddress} />
          </div>

          <div className="mt-8">
            <h3 className="text-lg font-bold text-[#111111]">
              Billing Address
            </h3>
            <p className="mt-3 whitespace-pre-line text-sm leading-6 text-[#5F6B66]">
              {billingAddress || "Not set"}
            </p>
            <MapPreview title="Billing Location" address={billingAddress} />
          </div>
        </div>

        <div className="space-y-5">
          <div className="cw-command-section cw-account-profile-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="cw-account-card-title"><MapPin size={19} aria-hidden="true"/>Saved Locations</h2>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Link
                href={`/dashboard/customers/${customer.id}/locations`}
                className="cw-primary"
              >
                View Locations
              </Link>
                <Link href={`/dashboard/customers/${customer.id}/locations/new`}
                  className="cw-primary">
                  Add Location
                </Link>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] p-5">
              <p className="text-3xl font-bold text-[#0F6B31]">
                {customer.locations.length}
              </p>
              <p className="mt-1 text-sm text-[#5F6B66]">
                Saved Locations
              </p>
            </div>
          </div>

          <div className="cw-command-section cw-account-profile-card">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="cw-account-card-title"><Package size={19} aria-hidden="true"/>Saved Commodities</h2>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Link
                href={`/dashboard/customers/${customer.id}/commodities`}
                className="cw-primary"
              >
                View Commodities
              </Link>
                <Link href={`/dashboard/customers/${customer.id}/commodities/new`}
                  className="cw-primary">
                  Add Commodity
                </Link>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] p-5">
              <p className="text-3xl font-bold text-[#0F6B31]">
                {customer.commodities.length}
              </p>
              <p className="mt-1 text-sm text-[#5F6B66]">
                Saved Commodities
              </p>
            </div>
          </div>

          <div className="cw-command-section cw-account-profile-card">
  <div className="flex flex-wrap items-center justify-between gap-4">
    <h2 className="cw-account-card-title"><Users size={19} aria-hidden="true"/>Customer Staff</h2>

    <div className="flex flex-wrap items-center justify-end gap-2">
                <Link
      href={`/dashboard/customers/${customer.id}/users`}
      className="cw-primary"
    >
      View Staff
    </Link>
                <Link href={`/dashboard/customers/${customer.id}/users/new`}
                  className="cw-primary">
                  Add Staff
                </Link>
              </div>
  </div>

  <div className="mt-5 rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] p-5">
    <p className="text-3xl font-bold text-[#0F6B31]">
      {customer.users.length}
    </p>

    <p className="mt-1 text-sm text-[#5F6B66]">
      Staff Members
    </p>
  </div>
</div>

          <div className="cw-command-section cw-account-profile-card">
            <h2 className="cw-account-card-title"><Clock size={19} aria-hidden="true"/>Recent Activity</h2>

            <div className="mt-5 space-y-3">
              {customer.activityLogs.length ? (
                customer.activityLogs.map((activity) => (
                  <div
                    key={activity.id}
                    className="rounded-xl border border-[#D8DCD8] bg-[#F6F8F6] p-4"
                  >
                    <p className="text-sm font-semibold text-[#111111]">
                      {activity.message}
                    </p>
                    <p className="mt-1 text-xs text-[#5F6B66]">
                      {activity.createdAt.toLocaleString()}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-[#5F6B66]">No activity yet.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}