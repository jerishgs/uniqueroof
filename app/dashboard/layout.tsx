import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import Logout from "@/components/Logout";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  return (
    <>
      <header className="topbar">
        <Link href="/dashboard" className="brand">Unique Roof · Viewer</Link>
        <nav>
          <Link href="/dashboard/projects">Projects</Link>
          {user.role === "ADMIN" && <Link href="/dashboard/designers">Designers</Link>}
          <Link href="/dashboard/settings" className="hide-sm">Settings</Link>
          <span className="muted hide-sm">{user.name}</span>
          <Logout />
        </nav>
      </header>
      <div className="wrap">{children}</div>
    </>
  );
}
