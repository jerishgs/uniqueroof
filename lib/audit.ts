import { db } from "./db";

export async function audit(
  action: string,
  opts: { userId?: string | null; projectId?: string | null; metadata?: Record<string, unknown> } = {},
): Promise<void> {
  const { error } = await db().from("audit_logs").insert({
    action,
    user_id: opts.userId ?? null,
    project_id: opts.projectId ?? null,
    metadata: opts.metadata ?? {},
  });
  if (error) console.error("audit insert failed", action, error.message);
}
