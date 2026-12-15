import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/session";
import ProjectManager from "@/components/ProjectManager";

export const dynamic = "force-dynamic";

export default async function ProjectDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const user = (await currentUser())!;
  const { id } = await params;
  const sp = await searchParams;
  const { data: p } = await db()
    .from("projects")
    .select("id, slug, client_name, project_name, location, description, client_contact, status, access_type, designer_id, created_at, updated_at")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!p || (user.role !== "ADMIN" && p.designer_id !== user.id)) notFound();

  const { data: versions } = await db()
    .from("project_versions")
    .select("version_number, created_at, project_files(original_filename, file_size, uploaded_by)")
    .eq("project_id", id)
    .order("version_number", { ascending: false });

  const { data: audit } = await db()
    .from("audit_logs")
    .select("action, created_at, user_id")
    .eq("project_id", id)
    .order("created_at", { ascending: false })
    .limit(25);

  return <ProjectManager project={p} versions={(versions ?? []) as any} audit={audit ?? []} justCreated={sp.created === "1"} />;
}
