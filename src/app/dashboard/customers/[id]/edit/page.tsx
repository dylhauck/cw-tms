import { Building2, MapPin, Receipt, ArrowLeft } from "lucide-react";
import Link from "next/link";
import CustomerNotesField from "@/components/operations/CustomerNotesField";
import {customerNotesHistory,storedCustomerNotes,suggestedCustomerNotes} from "@/lib/customer-notes";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateCustomer } from "../../actions";

export default async function EditCustomerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: { activityLogs: customerNotesHistory },
  });

  if (!customer) {
    notFound();
  }

  const notes = storedCustomerNotes(customer.activityLogs);
  const legacy = notes===null ? suggestedCustomerNotes(await prisma.shipment.findMany({where:{customerId:id,notes:{not:null}},orderBy:{updatedAt:"desc"},select:{notes:true,updatedAt:true}})) : "";
  const updateCustomerWithId = updateCustomer.bind(null, customer.id);

  return (
    <div className="cw-command cw-account-workspace">
      <header className="cw-command-heading"><h1>Edit Customer</h1><span>{customer.name} · Update account, contact and billing information.</span></header>
      <div className="cw-account-navigation"><Link className="cw-secondary" href={`/dashboard/customers/${customer.id}`}><ArrowLeft size={15} aria-hidden="true"/>Return to Profile</Link></div>
      <form action={updateCustomerWithId} className="cw-account-form">
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Building2 size={19} aria-hidden="true"/>Company Information</h2><p>Customer contact details and internal account notes.</p></div></header>
          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Customer Name
            </label>
            <input
              name="name"
              required
              defaultValue={customer.name}
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="block text-sm font-bold text-[#111111]">
                Phone
              </label>
              <input
                name="phone"
                defaultValue={customer.phone || ""}
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#111111]">
                Email
              </label>
              <input
                name="email"
                type="email"
                defaultValue={customer.email || ""}
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Website
            </label>
            <input
              name="website"
              defaultValue={customer.website || ""}
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
          </div>

          <CustomerNotesField notes={notes??legacy} suggested={notes===null&&!!legacy}/>

        </section>
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><MapPin size={19} aria-hidden="true"/>Physical Address</h2><p>Main customer location for shipment setup and reporting.</p></div></header>
          <input
            name="physicalAddress"
            defaultValue={customer.physicalAddress || ""}
            placeholder="Street Address"
            className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
          />

          <div className="grid gap-6 md:grid-cols-4">
            <input
              name="physicalCity"
              defaultValue={customer.physicalCity || ""}
              placeholder="City"
              className="md:col-span-2 rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
            <input
              name="physicalState"
              defaultValue={customer.physicalState || ""}
              placeholder="State"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
            <input
              name="physicalZip"
              defaultValue={customer.physicalZip || ""}
              placeholder="ZIP"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
          </div>

          <input name="physicalCountry" type="hidden" value="US" />

        </section>
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Receipt size={19} aria-hidden="true"/>Billing Information</h2><p>Accounts payable contact and billing address.</p></div></header>
          <input
            name="billingName"
            defaultValue={customer.billingName || ""}
            placeholder="Billing Name"
            className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
          />

          <input
            name="billingEmail"
            type="email"
            defaultValue={customer.billingEmail || ""}
            placeholder="Billing Email"
            className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
          />

          <input
            name="billingAddress"
            defaultValue={customer.billingAddress || ""}
            placeholder="Billing Street Address"
            className="w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
          />

          <div className="grid gap-6 md:grid-cols-4">
            <input
              name="billingCity"
              defaultValue={customer.billingCity || ""}
              placeholder="Billing City"
              className="md:col-span-2 rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
            <input
              name="billingState"
              defaultValue={customer.billingState || ""}
              placeholder="Billing State"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
            <input
              name="billingZip"
              defaultValue={customer.billingZip || ""}
              placeholder="Billing ZIP"
              className="rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
            />
          </div>

          <input name="billingCountry" type="hidden" value="US" />

        </section>
        <div className="cw-command-section cw-account-form-footer">
            <a
              href={`/dashboard/customers/${customer.id}`}
              className="cw-secondary"
            >
              Cancel
            </a>

            <button
              type="submit"
              className="cw-primary"
            >
              Save Changes
            </button>
          </div>
      </form>
    </div>
  );
}