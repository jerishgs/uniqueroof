import { requireUser, HttpError } from "@/lib/session";
import { assertSameOrigin, handle, sha256Hex } from "@/lib/http";
import { validateDesignHtml } from "@/lib/html-validate";
import { createProject, parseProjectInput, type AccessType } from "@/lib/projects";
import { assertStrongPassword } from "@/lib/security";

// Multipart: fields clientName, projectName, location, description, clientContact,
// accessType (PUBLIC|PASSWORD), password (when PASSWORD), file (.html).
export const POST = handle(async (req) => {
  assertSameOrigin(req);
  const user = await requireUser();
  if (user.role !== "DESIGNER" && user.role !== "ADMIN") throw new HttpError(403, "Forbidden");

  const form = await req.formData().catch(() => null);
  if (!form) throw new HttpError(400, "Expected multipart form data");
  const file = form.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "HTML file is required");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const v = validateDesignHtml({ name: file.name, size: file.size, type: file.type }, bytes);
  if (!v.ok) throw new HttpError(400, v.error);

  const accessType: AccessType = form.get("accessType") === "PASSWORD" ? "PASSWORD" : "PUBLIC";
  const password = accessType === "PASSWORD" ? String(form.get("password") ?? "") : null;
  if (password !== null) assertStrongPassword(password);

  const input = parseProjectInput(Object.fromEntries(form.entries()));
  const project = await createProject(input, accessType, password, bytes, file.name.slice(0, 200), bytes.byteLength, await sha256Hex(bytes), user);
  return Response.json({ id: project.id, slug: project.slug }, { status: 201 });
});
