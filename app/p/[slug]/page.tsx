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
    .select("client_name, project_name, location, status, access_type, deleted_at")
    .eq("slug", slug)
    .maybeSingle();
  if (!p || p.status !== "ACTIVE" || p.deleted_at) notFound();

  const needsPassword = p.access_type === "PASSWORD";
  const unlocked = needsPassword && (await verifyGrant((await cookies()).get(grantCookieName(slug))?.value, slug));

  return (
    <div className="viewer">
      <header className="vh">
        <div className="brand">
          <picture>
            <source media="(min-width: 769px)" srcSet="/logo-unique-roof.svg" />
            <img className="logo" src="/logo-unique-roof-square.svg" alt="Unique Roof" width={1080} height={1080} />
          </picture>
          <span className="sep" aria-hidden="true" />
          <picture>
            <source media="(min-width: 769px)" srcSet="/logo-balu.svg" />
            <img className="logo" src="/logo-balu-square.svg" alt="Balu Engineering Works" width={1080} height={1080} />
          </picture>
        </div>

        <div className="title">
          <strong>{p.project_name}</strong>
          {p.location && <span className="loc">{p.location}</span>}
        </div>

        <div className="desk-info">
          <strong>{p.client_name}</strong>
          <span className="contact">
            Contact us for queries: <a href="tel:+919842240422" rel="nofollow">+91 98422 40422</a> · <a href="tel:+919842240423" rel="nofollow">+91 98422 40423</a>
          </span>
        </div>

        <details className="menu">
          <summary aria-label="Open project details">
            <span /><span /><span />
          </summary>
          <div className="panel">
            <div className="row"><span className="k">Client</span><strong>{p.client_name}</strong></div>
            <div className="row"><span className="k">Project</span><strong>{p.project_name}</strong></div>
            {p.location && <div className="row"><span className="k">Location</span><strong>{p.location}</strong></div>}
            <div className="row contact-m">
              <span className="k">Contact</span>
              <span>
                <a href="tel:+919842240422" rel="nofollow">+91 98422 40422</a><br />
                <a href="tel:+919842240423" rel="nofollow">+91 98422 40423</a>
              </span>
            </div>
          </div>
        </details>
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

      <footer className="vf">
        <p className="copy">Design &amp; Visualisation Rights Reserved © Unique Roof Pvt Ltd &amp; Balu Engineering Works</p>
        <nav className="links">
          <a href="https://www.uniqueroof.net/" rel="external nofollow noopener">uniqueroof.net</a>
          <a href="https://baluengineering.com/" rel="external nofollow noopener">baluengineering.com</a>
        </nav>
      </footer>
    </div>
  );
}
