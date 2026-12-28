import Link from "next/link";
import { DIRECTORY_PAGE_SIZE } from "@/lib/directory-search";

type Field = { name: string; label: string; value: string; placeholder: string };
export function DirectoryFilters({ href, fields }: { href: string; fields: Field[] }) {
  return <form key={JSON.stringify(fields.map(f=>f.value))} action={href} method="get" className="mb-5 flex flex-wrap items-end gap-3 rounded-xl border border-[#D8DCD8] bg-white p-4">
    {fields.map(field => <label key={field.name} className="grid min-w-0 w-full gap-1.5 text-sm font-semibold text-[#29333c] sm:w-auto sm:flex-1">
      {field.label}
      <input type="search" name={field.name} defaultValue={field.value} maxLength={200} placeholder={field.placeholder} className="w-full min-w-0 rounded-lg border border-[#D8DCD8] bg-white px-3 py-2 text-sm font-normal outline-none focus:border-[#0F6B31]" />
    </label>)}
    <button type="submit" className="cw-primary">Search</button>
    <Link href={href} className="cw-secondary">Clear Filters</Link>
  </form>;
}

export function DirectoryPagination({ href, filters, page, pages, total }: {
  href: string; filters: Record<string,string>; page: number; pages: number; total: number;
}) {
  function pageHref(next: number) {
    const query = new URLSearchParams(Object.entries(filters).filter(([,value])=>!!value));
    if (next > 1) query.set("page", String(next));
    return href + (query.size ? "?" + query.toString() : "");
  }
  const first = total ? (page-1)*DIRECTORY_PAGE_SIZE+1 : 0;
  const last = Math.min(page*DIRECTORY_PAGE_SIZE,total);
  return <nav aria-label="Results pagination" className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8DCD8] px-6 py-4 text-sm text-[#5F6B66]">
    <span>Showing {first}–{last} of {total} results</span>
    <div className="flex flex-wrap items-center gap-2">
      {page>1 ? <Link className="cw-secondary" href={pageHref(1)}>First</Link> : <button type="button" className="cw-secondary opacity-50" disabled>First</button>}
      {page>1 ? <Link className="cw-secondary" href={pageHref(page-1)}>Previous</Link> : <button type="button" className="cw-secondary opacity-50" disabled>Previous</button>}
      <span className="px-2">Page {page} of {pages}</span>
      {page<pages ? <Link className="cw-secondary" href={pageHref(page+1)}>Next</Link> : <button type="button" className="cw-secondary opacity-50" disabled>Next</button>}
      {page<pages ? <Link className="cw-secondary" href={pageHref(pages)}>Last</Link> : <button type="button" className="cw-secondary opacity-50" disabled>Last</button>}
    </div>
  </nav>;
}
