import Link from "next/link";

// Public homepage: establishes engineering credibility, then sends visitors to each company's website.
const capabilities = [
  {
    title: "Strategic Planning",
    text: "Well-planned projects built around client requirements and practical engineering considerations.",
    icon: (
      <>
        <rect x="4" y="5" width="24" height="22" rx="2" />
        <path d="M4 12h24M11 5v22M18 17l3 3 5-6" />
      </>
    ),
  },
  {
    title: "Engineering & Design",
    text: "Thoughtful design, technical expertise and detailed engineering solutions.",
    icon: (
      <>
        <path d="M6 26 26 6" />
        <path d="M8 8l4 4M4 14l14 14" />
        <circle cx="22" cy="10" r="3" />
      </>
    ),
  },
  {
    title: "Manufacturing & Fabrication",
    text: "Engineering-led manufacturing and fabrication capabilities.",
    icon: (
      <>
        <circle cx="16" cy="16" r="4" />
        <path d="M16 4v4M16 24v4M4 16h4M24 16h4M7.5 7.5l2.8 2.8M21.7 21.7l2.8 2.8M7.5 24.5l2.8-2.8M21.7 10.3l2.8-2.8" />
      </>
    ),
  },
  {
    title: "Project Execution",
    text: "Coordinated execution focused on quality, precision and timely delivery.",
    icon: (
      <>
        <rect x="6" y="6" width="20" height="22" rx="2" />
        <path d="M11 6V4h10v2M11 15l3 3 7-7" />
      </>
    ),
  },
];

const companies = [
  {
    key: "ur",
    name: "UNIQUE ROOF",
    logo: "/logo-unique-roof-square.svg",
    alt: "Unique Roof",
    text: "Pre-engineered buildings, steel structures, roofing systems and turnkey construction solutions.",
    cta: "Explore Unique Roof",
    href: "https://www.uniqueroof.net/",
    url: "uniqueroof.net",
  },
  {
    key: "bew",
    name: "BALU ENGINEERING WORKS",
    logo: "/logo-balu-square.svg",
    alt: "Balu Engineering Works",
    text: "Engineering, design, fabrication and industrial building solutions.",
    cta: "Explore Balu Engineering Works",
    href: "https://baluengineering.com/",
    url: "baluengineering.com",
  },
];

export default function Home() {
  return (
    <div className="home">
      <header className="hm-head">
        <div className="hm-logos">
          <picture>
            <source media="(min-width: 769px)" srcSet="/logo-unique-roof.svg" />
            <img src="/logo-unique-roof-square.svg" alt="Unique Roof" />
          </picture>
          <span className="hm-sep" aria-hidden="true" />
          <picture>
            <source media="(min-width: 769px)" srcSet="/logo-balu.svg" />
            <img src="/logo-balu-square.svg" alt="Balu Engineering Works" />
          </picture>
        </div>
        <Link href="/login" className="hm-login">Designer Login</Link>
      </header>

      <main>
        <section className="hm-hero">
          <h1>
            <span>From Planning to Precision.</span>
            <span className="accent">From Design to Reality.</span>
          </h1>
          <p className="hm-intro">
            Combining engineering expertise, thoughtful planning and innovative design to deliver reliable building and construction solutions.
          </p>
        </section>

        <section className="hm-caps" aria-label="Capabilities">
          {capabilities.map((c) => (
            <article key={c.title} className="cap">
              <svg viewBox="0 0 32 32" aria-hidden="true">{c.icon}</svg>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </article>
          ))}
        </section>

        <section className="hm-cos" aria-labelledby="companies-heading">
          <div className="hm-cos-in">
            <h2 id="companies-heading">Explore Our Companies</h2>
            <p className="lead">Discover our capabilities, expertise and completed projects.</p>
            <div className="co-grid">
              {companies.map((co) => (
                <article key={co.key} className={`co ${co.key}`}>
                  <img src={co.logo} alt={co.alt} />
                  <h3>{co.name}</h3>
                  <p>{co.text}</p>
                  <a className="cta" href={co.href} rel="noopener">
                    {co.cta} <span aria-hidden="true">→</span>
                  </a>
                  <span className="url">{co.url}</span>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="hm-foot">
        <span>© Unique Roof Pvt Ltd &amp; Balu Engineering Works</span>
        <span>
          Contact: <a href="tel:+919842240422">+91 98422 40422</a> · <a href="tel:+919842240423">+91 98422 40423</a>
        </span>
      </footer>
    </div>
  );
}
