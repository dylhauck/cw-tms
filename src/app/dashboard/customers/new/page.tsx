import { Building2, MapPin, Receipt, ArrowLeft } from "lucide-react";
import Link from "next/link";
import CustomerNotesField from "@/components/operations/CustomerNotesField";
import { createCustomer } from "../actions";

export default function NewCustomerPage() {
  return (
    <div className="cw-command cw-account-workspace">
      <header className="cw-command-heading"><h1>Create New Company</h1><span>Create a new customer account and record their contact and address information.</span></header>
      <div className="cw-account-navigation"><Link className="cw-secondary" href="/dashboard/customers"><ArrowLeft size={15} aria-hidden="true"/>Return to Companies</Link></div>
      <form action={createCustomer} className="cw-account-form">
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Building2 size={19} aria-hidden="true"/>Company Information</h2><p>Customer contact details and internal account notes.</p></div></header>
          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Customer Name
            </label>
            <input
              name="name"
              required
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              placeholder="ABC Manufacturing"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <label className="block text-sm font-bold text-[#111111]">
                Phone
              </label>
              <input
                name="phone"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="708-555-1234"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#111111]">
                Email
              </label>
              <input
                name="email"
                type="email"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="shipping@customer.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Website
            </label>
            <input
              name="website"
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              placeholder="https://customer.com"
            />
          </div>

          <CustomerNotesField />

        </section>
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><MapPin size={19} aria-hidden="true"/>Physical Address</h2><p>Main customer location for shipment setup and reporting.</p></div></header>
          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Street Address
            </label>
            <input
              name="physicalAddress"
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              placeholder="123 Main St"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-[#111111]">
                City
              </label>
              <input
                name="physicalCity"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="Chicago"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#111111]">
                State
              </label>
              <input
                name="physicalState"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="IL"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#111111]">
                ZIP
              </label>
              <input
                name="physicalZip"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="60601"
              />
            </div>
          </div>

          <input name="physicalCountry" type="hidden" value="US" />

          <div className="rounded-2xl border border-dashed border-[#D8DCD8] bg-[#F6F8F6] p-5">
            <p className="text-sm font-bold text-[#111111]">Map Preview</p>
            <p className="mt-2 text-sm leading-6 text-[#5F6B66]">
              A map preview will appear here once mapping is connected. This
              will let CW expand and verify each customer location.
            </p>
          </div>

        </section>
        <section className="cw-command-section cw-account-form-section">
          <header className="cw-command-section-heading"><div><h2><Receipt size={19} aria-hidden="true"/>Billing Information</h2><p>Accounts payable contact and billing address.</p></div></header>
          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Billing Name
            </label>
            <input
              name="billingName"
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              placeholder="ABC Manufacturing Accounts Payable"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Billing Email
            </label>
            <input
              name="billingEmail"
              type="email"
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              placeholder="ap@customer.com"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-[#111111]">
              Billing Street Address
            </label>
            <input
              name="billingAddress"
              className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
              placeholder="456 Billing Ave"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-bold text-[#111111]">
                Billing City
              </label>
              <input
                name="billingCity"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="Chicago"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#111111]">
                Billing State
              </label>
              <input
                name="billingState"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="IL"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-[#111111]">
                Billing ZIP
              </label>
              <input
                name="billingZip"
                className="mt-2 w-full rounded-xl border border-[#D8DCD8] px-4 py-3 outline-none focus:border-[#0F6B31]"
                placeholder="60601"
              />
            </div>
          </div>

          <input name="billingCountry" type="hidden" value="US" />

          <div className="rounded-2xl border border-dashed border-[#D8DCD8] bg-[#F6F8F6] p-5">
            <p className="text-sm font-bold text-[#111111]">
              Billing Map Preview
            </p>
            <p className="mt-2 text-sm leading-6 text-[#5F6B66]">
              Billing map preview will appear here once mapping is connected.
            </p>
          </div>

        </section>
        <div className="cw-command-section cw-account-form-footer">
            <a
              href="/dashboard/customers"
              className="cw-secondary"
            >
              Cancel
            </a>

            <button
              type="submit"
              className="cw-primary"
            >
              Create Customer
            </button>
          </div>
      </form>
    </div>
  );
}