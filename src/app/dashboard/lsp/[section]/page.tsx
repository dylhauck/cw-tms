import Link from "next/link";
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

  return <div>
    <div className="mb-8">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#1D6A33]">LSP</p>
      <h1 className="mt-4 text-4xl font-bold tracking-tight text-[#111111]">{title}</h1>
      {staff && <p className="mt-3 text-lg text-[#5F6B66]">Internal CW staff directory.</p>}
    </div>
    {editor && <div className="mb-5 flex flex-wrap justify-end gap-3"><Link className="cw-secondary" href={`/dashboard/lsp/staff/${editor.id}/edit`}>Edit My Profile</Link>{editor.canManage && <Link className="cw-primary" href="/dashboard/lsp/staff/new">Create New Staff</Link>}</div>}
    {staff && <DirectoryFilters href="/dashboard/lsp/staff" fields={[{name:"q",label:"Search Staff",value:q,placeholder:"Name, title, email, or phone"}]}/>}
    <section className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#D8DCD8] px-6 py-5">
        <h2 className="text-xl font-bold">{title}</h2>
        {staff && <span className="text-sm text-[#5F6B66]">{total} total</span>}
      </div>
      {staff ? <>
        <div className="cw-table-scroll">
          <table className="cw-table cw-record-list-table">
            <thead><tr>{["Name","Title","Email","Office Phone","Mobile Phone","Status","Actions"].map(label => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>{staff.map(person => <tr key={person.id}>
              <td>{person.firstName} {person.lastName}</td><td>{person.title || "—"}</td><td>{person.email}</td>
              <td>{person.officePhone || "—"}</td><td>{person.mobilePhone || "—"}</td><td>{person.isActive ? "Active" : "Inactive"}</td>
              <td>{editor && (editor.canManage || editor.id===person.id) && <Link className="cw-secondary" href={`/dashboard/lsp/staff/${person.id}/edit`}>Edit</Link>}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {!staff.length && <p className="p-8 text-center text-[#5F6B66]">No staff found.</p>}
        <DirectoryPagination href="/dashboard/lsp/staff" filters={{q}} {...pagination}/>
      </> : <div className="p-6 text-sm text-[#5F6B66]">No records available.</div>}
    </section>
  </div>;
}
