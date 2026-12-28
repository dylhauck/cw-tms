"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { accountingGroups } from "@/lib/accounting-navigation";
import { reportLinks } from "@/lib/report-navigation";
import { tariffLinks } from "@/lib/tariff-navigation";
import {
  BadgeDollarSign,
  BarChart3,
  Building2,
  Calculator,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Truck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

type Destination = { name: string; href: string; heading?: string };
function groupDestinations(items: Destination[]) {
  const groups: { heading: string; links: Destination[] }[] = [];
  for (const item of items) {
    if (item.heading || !groups.length) groups.push({ heading: item.heading || "", links: [] });
    groups[groups.length - 1].links.push(item);
  }
  return groups;
}
type NavItem = { name: string; icon: LucideIcon } & ({ href: string; children?: never } | { href?: never; children: Destination[] });

const navigation: NavItem[] = [
  { name: "Command Center", href: "/dashboard", icon: LayoutDashboard },
  { name: "Shipments", icon: Truck, children: [
    { name: "Create Shipment", href: "/dashboard/shipments/new" },
    { name: "Shipment Search", href: "/dashboard/shipments" },
    ...[
      ["LTL", "LTL", "ltl"],
      ["Truckload", "Truckload", "truckload"],
      ["Intermodal", "Intermodal", "intermodal"],
      ["Parcel", "Parcel", "parcel"],
      ["Cartage", "Cartage", "cartage"],
      ["Drayage", "Drayage", "drayage"],
      ["Domestic Freight", "Domestic", "domestic"],
    ].flatMap(([heading, label, mode]) => [
      { name: "Create " + label + " Shipment", href: "/dashboard/shipments/new?mode=" + mode, heading },
      { name: label + " Search", href: "/dashboard/shipments?mode=" + mode },
    ]),
    { name: "Create Air Shipment", href: "/dashboard/shipments/new?mode=air", heading: "International" },
    { name: "Create Ocean Shipment", href: "/dashboard/shipments/new?mode=ocean" },
    { name: "Search International Shipments", href: "/dashboard/shipments?mode=international" },
  ] },
  { name: "Accounting", icon: Calculator, children: accountingGroups.flatMap(group =>
    group.links.map((link, index) => ({
      name: link.name,
      href: "/dashboard/accounting/" + link.slug,
      ...(index === 0 ? { heading: group.heading } : {}),
    }))
  ) },
  { name: "Customers", icon: Building2, children: [
    { name: "Companies", href: "/dashboard/customers" },
    { name: "Create New Company", href: "/dashboard/customers/new" },
    { name: "Staff", href: "/dashboard/customers/staff" },
  ] },
  { name: "LSP", icon: BadgeDollarSign, children: [
    { name: "Organizations", href: "/dashboard/lsp/organizations" },
    { name: "Factoring Companies", href: "/dashboard/lsp/factoring-companies" },
    { name: "Staff", href: "/dashboard/lsp/staff" },
    { name: "Content Templates", href: "/dashboard/lsp/content-templates" },
    { name: "Carriers", href: "/dashboard/carriers" },
    { name: "Workflow Automation", href: "/dashboard/lsp/workflow-automation" },
  ] },
  { name: "Reports", icon: BarChart3, children: reportLinks.map(({ name, href }) => ({ name, href })) },
  { name: "Tariffs", icon: ClipboardList, children: tariffLinks.map(({ name, href }) => ({ name, href })) },
  { name: "Sales", icon: TrendingUp, children: [
    { name: "Sales Dashboard", href: "/dashboard/sales" },
    { name: "Commissions", href: "/dashboard/sales/commissions" },
  ] },
];

export default function DashboardNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const active = (href: string) => pathname === href || (href !== "/dashboard" && pathname.startsWith(href + "/"));

  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!navRef.current?.contains(event.target as Node)) setOpen(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape" && open) {
        setOpen(null);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <nav ref={navRef} className="cw-appnav" aria-label="Main navigation" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(null);
    }}>
      {navigation.map(item => {
        const Icon = item.icon;
        const isActive = item.children ? item.children.some(child => active(child.href.split("?")[0])) || (item.name === "Shipments" && active("/dashboard/quotes")) || (item.name === "Reports" && active("/dashboard/reports")) : active(item.href);
        const className = "cw-nav-link" + (isActive ? " is-active" : "");
        if (!item.children) {
          return <Link key={item.name} href={item.href} className={className} aria-current={isActive ? "page" : undefined} onClick={() => setOpen(null)}>
            <Icon size={15} aria-hidden="true" />{item.name}
          </Link>;
        }
        const expanded = open === item.name;
        const id = "cw-nav-" + item.name.toLowerCase();
        return <div className="cw-nav-dropdown" key={item.name}>
          <button type="button" ref={expanded ? triggerRef : undefined} className={className + " cw-nav-trigger"} aria-expanded={expanded} aria-controls={id} onClick={() => setOpen(expanded ? null : item.name)}>
            <Icon size={15} aria-hidden="true" />{item.name}<ChevronDown size={13} aria-hidden="true" />
          </button>
          <div id={id} className={"cw-nav-dropdown-menu" + (item.name === "Shipments" || item.name === "Accounting" ? " cw-grouped-dropdown-menu" : "")} hidden={!expanded}>
            {groupDestinations(item.children).map(group => <div key={group.heading || "general"} className="cw-nav-group">{group.heading && <div className="cw-nav-group-heading">{group.heading}</div>}{group.links.map(child => <Link key={child.href} href={child.href} onClick={() => setOpen(null)}>{child.name}</Link>)}</div>)}
          </div>
        </div>;
      })}
    </nav>
  );
}
