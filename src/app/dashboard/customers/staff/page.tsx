import { DirectoryFilters, DirectoryPagination } from "@/components/operations/DirectorySearch";
import { directoryQuery, directoryPage, staffDirectoryWhere, type DirectoryParams } from "@/lib/directory-search";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function CustomerStaffPage({ searchParams }: { searchParams: Promise<DirectoryParams> }) {
  const params = await searchParams;
  const q = directoryQuery(params, "q");
  const where = staffDirectoryWhere(q);
  const total = await prisma.user.count({ where });
  const pagination = directoryPage(params, total);
  const href = "/dashboard/customers/staff";
  const staff = await prisma.user.findMany({
    where, skip: pagination.skip, take: pagination.take,
    orderBy: [{ customer: { name: "asc" } }, { lastName: "asc" }, { firstName: "asc" }, { id: "asc" }],
    select: {
      id: true, firstName: true, lastName: true, title: true, email: true,
      officePhone: true, mobilePhone: true, isActive: true,
      customer: { select: { id: true, name: true } },
    },
  });

  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">Customers</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">Staff</h1>
      <p className="mt-3 text-lg text-[#5F6B66]">Customer staff and contacts across all companies.</p>
    </div>
    <div className="mb-8 flex flex-wrap items-center gap-4">
      <Link href="/dashboard/customers" className="cw-secondary">Companies</Link>
      <Link href="/dashboard/customers/staff/new" className="cw-primary">Create New Staff</Link>
    </div>
    <DirectoryFilters href={href} fields={[{name:"q",label:"Search Staff",value:q,placeholder:"Name, company, title, email, or phone"}]} />
    <section className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#D8DCD8] px-6 py-5">
        <h2 className="text-xl font-bold">Customer Staff</h2>
        <span className="text-sm text-[#5F6B66]">{total} total</span>
      </div>
      <div className="cw-table-scroll">
        <table className="cw-table cw-record-list-table">
          <thead><tr>{["Name","Company","Title","Email","Office Phone","Mobile Phone","Status",""].map(label=><th key={label}>{label}</th>)}</tr></thead>
          <tbody>{staff.map(person=><tr key={person.id}>
            <td>{person.firstName} {person.lastName}</td>
            <td>{person.customer ? <Link className="cw-text-link" href={"/dashboard/customers/"+person.customer.id}>{person.customer.name}</Link> : "—"}</td>
            <td>{person.title || "—"}</td><td>{person.email}</td>
            <td>{person.officePhone || "—"}</td><td>{person.mobilePhone || "—"}</td>
            <td>{person.isActive ? "Active" : "Inactive"}</td>
            <td>{person.customer && <Link className="cw-primary" href={"/dashboard/customers/"+person.customer.id+"/users"}>View Staff</Link>}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {!staff.length && <p className="p-8 text-center text-[#5F6B66]">{q ? "No matching staff. Try a different search or clear the filters." : "No customer staff found."}</p>}
      <DirectoryPagination href={href} filters={{q}} {...pagination}/>
    </section>
  </div>;
}
