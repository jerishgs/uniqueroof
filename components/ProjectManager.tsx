"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Project = {
  id: string; slug: string; client_name: string; project_name: string; location: string | null;
  description: string | null; client_contact: string | null; status: string; access_type: string;
  created_at: string; updated_at: string;
};

export default function ProjectManager({ project, versions, audit, justCreated }: {
  project: Project;
  versions: { version_number: number; created_at: string; project_files: { original_filename: string; file_size: number } | null }[];
  audit: { action: string; created_at: string }[];
  justCreated: boolean;
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/p/${project.slug}` : `/p/${project.slug}`;

  async function call(url: string, init: RequestInit, okText: string) {
    setBusy(true);
    setMsg(null);
    const res = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...(init.headers ?? {}) } });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ kind: "err", text: body.error ?? "Request failed" });
    setMsg({ kind: "ok", text: okText });
    router.refresh();
    return body;
  }

  async function saveDetails(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    await call(`/api/projects/${project.id}`, { method: "PATCH", body: JSON.stringify({
      clientName: fd.get("clientName"), projectName: fd.get("projectName"), location: fd.get("location"),
      description: fd.get("description"), clientContact: fd.get("clientContact"),
    }) }, "Details saved");
  }

  async function setAccess(accessType: "PUBLIC" | "PASSWORD", password?: string) {
    await call(`/api/projects/${project.id}`, { method: "PATCH", body: JSON.stringify({ accessType, password }) }, accessType === "PUBLIC" ? "Access set to public" : "Password protection enabled");
    setNewPassword("");
  }

  async function toggleStatus() {
    await call(`/api/projects/${project.id}`, { method: "PATCH", body: JSON.stringify({ status: project.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" }) }, "Status updated");
  }

  async function remove() {
    if (!confirm("Delete this project? Its public link will stop working immediately.")) return;
    const r = await call(`/api/projects/${project.id}`, { method: "DELETE" }, "Deleted");
    if (r) router.push("/dashboard/projects");
  }

  async function replaceFile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setMsg(null);
    const res = await fetch(`/api/projects/${project.id}/replace`, { method: "POST", body: fd });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setMsg({ kind: "err", text: body.error ?? "Replace failed" });
    setMsg({ kind: "ok", text: `Replaced. Now version ${body.version}; the share link is unchanged.` });
    e.currentTarget.reset();
    router.refresh();
  }

  async function copy() {
    await navigator.clipboard.writeText(shareUrl);
    setMsg({ kind: "ok", text: "Share link copied" });
  }

  return (
    <>
      <div className="actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1>{project.project_name}</h1>
          <p className="muted" style={{ margin: 0 }}>{project.client_name} · <span className={`badge ${project.status === "ACTIVE" ? "" : "off"}`}>{project.status === "ACTIVE" ? "Active" : "Inactive"}</span> · {project.access_type === "PASSWORD" ? "Password protected" : "Public"}</p>
        </div>
        <div className="actions">
          <Link className="btn secondary" href={`/p/${project.slug}`} target="_blank">Preview</Link>
          <button className="secondary" onClick={copy}>Copy share link</button>
        </div>
      </div>
      {justCreated && <p className="ok">Project created. Share link: <code>{shareUrl}</code></p>}
      {msg && <p className={msg.kind === "ok" ? "ok" : "error"} role="status">{msg.text}</p>}

      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", marginTop: 16 }}>
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Details</h2>
          <form onSubmit={saveDetails} className="grid">
            <label>Client name<input name="clientName" defaultValue={project.client_name} required /></label>
            <label>Project name<input name="projectName" defaultValue={project.project_name} required /></label>
            <label>Location<input name="location" defaultValue={project.location ?? ""} /></label>
            <label>Client contact<input name="clientContact" defaultValue={project.client_contact ?? ""} /></label>
            <label>Description<textarea name="description" defaultValue={project.description ?? ""} /></label>
            <div><button disabled={busy} type="submit">Save details</button></div>
          </form>
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0 }}>Access</h2>
          <p className="muted">Share URL: <code style={{ wordBreak: "break-all" }}>{shareUrl}</code></p>
          {project.access_type === "PASSWORD" ? (
            <div className="actions">
              <input type="password" placeholder="New client password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
              <button disabled={busy || newPassword.length < 12} onClick={() => setAccess("PASSWORD", newPassword)}>Change password</button>
              <button className="secondary" disabled={busy} onClick={() => setAccess("PUBLIC")}>Make public</button>
            </div>
          ) : (
            <div className="actions">
              <input type="password" placeholder="Client password (12+)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
              <button disabled={busy || newPassword.length < 12} onClick={() => setAccess("PASSWORD", newPassword)}>Protect with password</button>
            </div>
          )}
          <div className="actions" style={{ marginTop: 16 }}>
            <button className="secondary" disabled={busy} onClick={toggleStatus}>{project.status === "ACTIVE" ? "Deactivate" : "Activate"}</button>
            <button className="danger" disabled={busy} onClick={remove}>Delete</button>
          </div>
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0 }}>Replace design file</h2>
          <form onSubmit={replaceFile} className="grid">
            <input name="file" type="file" accept=".html,.htm,text/html" required />
            <div><button disabled={busy} type="submit">Upload replacement</button></div>
          </form>
          <h2>Versions</h2>
          <table>
            <thead><tr><th>v</th><th>File</th><th>Size</th><th>Date</th></tr></thead>
            <tbody>
              {versions.map((v) => (
                <tr key={v.version_number}>
                  <td>{v.version_number}</td>
                  <td>{v.project_files?.original_filename ?? "—"}</td>
                  <td>{v.project_files ? `${(v.project_files.file_size / 1024).toFixed(0)} KB` : "—"}</td>
                  <td>{new Date(v.created_at).toLocaleDateString("en-IN")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2 style={{ marginTop: 0 }}>Activity</h2>
          <ul style={{ paddingLeft: 18, margin: 0, fontSize: 14 }}>
            {audit.map((a, i) => <li key={i}>{a.action} · {new Date(a.created_at).toLocaleString("en-IN")}</li>)}
            {audit.length === 0 && <li className="muted">No activity yet.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
