import { db } from "@/lib/db";
import { requireUser, HttpError } from "@/lib/session";
import { assertSameOrigin, handle } from "@/lib/http";
import { assertStrongPassword, hashPassword } from "@/lib/security";
import { audit } from "@/lib/audit";
import { loadProject, parseProjectInput, softDeleteProject } from "@/lib/projects";

// PATCH: edit details, access mode, password, or active status. Slug never changes.
export const PATCH = handle(async (req, { params }) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { id } = await params;
  const project = await loadProject(id, user);
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) throw new HttpError(400, "JSON body required");

  const patch: Record<string, unknown> = {};
  if ("clientName" in body || "projectName" in body || "location" in body || "description" in body || "clientContact" in body) {
    const merged = parseProjectInput({
      clientName: body.clientName ?? project.client_name,
      projectName: body.projectName ?? project.project_name,
      location: body.location ?? project.location,
      description: body.description ?? project.description,
      clientContact: body.clientContact ?? project.client_contact,
    });
    Object.assign(patch, {
      client_name: merged.clientName,
      project_name: merged.projectName,
      location: merged.location ?? null,
      description: merged.description ?? null,
      client_contact: merged.clientContact ?? null,
    });
  }
  if (body.accessType !== undefined) {
    if (body.accessType === "PUBLIC") {
      patch.access_type = "PUBLIC";
      patch.password_hash = null;
    } else if (body.accessType === "PASSWORD") {
      const pw = String(body.password ?? "");
      assertStrongPassword(pw);
      patch.access_type = "PASSWORD";
      patch.password_hash = await hashPassword(pw);
    } else {
      throw new HttpError(400, "Invalid access type");
    }
  }
  if (body.status !== undefined) {
    if (body.status !== "ACTIVE" && body.status !== "INACTIVE") throw new HttpError(400, "Invalid status");
    patch.status = body.status;
  }
  if (Object.keys(patch).length === 0) throw new HttpError(400, "Nothing to update");
  patch.updated_at = new Date().toISOString();

  const { error } = await db().from("projects").update(patch).eq("id", id);
  if (error) throw new HttpError(500, "Database error");
  await audit("project.updated", { userId: user.id, projectId: id, metadata: { fields: Object.keys(patch).filter((k) => k !== "password_hash") } });
  return Response.json({ ok: true });
});

// DELETE: soft delete. The public URL stops working immediately.
export const DELETE = handle(async (req, { params }) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { id } = await params;
  await loadProject(id, user);
  await softDeleteProject(id, user);
  return Response.json({ ok: true });
});
