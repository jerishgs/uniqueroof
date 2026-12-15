import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import DesignersManager from "@/components/DesignersManager";

export const dynamic = "force-dynamic";

export default async function DesignersPage() {
  const user = await currentUser();
  if (!user || user.role !== "ADMIN") redirect("/dashboard");
  return <DesignersManager />;
}
