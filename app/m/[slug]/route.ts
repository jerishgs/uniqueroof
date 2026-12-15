import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { readDesignFile } from "@/lib/storage";
import { grantCookieName, verifyGrant } from "@/lib/access";
import { currentUser } from "@/lib/session";

// Serves the design HTML. Only ever reached by the sandboxed iframe on the branded viewer page.
// The response is locked down: no direct navigation, no framing except by this origin,
// and a CSP that only allows the CDN hosts the designer's file depends on.
const CSP = [
  "default-src 'none'",
  "script-src 'unsafe-inline' https://cdn.jsdelivr.net",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "connect-src 'none'",
  "frame-ancestors 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (req.headers.get("sec-fetch-dest") !== "iframe") {
    return new Response("Open this project through its share link.", { status: 403 });
  }

  const { data: project } = await db()
    .from("projects")
    .select("id, status, access_type, deleted_at, current_file_id")
    .eq("slug", slug)
    .maybeSingle();
  if (!project || project.status !== "ACTIVE" || project.deleted_at) return new Response("Not found", { status: 404 });

  if (project.access_type === "PASSWORD") {
    const token = (await cookies()).get(grantCookieName(slug))?.value;
    if (!(await verifyGrant(token, slug))) return new Response("Password required", { status: 401 });
  }

  const { data: file } = await db().from("project_files").select("storage_key").eq("id", project.current_file_id).maybeSingle();
  if (!file) return new Response("Not found", { status: 404 });
  const bytes = await readDesignFile(file.storage_key);
  if (!bytes) return new Response("Not found", { status: 404 });

  const headers = new Headers({
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": CSP,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
  return new Response(Buffer.from(bytes), { headers });
}
