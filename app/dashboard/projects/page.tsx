import Link from "next/link";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 15;
const SORTS: Record<string, { col: string; asc: boolean }> = {
  newest: { col: "created_at", asc: false },
  oldest: { col: "created_at", asc: true },
  client: { col: "client_name", asc: true },
  project: { col: "project_name", asc: true },
};

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = (await currentUser())!;
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 100);
  const status = sp.status === "ACTIVE" || sp.status === "INACTIVE" ? sp.status : "";
  const access = sp.access === "PUBLIC" || sp.access === "PASSWORD" ? sp.access : "";
  const sort = SORTS[sp.sort ?? "newest"] ?? SORTS.newest;
  const page = Math.max(1, Number(sp.page) || 1);

  let query = db()
    .from("projects")
    .select("id, client_name, project_name, location, status, access_type, created_at, designer:users!projects_designer_id_fkey(name)", { count: "exact" })
    .is("deleted_at", null)
    .order(sort.col, { ascending: sort.asc })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (user.role !== "ADMIN") query = query.eq("designer_id", user.id);
  if (status) query = query.eq("status", status);
  if (access) query = query.eq("access_type", access);
  if (q) {
    const safe = q.replace(/[%_,()]/g, " ");
    query = query.or(`client_name.ilike.%${safe}%,project_name.ilike.%${safe}%,location.ilike.%${safe}%`);
  }
  const { data, count, error } = await query;
  if (error) throw new Error("Could not load projects");

  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));
  const qs = (over: Record<string, string | number>) => {
    const p = new URLSearchParams({ q, status, access, sort: sp.sort ?? "newest", page: String(page), ...Object.fromEntries(Object.entries(over).map(([k, v]) => [k, String(v)])) });
    return `?${p.toString()}`;
  };

  return (
    <>
      <div className="actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1>Projects</h1>
        <Link href="/dashboard/projects/new" className="btn">New project</Link>
      </div>
      <form className="toolbar" method="get">
        <input name="q" defaultValue={q} placeholder="Search client, project or location" style={{ flex: "1 1 240px" }} />
        <select name="status" defaultValue={status}>
          <option value="">All statuses</option><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option>
        </select>
        <select name="access" defaultValue={access}>
          <option value="">All access</option><option value="PUBLIC">Public</option><option value="PASSWORD">Password</option>
        </select>
        <select name="sort" defaultValue={sp.sort ?? "newest"}>
          <option value="newest">Newest</option><option value="oldest">Oldest</option><option value="client">Client A–Z</option><option value="project">Project A–Z</option>
        </select>
        <button type="submit" className="secondary">Apply</button>
      </form>

      <div className="table-wrap card" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr><th>Project</th><th>Client</th><th>Location</th><th className="hide-sm">Created by</th><th>Created</th><th>Status</th><th>Access</th></tr>
          </thead>
          <tbody>
            {(data ?? []).length === 0 && <tr><td colSpan={7} className="muted">No projects match.</td></tr>}
            {(data ?? []).map((p: any) => (
              <tr key={p.id}>
                <td><Link href={`/dashboard/projects/${p.id}`}>{p.project_name}</Link></td>
                <td>{p.client_name}</td>
                <td>{p.location ?? "—"}</td>
                <td className="hide-sm">{p.designer?.name ?? "—"}</td>
                <td>{new Date(p.created_at).toLocaleDateString("en-IN")}</td>
                <td><span className={`badge ${p.status === "ACTIVE" ? "" : "off"}`}>{p.status === "ACTIVE" ? "Active" : "Inactive"}</span></td>
                <td>{p.access_type === "PASSWORD" ? "Password" : "Public"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="actions" style={{ marginTop: 16, alignItems: "center" }}>
        {page > 1 && <Link className="btn secondary" href={qs({ page: page - 1 })}>Previous</Link>}
        <span className="muted">Page {page} of {pages}</span>
        {page < pages && <Link className="btn secondary" href={qs({ page: page + 1 })}>Next</Link>}
      </div>
    </>
  );
}
