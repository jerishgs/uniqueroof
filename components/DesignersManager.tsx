"use client";
import { useEffect, useState } from "react";

type Designer = { id: string; name: string; email: string; status: string; created_at: string };

export default function DesignersManager() {
  const [list, setList] = useState<Designer[]>([]);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);

  async function load() {
    const res = await fetch("/api/designers");
    if (res.ok) setList((await res.json()).designers);
  }
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/designers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return setMsg({ kind: "err", text: body.error ?? "Could not create designer" });
    e.currentTarget.reset();
    setMsg({ kind: "ok", text: "Designer created" });
    load();
  }

  async function update(id: string, patch: Record<string, unknown>, okText: string) {
    const res = await fetch(`/api/designers/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) });
    const body = await res.json().catch(() => ({}));
    setMsg(res.ok ? { kind: "ok", text: okText } : { kind: "err", text: body.error ?? "Update failed" });
    load();
  }

  return (
    <>
      <h1>Designers</h1>
      <p className="muted">Only administrators can create or change designer accounts.</p>
      {msg && <p className={msg.kind === "ok" ? "ok" : "error"} role="status">{msg.text}</p>}

      <form onSubmit={create} className="card" style={{ margin: "16px 0" }}>
        <h2 style={{ marginTop: 0 }}>Add designer</h2>
        <div className="form-grid">
          <label>Name<input name="name" required maxLength={120} /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Initial password (min 12, upper, lower, digit)<input name="password" type="password" minLength={12} required autoComplete="new-password" /></label>
        </div>
        <div style={{ marginTop: 14 }}><button type="submit">Create designer</button></div>
      </form>

      <div className="table-wrap card" style={{ padding: 0 }}>
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {list.map((d) => (
              <tr key={d.id}>
                <td>{d.name}</td>
                <td>{d.email}</td>
                <td><span className={`badge ${d.status === "ACTIVE" ? "" : "off"}`}>{d.status === "ACTIVE" ? "Active" : "Disabled"}</span></td>
                <td>
                  <div className="actions">
                    <button className="secondary" onClick={() => update(d.id, { status: d.status === "ACTIVE" ? "DISABLED" : "ACTIVE" }, "Status updated")}>
                      {d.status === "ACTIVE" ? "Disable" : "Enable"}
                    </button>
                    <button className="secondary" onClick={() => {
                      const pw = prompt(`New password for ${d.name} (min 12, upper, lower, digit):`);
                      if (pw) update(d.id, { password: pw }, "Password reset");
                    }}>Reset password</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
