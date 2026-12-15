import { db } from "@/lib/db";
import { requireUser, HttpError } from "@/lib/session";
import { assertSameOrigin, handle } from "@/lib/http";
import { assertStrongPassword, hashPassword, verifyPassword } from "@/lib/security";
import { audit } from "@/lib/audit";

export const POST = handle(async (req) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const body = await req.json().catch(() => null);
  const current = String(body?.current ?? "");
  const next = String(body?.next ?? "");
  const { data } = await db().from("users").select("password_hash").eq("id", user.id).single();
  if (!data || !(await verifyPassword(current, data.password_hash))) throw new HttpError(401, "Current password is incorrect");
  assertStrongPassword(next);
  await db().from("users").update({ password_hash: await hashPassword(next), updated_at: new Date().toISOString() }).eq("id", user.id);
  await audit("account.password_changed", { userId: user.id });
  return Response.json({ ok: true });
});
