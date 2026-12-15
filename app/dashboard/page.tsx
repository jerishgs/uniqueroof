import Link from "next/link";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// All numbers come from the database. Admins see the whole platform; designers see their own work.
export default async function Dashboard() {
  const user = (await currentUser())!;
  const scope = (q: any) => (user.role === "ADMIN" ? q : q.eq("designer_id", user.id));

  const [total, active, inactive, recent, designers, storage] = await Promise.all([
    scope(db().from("projects").select("id", { count: "exact", head: true })).is("deleted_at", null),
    scope(db().from("projects").select("id", { count: "exact", head: true })).is("deleted_at", null).eq("status", "ACTIVE"),
    scope(db().from("projects").select("id", { count: "exact", head: true })).is("deleted_at", null).eq("status", "INACTIVE"),
    scope(db().from("projects").select("id, slug, client_name, project_name, created_at")).is("deleted_at", null).order("created_at", { ascending: false }).limit(5),
    user.role === "ADMIN" ? db().from("users").select("id", { count: "exact", head: true }).eq("role", "DESIGNER") : Promise.resolve({ count: null }),
    db().from("project_files").select("file_size"),
  ]);

  const totalBytes = (storage.data ?? []).reduce((n: number, r: { file_size: number }) => n + Number(r.file_size), 0);

  return (
    <>
      <h1>Dashboard</h1>
      <p className="muted">Welcome back, {user.name}.</p>
      <div className="grid stats" style={{ marginTop: 16 }}>
        <Stat label="Total projects" value={total.count ?? 0} />
        <Stat label="Active" value={active.count ?? 0} />
        <Stat label="Inactive" value={inactive.count ?? 0} />
        {designers.count !== null && <Stat label="Designers" value={designers.count ?? 0} />}
        <Stat label="Stored HTML" value={`${(totalBytes / 1024 / 1024).toFixed(2)} MB`} />
      </div>

      <div className="actions" style={{ margin: "24px 0 8px" }}>
        <Link href="/dashboard/projects/new" className="btn">New project</Link>
        <Link href="/dashboard/projects" className="btn secondary">All projects</Link>
      </div>

      <h2>Recently created</h2>
      <div className="table-wrap card" style={{ padding: 0 }}>
        <table>
          <thead><tr><th>Project</th><th>Client</th><th>Created</th></tr></thead>
          <tbody>
            {(recent.data ?? []).length === 0 && <tr><td colSpan={3} className="muted">No projects yet.</td></tr>}
            {(recent.data ?? []).map((p: any) => (
              <tr key={p.id}>
                <td><Link href={`/dashboard/projects/${p.id}`}>{p.project_name}</Link></td>
                <td>{p.client_name}</td>
                <td>{new Date(p.created_at).toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card">
      <div className="stat-v">{value}</div>
      <div className="stat-l">{label}</div>
    </div>
  );
}
