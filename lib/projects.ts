import { db } from "./db";
import { makeSlug, makeStorageKey, hashPassword } from "./security";
import { putDesignFile, deleteDesignFile } from "./storage";
import { audit } from "./audit";
import type { SessionUser } from "./session";
import { HttpError } from "./session";

export type AccessType = "PUBLIC" | "PASSWORD";

export type ProjectInput = {
  clientName: string;
  projectName: string;
  location?: string;
  description?: string;
  clientContact?: string;
};

function clean(s: string | undefined, max: number): string | null {
  const t = (s ?? "").trim();
  if (t.length > max) throw new HttpError(400, `Field exceeds ${max} characters`);
  return t || null;
}

export function parseProjectInput(raw: Record<string, unknown>): ProjectInput {
  const clientName = clean(String(raw.clientName ?? ""), 120);
  const projectName = clean(String(raw.projectName ?? ""), 160);
  if (!clientName || !projectName) throw new HttpError(400, "Client and project name are required");
  return {
    clientName,
    projectName,
    location: clean(String(raw.location ?? ""), 200) ?? undefined,
    description: clean(String(raw.description ?? ""), 2000) ?? undefined,
    clientContact: clean(String(raw.clientContact ?? ""), 200) ?? undefined,
  };
}

/** Designers only see their own projects; admins see all. */
export function assertCanEdit(project: { designer_id: string }, user: SessionUser): void {
  if (user.role !== "ADMIN" && project.designer_id !== user.id) throw new HttpError(404, "Project not found");
}

export async function loadProject(id: string, user: SessionUser) {
  const { data, error } = await db().from("projects").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
  if (error) throw new HttpError(500, "Database error");
  if (!data) throw new HttpError(404, "Project not found");
  assertCanEdit(data, user);
  return data;
}

/**
 * Creates a project and its first file. Supabase-js has no multi-statement transaction,
 * so on failure we compensate by deleting the blob and the partial rows.
 */
export async function createProject(input: ProjectInput, accessType: AccessType, password: string | null, bytes: Uint8Array, filename: string, size: number, sha256: string, user: SessionUser) {
  const passwordHash = accessType === "PASSWORD" ? await hashPassword(password!) : null;
  const storageKey = makeStorageKey();
  await putDesignFile(storageKey, bytes);
  const cleanupBlob = () => deleteDesignFile(storageKey).catch(() => {});

  let projectId: string | null = null;
  try {
    const slug = makeSlug(input.clientName + " " + input.projectName);
    const { data: project, error: pErr } = await db()
      .from("projects")
      .insert({
        client_name: input.clientName,
        project_name: input.projectName,
        location: input.location ?? null,
        description: input.description ?? null,
        client_contact: input.clientContact ?? null,
        slug,
        designer_id: user.id,
        access_type: accessType,
        password_hash: passwordHash,
      })
      .select("id, slug")
      .single();
    if (pErr || !project) throw new Error(pErr?.message ?? "insert failed");
    projectId = project.id;

    const { data: file, error: fErr } = await db()
      .from("project_files")
      .insert({ project_id: projectId, storage_key: storageKey, original_filename: filename, file_size: size, mime_type: "text/html", sha256, uploaded_by: user.id })
      .select("id")
      .single();
    if (fErr || !file) throw new Error(fErr?.message ?? "file insert failed");

    await db().from("project_versions").insert({ project_id: projectId, file_id: file.id, version_number: 1 });
    await db().from("projects").update({ current_file_id: file.id }).eq("id", projectId);
    await audit("project.created", { userId: user.id, projectId, metadata: { accessType } });
    return project;
  } catch (e) {
    if (projectId) await db().from("projects").delete().eq("id", projectId);
    await cleanupBlob();
    throw e;
  }
}

/** Replaces the file; keeps the slug and project id, adds a new version row. */
export async function replaceProjectFile(projectId: string, bytes: Uint8Array, filename: string, size: number, sha256: string, user: SessionUser) {
  const storageKey = makeStorageKey();
  await putDesignFile(storageKey, bytes);
  const cleanupBlob = () => deleteDesignFile(storageKey).catch(() => {});
  try {
    const { data: file, error: fErr } = await db()
      .from("project_files")
      .insert({ project_id: projectId, storage_key: storageKey, original_filename: filename, file_size: size, mime_type: "text/html", sha256, uploaded_by: user.id })
      .select("id")
      .single();
    if (fErr || !file) throw new Error(fErr?.message ?? "file insert failed");
    const { data: last } = await db().from("project_versions").select("version_number").eq("project_id", projectId).order("version_number", { ascending: false }).limit(1).maybeSingle();
    const next = (last?.version_number ?? 0) + 1;
    await db().from("project_versions").insert({ project_id: projectId, file_id: file.id, version_number: next });
    await db().from("projects").update({ current_file_id: file.id, updated_at: new Date().toISOString() }).eq("id", projectId);
    await audit("project.file_replaced", { userId: user.id, projectId, metadata: { version: next } });
    return { version: next };
  } catch (e) {
    await cleanupBlob();
    throw e;
  }
}

export async function softDeleteProject(projectId: string, user: SessionUser) {
  const { error } = await db().from("projects").update({ status: "INACTIVE", deleted_at: new Date().toISOString() }).eq("id", projectId);
  if (error) throw new HttpError(500, "Database error");
  await audit("project.deleted", { userId: user.id, projectId });
}
