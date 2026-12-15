import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/security";
import { issueGrant, grantCookieName, GRANT_TTL } from "@/lib/access";
import { isLoginBlocked, recordAttempt } from "@/lib/rate-limit";
import { assertSameOrigin, clientIp, handle } from "@/lib/http";
import { HttpError } from "@/lib/session";

// Client enters the project password. Failures are rate-limited under a per-project key.
export const POST = handle(async (req, { params }) => {
  assertSameOrigin(req);
  const { slug } = await params;
  const form = await req.formData().catch(() => null);
  const password = String(form?.get("password") ?? "");
  const key = `project:${slug}`;
  const ip = clientIp(req);

  if (await isLoginBlocked(key, ip)) throw new HttpError(429, "Too many attempts. Try again later.");

  const { data: project } = await db()
    .from("projects")
    .select("access_type, password_hash, status, deleted_at")
    .eq("slug", slug)
    .maybeSingle();
  if (!project || project.status !== "ACTIVE" || project.deleted_at || project.access_type !== "PASSWORD") {
    throw new HttpError(404, "Not found");
  }
  const ok = await verifyPassword(password, project.password_hash!);
  await recordAttempt(key, ip, ok);
  if (!ok) throw new HttpError(401, "Incorrect password");

  const token = await issueGrant(slug);
  return new Response(null, {
    status: 303,
    headers: {
      Location: new URL(`/p/${slug}`, req.url).toString(),
      "Set-Cookie": `${grantCookieName(slug)}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${GRANT_TTL}`,
    },
  });
});
