import Image from "next/image";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import LogoutButton from "@/components/LogoutButton";
import DashboardNav from "@/components/DashboardNav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.userType !== "STAFF") redirect("/login");
  const staff = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, userType: true } });
  if (!staff?.isActive || staff.userType !== "STAFF") redirect("/login");
  return <div className="cw-workspace">
    <header className="cw-appbar">
      <Link href="/dashboard" className="cw-brand"><Image src="/cw-logo.png" alt="CW Worldwide" width={38} height={38} className="cw-brand-logo" priority /><span>CW TMS</span></Link>
      <DashboardNav />
      <div className="cw-user"><span title={session.user.name || undefined}>{session.user.name || "CW User"}</span><LogoutButton /></div>
    </header>
    <main className="cw-main">{children}</main>
  </div>;
}
