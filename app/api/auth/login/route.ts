import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/security";
import { createSession, sessionCookie } from "@/lib/session";
import { isLoginBlocked, recordAttempt } from "@/lib/rate-limit";
import { assertSameOrigin, clientIp, handle } from "@/lib/http";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/session";

// A real-looking hash so timing does not reveal whether an email exists.
const DUMMY_HASH = "$2a$12$CwTycUXWue0Thq9StjUM0uJ8.J4tVfFQj8fYz8s6P8x8p3s9M3eW6";

export const POST = handle(async (req) => {
  assertSameOrigin(req);
  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!email || !password) throw new HttpError(400, "Email and password required");
  const ip = clientIp(req);

  if (await isLoginBlocked(email, ip)) {
    throw new HttpError(429, "Too many failed attempts. Try again in 15 minutes.");
  }

  const { data: user } = await db().from("users").select("id, name, email, role, status, password_hash").eq("email", email).maybeSingle();
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok || user.status !== "ACTIVE") {
    await recordAttempt(email, ip, false);
    throw new HttpError(401, "Invalid email or password");
  }
  await recordAttempt(email, ip, true);
  await audit("auth.login", { userId: user.id });

  const token = await createSession({ id: user.id, name: user.name, email: user.email, role: user.role });
  const res = Response.json({ ok: true, role: user.role });
  res.headers.append("Set-Cookie", `${sessionCookie.name}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${sessionCookie.maxAge}`);
  return res;
});
