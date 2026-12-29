import CustomerExcelActions from "@/components/operations/CustomerExcelActions";
import { DirectoryFilters, DirectoryPagination } from "@/components/operations/DirectorySearch";
import { directoryQuery, directoryPage, commodityDirectoryWhere, type DirectoryParams } from "@/lib/directory-search";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Package, Plus, Search, ArrowLeft, Pencil } from "lucide-react";

import { prisma } from "@/lib/prisma";

function formatValue(value: unknown) {
  return value ? value.toString() : "Not set";
}

function formatPieceType(value: string | null) {
  return value ? value.replaceAll("_", " ") : "Not set";
}

export default async function CustomerCommoditiesPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<DirectoryParams>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const description = directoryQuery(query, "description");
  const nmfc = directoryQuery(query, "nmfc");
  const customer = await prisma.customer.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!customer) notFound();
  const where = commodityDirectoryWhere(id, description, nmfc);
  const total = await prisma.commodity.count({ where });
  const pagination = directoryPage(query, total);
  const commodities = await prisma.commodity.findMany({ where, skip: pagination.skip, take: pagination.take, orderBy: [{ name: "asc" }, { id: "asc" }] });
  const href = `/dashboard/customers/${id}/commodities`;

  return <div className="cw-command cw-account-workspace cw-customer-directory">
    <header className="cw-command-heading">
      <h1>{customer.name}</h1>
      <span>Saved Commodities · Manage reusable freight information for faster quoting.</span>
    </header>
    <div className="cw-account-navigation"><Link href={`/dashboard/customers/${customer.id}`} className="cw-secondary"><ArrowLeft size={15} aria-hidden="true"/>Return to Profile</Link></div>
    <section className="cw-command-section cw-directory-search">
      <header className="cw-command-section-heading">
        <div><h2><Search size={19} aria-hidden="true"/>Search &amp; Filters</h2><p>Find saved freight by commodity description or NMFC number.</p></div>
        <div className="cw-directory-actions"><Link href={href+"/new"} className="cw-primary"><Plus size={16} aria-hidden="true"/>Add Commodity</Link></div>
      </header>
      <DirectoryFilters href={href} fields={[{name:"description",label:"Commodity Description",value:description,placeholder:"Type commodity description"},{name:"nmfc",label:"NMFC #",value:nmfc,placeholder:"Type NMFC number"}]} />
    </section>
    <section className="cw-command-section cw-directory-results">
      <header className="cw-directory-results-toolbar">
        <div><h2><Package size={19} aria-hidden="true"/>Saved Commodities</h2><p>{total.toLocaleString("en-US")} matching {total===1?"commodity":"commodities"}</p></div>
        <CustomerExcelActions kind="commodities" customerId={customer.id}/>
      </header>
      <div className="cw-table-scroll" tabIndex={0} aria-label="Saved commodity results">
        <table className="cw-table cw-record-list-table cw-directory-table">
          <thead><tr>{["Commodity Description","Freight Class","NMFC #","Piece Type","Weight (lbs)","Dimensions (in)","Actions"].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>{commodities.map(commodity=><tr key={commodity.id}>
            <td><span className="cw-directory-name">{commodity.description||commodity.name}</span>{commodity.description&&commodity.name!==commodity.description&&<div className="cw-directory-meta">{commodity.name}</div>}</td>
            <td>{commodity.freightClass||"Not set"}</td>
            <td>{commodity.nmfc||"Not set"}</td>
            <td>{formatPieceType(commodity.pieceType)}</td>
            <td>{formatValue(commodity.weightLbs)}</td>
            <td>{[commodity.lengthIn,commodity.widthIn,commodity.heightIn].every(value=>value==null)?"Not set":[commodity.lengthIn,commodity.widthIn,commodity.heightIn].map(formatValue).join(" × ")}</td>
            <td><Link href={href+"/"+commodity.id+"/edit"} className="cw-secondary" aria-label={"Edit "+(commodity.description||commodity.name)}><Pencil size={14} aria-hidden="true"/>Edit</Link></td>
          </tr>)}</tbody>
        </table>
      </div>
      {!commodities.length&&<div className="cw-directory-empty"><Package size={28} aria-hidden="true"/><h3>{description||nmfc?"No matching commodities":"No saved commodities yet"}</h3><p>{description||nmfc?"Try a different search or clear the filters.":"Saved commodities will appear here once they are added to this customer profile."}</p>{!description&&!nmfc&&<Link href={href+"/new"} className="cw-primary"><Plus size={16} aria-hidden="true"/>Add First Commodity</Link>}</div>}
      <DirectoryPagination href={href} filters={{description,nmfc}} {...pagination}/>
    </section>
  </div>;
}
