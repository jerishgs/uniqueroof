import { requireUser, HttpError } from "@/lib/session";
import { assertSameOrigin, handle, sha256Hex } from "@/lib/http";
import { validateDesignHtml } from "@/lib/html-validate";
import { loadProject, replaceProjectFile } from "@/lib/projects";

export const POST = handle(async (req, { params }) => {
  assertSameOrigin(req);
  const user = await requireUser();
  const { id } = await params;
  const project = await loadProject(id, user);
  if (project.status !== "ACTIVE") throw new HttpError(409, "Activate the project before replacing its file");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new HttpError(400, "HTML file is required");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const v = validateDesignHtml({ name: file.name, size: file.size, type: file.type }, bytes);
  if (!v.ok) throw new HttpError(400, v.error);

  const result = await replaceProjectFile(id, bytes, file.name.slice(0, 200), bytes.byteLength, await sha256Hex(bytes), user);
  return Response.json({ ok: true, version: result.version });
});
