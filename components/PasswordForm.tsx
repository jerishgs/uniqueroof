"use client";
import { useState } from "react";

export default function PasswordForm() {
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/account/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: fd.get("current"), next: fd.get("next") }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return setMsg({ kind: "err", text: body.error ?? "Could not change password" });
    e.currentTarget.reset();
    setMsg({ kind: "ok", text: "Password updated" });
  }
  return (
    <form onSubmit={submit} className="grid" style={{ maxWidth: 380 }}>
      <label>Current password<input name="current" type="password" required autoComplete="current-password" /></label>
      <label>New password (min 12, upper, lower, digit)<input name="next" type="password" required minLength={12} autoComplete="new-password" /></label>
      {msg && <p className={msg.kind === "ok" ? "ok" : "error"} role="status">{msg.text}</p>}
      <div><button type="submit">Change password</button></div>
    </form>
  );
}
