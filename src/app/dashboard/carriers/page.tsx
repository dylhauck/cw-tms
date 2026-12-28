import Link from "next/link";
import {prisma} from "@/lib/prisma";
import {carrierActor} from "@/lib/carrier-auth";
import {carrierDirectoryWhere} from "@/lib/carrier-profile";
import {directoryPage,directoryQuery,type DirectoryParams} from "@/lib/directory-search";
import {DirectoryPagination} from "@/components/operations/DirectorySearch";
import {redirect} from "next/navigation";

export default async function CarriersPage({searchParams}:{searchParams:Promise<DirectoryParams>}){
 const actor=await carrierActor();if(!actor)redirect("/login");
 const params=await searchParams,q=directoryQuery(params,"q"),status=directoryQuery(params,"status"),where=carrierDirectoryWhere(q,status);
 const total=await prisma.carrier.count({where}),pagination=directoryPage(params,total);
 const carriers=await prisma.carrier.findMany({where,skip:pagination.skip,take:pagination.take,orderBy:[{name:"asc"},{id:"asc"}],include:{_count:{select:{shipments:true,quotes:true}}}});
 const href="/dashboard/carriers";
 return <div>
  <div className="mb-8 flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-4xl font-bold tracking-tight text-[#0F6B31]">Carriers</h1><p className="mt-3 text-lg text-[#5F6B66]">Manage carrier profiles, contacts, insurance and authority across all transportation services.</p></div>{actor.canManage&&<Link href={href+"/new"} className="cw-primary">+ Add Carrier</Link>}</div>
  <form action={href} method="get" className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-[#D8DCD8] bg-white p-4">
   <label className="grid min-w-0 flex-1 gap-2 text-sm font-semibold">Search Carriers<input type="search" name="q" defaultValue={q} placeholder="Carrier name, MC #, DOT #, SCAC, phone or email" maxLength={200} className="rounded-lg border border-[#D8DCD8] px-3 py-2 font-normal"/></label>
   <label className="grid gap-2 text-sm font-semibold">Status<select name="status" defaultValue={status} className="rounded-lg border border-[#D8DCD8] bg-white px-3 py-2"><option value="">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label><button className="cw-primary" type="submit">Search</button><Link href={href} className="cw-secondary">Clear Filters</Link>
  </form>
  <section className="rounded-2xl border border-[#D8DCD8] bg-white shadow-sm">
   <div className="flex items-center justify-between border-b border-[#D8DCD8] p-5"><h2 className="text-xl font-bold">All Carriers</h2><span className="text-sm text-[#5F6B66]">{total} total</span></div>
   <div className="cw-table-scroll"><table className="cw-table cw-record-list-table"><thead><tr>{["Carrier Name","MC #","USDOT #","SCAC","Phone","Email","Status","Quotes","Shipments","Actions"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{carriers.map(c=><tr key={c.id}><td><Link className="cw-text-link font-semibold" href={href+"/"+c.id}>{c.name}</Link></td><td>{c.mcNumber||"—"}</td><td>{c.dotNumber||"—"}</td><td>{c.scac||"—"}</td><td>{c.phone||"—"}</td><td className="break-words">{c.email||"—"}</td><td>{c.isActive?"Active":"Inactive"}</td><td>{c._count.quotes}</td><td>{c._count.shipments}</td><td><Link className="cw-secondary" href={href+"/"+c.id}>View</Link> {actor.canManage&&<Link className="cw-secondary" href={href+"/"+c.id+"/edit"}>Edit</Link>}</td></tr>)}</tbody></table></div>
   {!carriers.length&&<p className="p-8 text-center text-[#5F6B66]">{q||status?"No carriers match these filters.":"No carriers added yet."}</p>}
   <DirectoryPagination href={href} filters={{q,status}} {...pagination}/>
  </section>
 </div>;
}
