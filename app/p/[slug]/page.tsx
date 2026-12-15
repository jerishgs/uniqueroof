import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { grantCookieName, verifyGrant } from "@/lib/access";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

// Branded client viewer. The design itself is loaded from /m/[slug] inside a sandboxed iframe
// (no same-origin, no top navigation, no forms), so its JavaScript cannot reach this page.
export default async function ViewerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: p } = await db()
    .from("projects")
    .select("client_name, project_name, status, access_type, deleted_at")
    .eq("slug", slug)
    .maybeSingle();
  if (!p || p.status !== "ACTIVE" || p.deleted_at) notFound();

  const needsPassword = p.access_type === "PASSWORD";
  const unlocked = needsPassword && (await verifyGrant((await cookies()).get(grantCookieName(slug))?.value, slug));

  return (
    <div className="viewer">
      <header>
        <div className="logos">
          <img src="/logo-unique-roof.svg" alt="Unique Roof" />
          <img src="/logo-balu.svg" alt="Balu Engineering Works" />
        </div>
        <div style={{ textAlign: "right" }}>
          <strong>{p.client_name}</strong>
          <div className="muted hide-sm">{p.project_name}</div>
        </div>
        <div className="hide-sm" style={{ fontSize: 12 }}>
          Contact us for queries: <a href="tel:+919842240422" rel="nofollow">+91 98422 40422</a> · <a href="tel:+919842240423" rel="nofollow">+91 98422 40423</a>
        </div>
      </header>

      {needsPassword && !unlocked ? (
        <main className="center" style={{ flex: 1 }}>
          <form method="post" action={`/p/${slug}/unlock`} className="card" style={{ width: "100%", maxWidth: 360 }}>
            <h1 style={{ fontSize: 20 }}>This presentation is protected</h1>
            <p className="muted">Enter the password shared with you.</p>
            <label>Password<input type="password" name="password" required autoComplete="off" /></label>
            <div style={{ marginTop: 14 }}><button type="submit">View</button></div>
          </form>
        </main>
      ) : (
        <iframe
          title={`${p.project_name} 3D view`}
          src={`/m/${slug}`}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          allow="fullscreen"
        />
      )}

      <footer>
        Design &amp; Visualisation Rights Reserved © Unique Roof Pvt Ltd &amp; Balu Engineering Works ·{" "}
        <a href="https://www.uniqueroof.net/" rel="external nofollow noopener">uniqueroof.net</a> ·{" "}
        <a href="https://baluengineering.com/" rel="external nofollow noopener">baluengineering.com</a>
      </footer>
    </div>
  );
}
