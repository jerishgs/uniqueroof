import Link from "next/link";

// Branded fallback for 404s and unavailable projects. Shows the same logo header as the homepage.
export default function Unavailable({ title, body }: { title: string; body: string }) {
  return (
    <main className="ua">
      <header className="ua-head">
        <picture>
          <source media="(min-width: 769px)" srcSet="/logo-unique-roof.svg" />
          <img src="/logo-unique-roof-square.svg" alt="Unique Roof" />
        </picture>
        <span className="ua-sep" aria-hidden="true" />
        <picture>
          <source media="(min-width: 769px)" srcSet="/logo-balu.svg" />
          <img src="/logo-balu-square.svg" alt="Balu Engineering Works" />
        </picture>
      </header>

      <section className="ua-card">
        <h1>{title}</h1>
        <p>{body}</p>
        <Link href="/" className="ua-btn">Go to Home</Link>
        <p className="ua-contact">
          Contact us: <a href="tel:+919842240422">+91 98422 40422</a> · <a href="tel:+919842240423">+91 98422 40423</a>
        </p>
      </section>
    </main>
  );
}
