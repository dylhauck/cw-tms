import CustomerExcelActions from "@/components/operations/CustomerExcelActions";
import { DirectoryFilters, DirectoryPagination } from "@/components/operations/DirectorySearch";
import { directoryQuery, directoryPage, companyDirectoryWhere, type DirectoryParams } from "@/lib/directory-search";
import Link from "next/link";
import { Building2, Search, Plus, Users, ArrowUpRight } from "lucide-react";

import { prisma } from "@/lib/prisma";

export default async function CustomersPage({ searchParams }: { searchParams: Promise<DirectoryParams> }) {
  const params = await searchParams;
  const q = directoryQuery(params, "q");
  const where = companyDirectoryWhere(q);
  const total = await prisma.customer.count({ where });
  const pagination = directoryPage(params, total);
  const customers = await prisma.customer.findMany({
    where, skip: pagination.skip, take: pagination.take,
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    include: { _count: { select: { users: true, quotes: true, shipments: true, documents: true } } },
  });
  const href = "/dashboard/customers";

  return <div className="cw-command cw-customer-directory">
    <header className="cw-command-heading">
      <h1>CW Customer Center</h1>
      <span>Manage customer accounts, contacts, locations, shipments and documents.</span>
    </header>
    <section className="cw-command-section cw-directory-search">
      <header className="cw-command-section-heading">
        <div><h2><Search size={19} aria-hidden="true"/>Search &amp; Filters</h2><p>Find a company by name, contact information or address.</p></div>
        <div className="cw-directory-actions">
          <Link href="/dashboard/customers/staff" className="cw-secondary"><Users size={15} aria-hidden="true"/>Customer Staff</Link>
          <Link href="/dashboard/customers/new" className="cw-primary"><Plus size={16} aria-hidden="true"/>Add Customer</Link>
        </div>
      </header>
      <DirectoryFilters href={href} fields={[{name:"q",label:"Search Customers",value:q,placeholder:"Company name, email, phone, or address"}]}/>
    </section>
    <section className="cw-command-section cw-directory-results">
      <header className="cw-directory-results-toolbar">
        <div><h2><Building2 size={19} aria-hidden="true"/>Companies</h2><p>{total.toLocaleString("en-US")} matching {total===1?"company":"companies"}</p></div>
        <CustomerExcelActions kind="customers"/>
      </header>
      <div className="cw-table-scroll" tabIndex={0} aria-label="Customer company results">
        <table className="cw-table cw-record-list-table cw-directory-table cw-companies-table">
          <thead><tr>{["Company","Phone","Email","Address","Users","Quotes","Shipments","Docs","Actions"].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{customers.map(customer=>{
            const address=[customer.physicalAddress,customer.physicalAddress2,[customer.physicalCity,customer.physicalState,customer.physicalZip].filter(Boolean).join(" "),customer.physicalCountry&&customer.physicalCountry!=="US"?customer.physicalCountry:null].filter(Boolean).join(", ");
            const profileHref=href+"/"+customer.id;
            return <tr key={customer.id}>
              <td><Link href={profileHref} className="cw-directory-name">{customer.name}</Link><div className="cw-directory-meta">Created {customer.createdAt.toLocaleDateString()}</div></td>
              <td>{customer.phone||"—"}</td><td>{customer.email||"—"}</td><td>{address||"—"}</td>
              {[customer._count.users,customer._count.quotes,customer._count.shipments,customer._count.documents].map((count,i)=><td className="cw-directory-number" key={i}><span className={"cw-directory-count"+(count?" has-count":"")}>{count.toLocaleString("en-US")}</span></td>)}
              <td><Link href={profileHref} className="cw-secondary" aria-label={"View "+customer.name}>View Profile <ArrowUpRight size={13} aria-hidden="true"/></Link></td>
            </tr>;
          })}</tbody>
        </table>
      </div>
      {!customers.length&&<div className="cw-directory-empty"><Building2 size={28} aria-hidden="true"/><h3>{q?"No matching customers":"No customers yet"}</h3><p>{q?"Try a different search or clear the filters.":"Customers will appear here once they are added to the TMS."}</p>{!q&&<Link href="/dashboard/customers/new" className="cw-primary"><Plus size={16} aria-hidden="true"/>Add First Customer</Link>}</div>}
      <DirectoryPagination href={href} filters={{q}} {...pagination}/>
    </section>
  </div>;
}
