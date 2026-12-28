import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LogoutButton from "@/components/LogoutButton";
import DashboardNav from "@/components/DashboardNav";
import { Search } from "lucide-react";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.userType !== "STAFF") redirect("/login");
  const staff = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, userType: true } });
  if (!staff?.isActive || staff.userType !== "STAFF") redirect("/login");
  return <div className="cw-workspace">
    <header className="cw-appbar">
      <Link href="/dashboard" className="cw-brand">CW Worldwide, Inc.</Link>
      <DashboardNav />
      <div className="cw-user">
        <form action="/dashboard/shipments" method="get" className="cw-header-search" role="search" aria-label="Quick TMS search">
          <input type="hidden" name="status" value="all"/>
          <input type="hidden" name="global" value="1"/>
          <input type="search" name="q" aria-label="Search shipments, customers and staff" placeholder="Search shipments, customers, staff..." maxLength={200} required/>
          <button type="submit" aria-label="Search TMS"><Search size={16} aria-hidden="true"/></button>
        </form>
        <LogoutButton />
      </div>
    </header>
    <main className="cw-main">{children}</main>
  </div>;
}
