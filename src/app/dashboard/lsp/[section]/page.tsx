import Link from "next/link";
import {Search, Users, Plus, Pencil} from "lucide-react";
import { getStaffEditor } from "@/lib/staff-management";
import { DirectoryFilters, DirectoryPagination } from "@/components/operations/DirectorySearch";
import { directoryQuery, directoryPage, internalStaffDirectoryWhere, type DirectoryParams } from "@/lib/directory-search";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

const sections: Record<string, string> = {
  organizations: "Organizations",
  "factoring-companies": "Factoring Companies",
  staff: "Staff",
  "content-templates": "Content Templates",
  "workflow-automation": "Workflow Automation",
};

export default async function LspSectionPage({ params, searchParams }: { params: Promise<{ section: string }>; searchParams: Promise<DirectoryParams> }) {
  const { section } = await params;
  if (!Object.hasOwn(sections, section)) notFound();
  const title = sections[section];
  const editor = section === "staff" ? await getStaffEditor() : null;
  const query=await searchParams;
  const q=directoryQuery(query,"q");
  const where=internalStaffDirectoryWhere(q);
  const total=section==="staff"?await prisma.user.count({where}):0;
  const pagination=directoryPage(query,total);
  const staff = section === "staff" ? await prisma.user.findMany({
    where, skip:pagination.skip,take:pagination.take,
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }, {id:"asc"}],
    select: { id: true, firstName: true, lastName: true, title: true, email: true, officePhone: true, mobilePhone: true, isActive: true },
  }) : null;

  if(staff) return <div className="cw-command cw-customer-directory">
    <header className="cw-command-heading"><h1>CW Internal Staff</h1><span>Manage CW Worldwide employee profiles and internal staff accounts.</span></header>
    <section className="cw-command-section cw-directory-search">
      <header className="cw-command-section-heading"><div><h2><Search size={19} aria-hidden="true"/>Search &amp; Filters</h2><p>Find internal staff by name, title, email or phone.</p></div>
        {editor&&<div className="cw-directory-actions"><Link className="cw-secondary" href={`/dashboard/lsp/staff/${editor.id}/edit`}><Pencil size={15} aria-hidden="true"/>Edit My Profile</Link>{editor.canManage&&<Link className="cw-primary" href="/dashboard/lsp/staff/new"><Plus size={16} aria-hidden="true"/>Create New Staff</Link>}</div>}
      </header>
      <DirectoryFilters href="/dashboard/lsp/staff" fields={[{name:"q",label:"Search Staff",value:q,placeholder:"Name, title, email, or phone"}]}/>
    </section>
    <section className="cw-command-section cw-directory-results">
      <header className="cw-directory-results-toolbar"><div><h2><Users size={19} aria-hidden="true"/>Internal Staff</h2><p>{total.toLocaleString("en-US")} matching {total===1?"staff member":"staff members"}</p></div></header>
      <div className="cw-table-scroll" tabIndex={0} aria-label="Internal staff results">
        <table className="cw-table cw-record-list-table cw-directory-table cw-staff-table">
          <thead><tr>{["Name","Title","Email","Office Phone","Mobile Phone","Status","Actions"].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{staff.map(person=><tr key={person.id}>
            <td><strong>{person.firstName} {person.lastName}</strong></td><td>{person.title||"—"}</td><td>{person.email}</td><td>{person.officePhone||"—"}</td><td>{person.mobilePhone||"—"}</td>
            <td><span className={"cw-directory-status"+(person.isActive?" is-active":"")}>{person.isActive?"Active":"Inactive"}</span></td>
            <td>{editor&&(editor.canManage||editor.id===person.id)&&<Link className="cw-secondary" href={`/dashboard/lsp/staff/${person.id}/edit`}><Pencil size={13} aria-hidden="true"/>Edit</Link>}</td>
          </tr>)}</tbody>
        </table>
      </div>
      {!staff.length&&<div className="cw-directory-empty"><Users size={28} aria-hidden="true"/><h3>{q?"No matching staff":"No staff found"}</h3><p>{q?"Try a different search or clear the filters.":"No internal staff accounts found."}</p></div>}
      <DirectoryPagination href="/dashboard/lsp/staff" filters={{q}} {...pagination}/>
    </section>
  </div>;
  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">LSP</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">{title}</h1>
    </div>
    <section className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#D8DCD8] px-6 py-5"><h2 className="text-xl font-bold">{title}</h2></div>
      <div className="p-6 text-sm text-[#5F6B66]">No records available.</div>
    </section>
  </div>;
}
