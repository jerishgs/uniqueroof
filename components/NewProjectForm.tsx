"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const MAX_MB = Number(process.env.NEXT_PUBLIC_MAX_UPLOAD_MB ?? 25);

export default function NewProjectForm() {
  const router = useRouter();
  const [access, setAccess] = useState<"PUBLIC" | "PASSWORD">("PUBLIC");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Uses XHR so the upload shows real progress.
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const file = fd.get("file") as File | null;
    if (!file || file.size === 0) return setError("Choose an HTML file");
    if (!/\.html?$/i.test(file.name)) return setError("Only .html files are accepted");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`File must be under ${MAX_MB} MB`);
    if (access === "PASSWORD" && String(fd.get("password") ?? "").length < 12) return setError("Client password must be at least 12 characters");

    setBusy(true);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/projects");
    xhr.upload.onprogress = (ev) => ev.lengthComputable && setProgress(Math.round((ev.loaded / ev.total) * 100));
    xhr.onload = () => {
      setBusy(false);
      const body = safeJson(xhr.responseText);
      if (xhr.status === 201 && body?.slug) {
        router.push(`/dashboard/projects/${body.id}?created=1`);
      } else {
        setError(body?.error ?? "Upload failed");
      }
    };
    xhr.onerror = () => {
      setBusy(false);
      setError("Network error during upload");
    };
    xhr.send(fd);
  }

  return (
    <form onSubmit={submit} className="card" style={{ marginTop: 16 }}>
      <div className="form-grid">
        <label>Client / company name *<input name="clientName" required maxLength={120} /></label>
        <label>Project name *<input name="projectName" required maxLength={160} /></label>
        <label>Location<input name="location" maxLength={200} /></label>
        <label>Client contact (optional)<input name="clientContact" maxLength={200} /></label>
        <label className="full">Description<textarea name="description" maxLength={2000} /></label>
        <label className="full">Design file (.html) *<input name="file" type="file" accept=".html,.htm,text/html" required /></label>
        <label>Client access
          <select name="accessType" value={access} onChange={(e) => setAccess(e.target.value as "PUBLIC" | "PASSWORD")}>
            <option value="PUBLIC">Public — anyone with the link</option>
            <option value="PASSWORD">Password protected</option>
          </select>
        </label>
        {access === "PASSWORD" && (
          <label>Client password (min 12, upper, lower, digit)<input name="password" type="password" autoComplete="new-password" minLength={12} required /></label>
        )}
      </div>
      {busy && <progress value={progress} max={100} style={{ width: "100%", marginTop: 16 }} aria-label="Upload progress" />}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions" style={{ marginTop: 16 }}>
        <button type="submit" disabled={busy}>{busy ? `Uploading ${progress}%` : "Create project"}</button>
      </div>
    </form>
  );
}

function safeJson(s: string): any {
  try { return JSON.parse(s); } catch { return null; }
}
