"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeDollarSign,
  BarChart3,
  Building2,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Settings,
  Truck,
} from "lucide-react";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Customers", href: "/dashboard/customers", icon: Building2 },
  { name: "Quotes", href: "/dashboard/quotes", icon: FileText },
  { name: "Shipments", href: "/dashboard/shipments", icon: Truck },
  { name: "Carriers", href: "/dashboard/carriers", icon: BadgeDollarSign },
  { name: "Documents", href: "/dashboard/documents", icon: FolderOpen },
  { name: "Reports", href: "/dashboard/reports", icon: BarChart3 },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

export default function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="cw-appnav" aria-label="Main navigation">
      {navigation.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={isActive ? "cw-nav-link is-active" : "cw-nav-link"}
            aria-current={isActive ? "page" : undefined}
          >
            <Icon size={15} aria-hidden="true" />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}