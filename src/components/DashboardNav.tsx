"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  BadgeDollarSign,
  BarChart3,
  Building2,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Truck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

type Destination = { name: string; href: string };
type NavItem = { name: string; icon: LucideIcon } & ({ href: string; children?: never } | { href?: never; children: Destination[] });

const navigation: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Shipments", icon: Truck, children: [
    { name: "Shipments", href: "/dashboard/shipments" },
    { name: "Quotes", href: "/dashboard/quotes" },
    { name: "Documents", href: "/dashboard/documents" },
  ] },
  { name: "Customers", href: "/dashboard/customers", icon: Building2 },
  { name: "LSP", icon: BadgeDollarSign, children: [
    { name: "Carriers", href: "/dashboard/carriers" },
  ] },
  { name: "Reports", href: "/dashboard/reports", icon: BarChart3 },
  { name: "Tariffs", href: "/dashboard/tariffs", icon: ClipboardList },
  { name: "Sales", href: "/dashboard/sales", icon: TrendingUp },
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
        const isActive = item.children ? item.children.some(child => active(child.href)) : active(item.href);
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
          <div id={id} className="cw-nav-dropdown-menu" hidden={!expanded}>
            {item.children.map(child => <Link key={child.href} href={child.href} className={active(child.href) ? "is-active" : undefined} aria-current={active(child.href) ? "page" : undefined} onClick={() => setOpen(null)}>{child.name}</Link>)}
          </div>
        </div>;
      })}
    </nav>
  );
}
