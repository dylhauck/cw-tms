import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { createCustomerStaff } from "../../actions";

export default async function NewCustomerStaffPage() {
  const companies = await prisma.customer.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <div>
      <div className="mb-8">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">
          Customers
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">
          Create New Staff
        </h1>
        <p className="mt-3 text-lg text-[#5F6B66]">
          Select a company and create a login for its staff member.
        </p>
      </div>

      <div className="rounded-2xl border border-[#D8DCD8] bg-white p-6 shadow-sm">
        <form action={createCustomerStaff} className="grid gap-6">
          <label className="grid gap-2 text-sm font-bold text-[#111111]">
            Company
            <select name="customerId" required defaultValue="" className="rounded-xl border border-[#D8DCD8] bg-white px-4 py-3 font-normal">
              <option value="" disabled>Select Company</option>
              {companies.map(company => <option key={company.id} value={company.id}>{company.name}</option>)}
            </select>
          </label>
          {!companies.length && <p className="text-sm text-[#5F6B66]">No active companies available. <Link className="cw-text-link" href="/dashboard/customers/new">Create a company</Link> first.</p>}
          <div className="grid gap-6 md:grid-cols-2">
            <input name="firstName" required placeholder="First Name" className="rounded-xl border border-[#D8DCD8] px-4 py-3" />
            <input name="lastName" required placeholder="Last Name" className="rounded-xl border border-[#D8DCD8] px-4 py-3" />
          </div>

          <input name="title" placeholder="Title / Position" className="rounded-xl border border-[#D8DCD8] px-4 py-3" />
          <input name="email" type="email" required placeholder="Email" className="rounded-xl border border-[#D8DCD8] px-4 py-3" />

          <div className="grid gap-6 md:grid-cols-2">
            <input name="mobilePhone" placeholder="Mobile Phone" className="rounded-xl border border-[#D8DCD8] px-4 py-3" />
            <input name="officePhone" placeholder="Office Phone" className="rounded-xl border border-[#D8DCD8] px-4 py-3" />
          </div>

          <input name="password" type="password" required placeholder="Temporary Password" className="rounded-xl border border-[#D8DCD8] px-4 py-3" />

          <div className="flex justify-end gap-3 border-t border-[#D8DCD8] pt-6">
            <a href="/dashboard/customers/staff" className="rounded-xl border border-[#D8DCD8] px-5 py-3 text-sm font-bold">
              Cancel
            </a>

            <button type="submit" disabled={!companies.length} className="rounded-xl bg-[#0F6B31] px-5 py-3 text-sm font-bold text-white">
              Create New Staff
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}