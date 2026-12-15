import LoginForm from "@/components/LoginForm";

export const metadata = { robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="center">
      <div className="card login-card">
        <h1>Designer login</h1>
        <p className="muted">Accounts are created by an administrator.</p>
        <LoginForm />
      </div>
    </main>
  );
}
