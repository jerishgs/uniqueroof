import { db } from "@/lib/db";
import { requireAdmin, HttpError } from "@/lib/session";
import { assertSameOrigin, handle } from "@/lib/http";
import { assertStrongPassword, hashPassword } from "@/lib/security";
import { audit } from "@/lib/audit";

// Admin-only: edit name, enable/disable, or reset password. Disabling blocks sessions immediately
// because currentUser() re-checks status on every request.
export const PATCH = handle(async (req, { params }) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const { id } = await params;
  const body = await req.json().catch(() => null);
  if (!body) throw new HttpError(400, "JSON body required");
  if (id === admin.id && body.status === "DISABLED") throw new HttpError(400, "You cannot disable your own account");

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 120);
  if (body.status === "ACTIVE" || body.status === "DISABLED") patch.status = body.status;
  if (typeof body.password === "string" && body.password) {
    assertStrongPassword(body.password);
    patch.password_hash = await hashPassword(body.password);
  }
  const { data, error } = await db().from("users").update(patch).eq("id", id).eq("role", "DESIGNER").select("id").maybeSingle();
  if (error) throw new HttpError(500, "Database error");
  if (!data) throw new HttpError(404, "Designer not found");
  await audit("designer.updated", { userId: admin.id, metadata: { designerId: id, fields: Object.keys(patch).filter((k) => k !== "password_hash") } });
  return Response.json({ ok: true });
});
