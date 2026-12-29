import Link from "next/link";
import {Search, Truck, Plus, Pencil, ArrowUpRight} from "lucide-react";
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
 return <div className="cw-command cw-customer-directory cw-carrier-directory">
  <header className="cw-command-heading"><h1>CW Carrier Center</h1><span>Manage carrier profiles, contacts, insurance and authority across all transportation services.</span></header>
  <section className="cw-command-section cw-directory-search">
    <header className="cw-command-section-heading"><div><h2><Search size={19} aria-hidden="true"/>Search &amp; Filters</h2><p>Find a carrier by name, registration number or contact information.</p></div>{actor.canManage&&<Link href={href+"/new"} className="cw-primary"><Plus size={16} aria-hidden="true"/>Add Carrier</Link>}</header>
  <form action={href} method="get" className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-[#D8DCD8] bg-white p-4">
   <label className="grid min-w-0 flex-1 gap-2 text-sm font-semibold">Search Carriers<input type="search" name="q" defaultValue={q} placeholder="Carrier name, MC #, DOT #, SCAC, phone or email" maxLength={200} className="rounded-lg border border-[#D8DCD8] px-3 py-2 font-normal"/></label>
   <label className="grid gap-2 text-sm font-semibold">Status<select name="status" defaultValue={status} className="rounded-lg border border-[#D8DCD8] bg-white px-3 py-2"><option value="">All</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label><button className="cw-primary" type="submit">Search</button><Link href={href} className="cw-secondary">Clear Filters</Link>
  </form>
  </section>
  <section className="cw-command-section cw-directory-results">
   <header className="cw-directory-results-toolbar"><div><h2><Truck size={19} aria-hidden="true"/>Carriers</h2><p>{total.toLocaleString("en-US")} matching {total===1?"carrier":"carriers"}</p></div></header>
   <div className="cw-table-scroll" tabIndex={0} aria-label="Carrier results"><table className="cw-table cw-record-list-table cw-directory-table cw-carriers-table"><thead><tr>{["Carrier Name","MC #","USDOT #","SCAC","Phone","Email","Status","Quotes","Shipments","Actions"].map(h=><th scope="col" key={h}>{h}</th>)}</tr></thead><tbody>{carriers.map(c=><tr key={c.id}><td><Link className="cw-directory-name" href={href+"/"+c.id}>{c.name}</Link></td><td>{c.mcNumber||"—"}</td><td>{c.dotNumber||"—"}</td><td>{c.scac||"—"}</td><td>{c.phone||"—"}</td><td className="break-words">{c.email||"—"}</td><td><span className={"cw-directory-status"+(c.isActive?" is-active":"")}>{c.isActive?"Active":"Inactive"}</span></td>{[c._count.quotes,c._count.shipments].map((count,i)=><td className="cw-directory-number" key={i}><span className={"cw-directory-count"+(count?" has-count":"")}>{count.toLocaleString("en-US")}</span></td>)}<td><div className="cw-directory-actions"><Link className="cw-secondary" href={href+"/"+c.id}>View <ArrowUpRight size={13} aria-hidden="true"/></Link>{actor.canManage&&<Link className="cw-secondary" href={href+"/"+c.id+"/edit"}><Pencil size={13} aria-hidden="true"/>Edit</Link>}</div></td></tr>)}</tbody></table></div>
   {!carriers.length&&<p className="p-8 text-center text-[#5F6B66]">{q||status?"No carriers match these filters.":"No carriers added yet."}</p>}
   <DirectoryPagination href={href} filters={{q,status}} {...pagination}/>
  </section>
 </div>;
}
