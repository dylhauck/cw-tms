import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { companyDirectoryWhere, staffDirectoryWhere, internalStaffDirectoryWhere } from "@/lib/directory-search";
import type { ReactNode } from "react";

function searchHref(path:string, query:string) {
  return path + "?" + new URLSearchParams({q:query}).toString();
}
function Group({ title, href, total, children }: { title:string; href:string; total:number; children:ReactNode }) {
  return <section className="min-w-0 rounded-xl border border-[#D8DCD8] bg-white p-4 shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-bold text-[#0F6B31]">{title} ({total})</h3>
      <Link className="cw-text-link text-sm" href={href}>View all</Link>
    </div>
    {total ? <ul className="mt-3 divide-y divide-[#D8DCD8]">{children}</ul> : <p className="mt-3 text-sm text-[#5F6B66]">No matches.</p>}
    {total>5 && <p className="mt-2 text-xs text-[#5F6B66]">Showing first 5 matches.</p>}
  </section>;
}
export default async function GlobalDirectoryMatches({query}:{query:string}) {
  const companyWhere=companyDirectoryWhere(query), customerStaffWhere=staffDirectoryWhere(query), internalStaffWhere=internalStaffDirectoryWhere(query);
  const personOrder=[{lastName:"asc" as const},{firstName:"asc" as const},{id:"asc" as const}];
  const [companyTotal,companies,staffTotal,staff,internalTotal,internal]=await Promise.all([
    prisma.customer.count({where:companyWhere}),
    prisma.customer.findMany({where:companyWhere,take:5,orderBy:[{name:"asc"},{id:"asc"}],select:{id:true,name:true,email:true,physicalCity:true,physicalState:true}}),
    prisma.user.count({where:customerStaffWhere}),
    prisma.user.findMany({where:customerStaffWhere,take:5,orderBy:personOrder,select:{id:true,firstName:true,lastName:true,email:true,customer:{select:{id:true,name:true}}}}),
    prisma.user.count({where:internalStaffWhere}),
    prisma.user.findMany({where:internalStaffWhere,take:5,orderBy:personOrder,select:{id:true,firstName:true,lastName:true,email:true,title:true}}),
  ]);
  return <div className="mb-6 space-y-3">
    <h2 className="text-lg font-bold">Directory matches for “{query}”</h2>
    <div className="grid gap-3 lg:grid-cols-3">
      <Group title="Customers" total={companyTotal} href={searchHref("/dashboard/customers",query)}>
        {companies.map(c=><li key={c.id} className="py-2"><Link className="cw-text-link font-semibold" href={"/dashboard/customers/"+c.id}>{c.name}</Link><p className="break-words text-xs text-[#5F6B66]">{[c.email,c.physicalCity,c.physicalState].filter(Boolean).join(" · ")}</p></li>)}
      </Group>
      <Group title="Customer Staff" total={staffTotal} href={searchHref("/dashboard/customers/staff",query)}>
        {staff.map(person=><li key={person.id} className="py-2"><Link className="cw-text-link font-semibold" href={person.customer?searchHref("/dashboard/customers/"+person.customer.id+"/users",person.email):searchHref("/dashboard/customers/staff",person.email)}>{person.firstName} {person.lastName}</Link><p className="break-words text-xs text-[#5F6B66]">{[person.customer?.name,person.email].filter(Boolean).join(" · ")}</p></li>)}
      </Group>
      <Group title="CW Staff" total={internalTotal} href={searchHref("/dashboard/lsp/staff",query)}>
        {internal.map(person=><li key={person.id} className="py-2"><Link className="cw-text-link font-semibold" href={searchHref("/dashboard/lsp/staff",person.email)}>{person.firstName} {person.lastName}</Link><p className="break-words text-xs text-[#5F6B66]">{[person.title,person.email].filter(Boolean).join(" · ")}</p></li>)}
      </Group>
    </div>
    <h2 className="pt-2 text-lg font-bold">Shipment Results</h2>
  </div>;
}
