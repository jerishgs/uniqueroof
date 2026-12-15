import { assertSameOrigin, handle } from "@/lib/http";
import { sessionCookie } from "@/lib/session";

export const POST = handle(async (req) => {
  assertSameOrigin(req);
  const res = Response.json({ ok: true });
  res.headers.append("Set-Cookie", `${sessionCookie.name}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
  return res;
});
