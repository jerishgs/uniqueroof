import { db } from "@/lib/db";
import { requireAdmin, HttpError } from "@/lib/session";
import { assertSameOrigin, handle } from "@/lib/http";
import { assertStrongPassword, hashPassword } from "@/lib/security";
import { audit } from "@/lib/audit";

// Admin-only. There is no public registration; designers are created here.
export const GET = handle(async () => {
  await requireAdmin();
  const { data, error } = await db().from("users").select("id, name, email, role, status, created_at").order("created_at", { ascending: false });
  if (error) throw new HttpError(500, "Database error");
  return Response.json({ designers: data });
});

export const POST = handle(async (req) => {
  assertSameOrigin(req);
  const admin = await requireAdmin();
  const body = await req.json().catch(() => null);
  const name = String(body?.name ?? "").trim();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  if (!name || !email.includes("@")) throw new HttpError(400, "Name and valid email required");
  assertStrongPassword(password);

  const { data, error } = await db()
    .from("users")
    .insert({ name, email, password_hash: await hashPassword(password), role: "DESIGNER" })
    .select("id")
    .single();
  if (error) throw new HttpError(409, "A user with this email already exists");
  await audit("designer.created", { userId: admin.id, metadata: { designerId: data.id } });
  return Response.json({ id: data.id }, { status: 201 });
});
