import Link from "next/link";

// Public landing page: intentionally minimal. Navigates visitors to the two companies.
export default function Home() {
  return (
    <main>
      <header className="topbar">
        <span className="brand">Unique Roof · Balu Engineering Works</span>
        <nav>
          <Link href="/login" className="btn secondary" style={{ padding: "8px 14px" }}>Designer Login</Link>
        </nav>
      </header>
      <section className="hero">
        <img src="/logo-unique-roof.svg" alt="Unique Roof" />
        <h1 style={{ marginTop: 28, fontSize: 34 }}>Engineering. Visualised.</h1>
        <p className="muted" style={{ maxWidth: 560, margin: "12px auto 0", fontSize: 16 }}>
          Explore our engineering and construction solutions through interactive 3D project visualisations.
        </p>
        <div className="companies">
          <a href="https://www.uniqueroof.net/" rel="noopener">
            <img src="/logo-unique-roof.svg" alt="Unique Roof" style={{ height: 44 }} />
            <p className="muted" style={{ margin: "14px 0 0" }}>uniqueroof.net</p>
          </a>
          <a href="https://baluengineering.com/" rel="noopener">
            <img src="/logo-balu.svg" alt="Balu Engineering Works" style={{ height: 44 }} />
            <p className="muted" style={{ margin: "14px 0 0" }}>baluengineering.com</p>
          </a>
        </div>
        <p className="phones">+91 98422 40422 &nbsp;·&nbsp; +91 98422 40423</p>
      </section>
    </main>
  );
}
