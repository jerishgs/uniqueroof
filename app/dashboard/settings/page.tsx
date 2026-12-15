import { currentUser } from "@/lib/session";
import PasswordForm from "@/components/PasswordForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = (await currentUser())!;
  return (
    <>
      <h1>Account settings</h1>
      <p className="muted">Signed in as {user.email} ({user.role === "ADMIN" ? "administrator" : "designer"}).</p>
      <h2>Change password</h2>
      <PasswordForm />
    </>
  );
}
