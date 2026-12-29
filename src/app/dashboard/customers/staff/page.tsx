import { DirectoryFilters, DirectoryPagination } from "@/components/operations/DirectorySearch";
import { directoryQuery, directoryPage, staffDirectoryWhere, type DirectoryParams } from "@/lib/directory-search";
import Link from "next/link";
import {Building2, Search, Plus, Users, ArrowUpRight} from "lucide-react";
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

  return <div className="cw-command cw-customer-directory">
    <header className="cw-command-heading">
      <h1>CW Customer Staff</h1>
      <span>Manage customer staff and contacts across all companies.</span>
    </header>
    <section className="cw-command-section cw-directory-search">
      <header className="cw-command-section-heading">
        <div><h2><Search size={19} aria-hidden="true"/>Search &amp; Filters</h2><p>Find a staff member by name, company, title or contact information.</p></div>
        <div className="cw-directory-actions">
          <Link href="/dashboard/customers" className="cw-secondary"><Building2 size={15} aria-hidden="true"/>Companies</Link>
          <Link href="/dashboard/customers/staff/new" className="cw-primary"><Plus size={16} aria-hidden="true"/>Create New Staff</Link>
        </div>
      </header>
      <DirectoryFilters href={href} fields={[{name:"q",label:"Search Staff",value:q,placeholder:"Name, company, title, email, or phone"}]}/>
    </section>
    <section className="cw-command-section cw-directory-results">
      <header className="cw-directory-results-toolbar">
        <div><h2><Users size={19} aria-hidden="true"/>Customer Staff</h2><p>{total.toLocaleString("en-US")} matching {total===1?"staff member":"staff members"}</p></div>
      </header>
      <div className="cw-table-scroll" tabIndex={0} aria-label="Customer staff results">
        <table className="cw-table cw-record-list-table cw-directory-table cw-staff-table">
          <thead><tr>{["Name","Company","Title","Email","Office Phone","Mobile Phone","Status","Actions"].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{staff.map(person=><tr key={person.id}>
            <td><strong>{person.firstName} {person.lastName}</strong></td>
            <td>{person.customer ? <Link className="cw-directory-name" href={"/dashboard/customers/"+person.customer.id}>{person.customer.name}</Link> : "—"}</td>
            <td>{person.title||"—"}</td><td>{person.email}</td>
            <td>{person.officePhone||"—"}</td><td>{person.mobilePhone||"—"}</td>
            <td><span className={"cw-directory-status"+(person.isActive?" is-active":"")}>{person.isActive?"Active":"Inactive"}</span></td>
            <td>{person.customer&&<Link className="cw-secondary" href={"/dashboard/customers/"+person.customer.id+"/users"}>View Staff <ArrowUpRight size={13} aria-hidden="true"/></Link>}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {!staff.length&&<div className="cw-directory-empty"><Users size={28} aria-hidden="true"/><h3>{q?"No matching staff":"No customer staff found"}</h3><p>{q?"Try a different search or clear the filters.":"Create a staff member to add them to the directory."}</p>{!q&&<Link href="/dashboard/customers/staff/new" className="cw-primary"><Plus size={16} aria-hidden="true"/>Create New Staff</Link>}</div>}
      <DirectoryPagination href={href} filters={{q}} {...pagination}/>
    </section>
  </div>;
}
