import { db } from "./db";

const WINDOW_MINUTES = 15;
const MAX_FAILURES = 5;

/** DB-backed limiter: counts recent failed attempts per email and per IP. */
export async function isLoginBlocked(email: string, ip: string | null): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const byEmail = await db()
    .from("login_attempts")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .eq("success", false)
    .gte("created_at", since);
  if ((byEmail.count ?? 0) >= MAX_FAILURES) return true;
  if (ip) {
    const byIp = await db()
      .from("login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("ip", ip)
      .eq("success", false)
      .gte("created_at", since);
    if ((byIp.count ?? 0) >= MAX_FAILURES * 4) return true;
  }
  return false;
}

export async function recordAttempt(email: string, ip: string | null, success: boolean): Promise<void> {
  await db().from("login_attempts").insert({ email, ip, success });
}
