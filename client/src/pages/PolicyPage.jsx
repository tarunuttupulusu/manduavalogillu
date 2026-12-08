import React, { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useContent, RichText } from '../context/ContentContext';

// Shipping, returns, refund, terms and privacy pages. Text is edited in the CMS (Website Content › Policy Pages).
export default function PolicyPage() {
  const { slug } = useParams();
  const { policies } = useContent();
  const page = policies.pages.find((p) => p.slug === slug);

  useEffect(() => {
    if (page) document.title = `${page.title} | Manduva Logillu Furnitures`;
  }, [page]);

  if (!page) {
    return (
      <div style={{ minHeight: "50vh", textAlign: "center", padding: "80px 20px" }}>
        <h2>Page not found</h2>
        <Link to="/" className="btn btn-primary" style={{ marginTop: 20 }}>Go home</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: "60px 0 80px" }}>
      <div className="container" style={{ maxWidth: "820px" }}>
        <span className="section-eyebrow">Customer care</span>
        <h1 style={{ fontSize: "clamp(2rem, 3.5vw, 2.8rem)", marginBottom: 8 }}>{page.title}</h1>
        {policies.lastUpdated && <p style={{ color: "var(--color-text-muted)", fontSize: "0.85rem", marginBottom: 30 }}>Last updated: {policies.lastUpdated}</p>}
        {page.sections.map((sec, i) => (
          <section key={i} style={{ marginBottom: 28 }}>
            {sec.heading && <h2 style={{ fontSize: "1.35rem", marginBottom: 10 }}>{sec.heading}</h2>}
            {String(sec.body || '').split(/\n\s*\n/).map((para, j) => (
              <p key={j} style={{ lineHeight: 1.8, color: "var(--color-text-body)", whiteSpace: "pre-line" }}><RichText text={para} /></p>
            ))}
          </section>
        ))}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", borderTop: "1px solid var(--color-border-light)", paddingTop: 20, marginTop: 30 }}>
          {policies.pages.filter((p) => p.slug !== slug).map((p) => (
            <Link key={p.slug} to={`/policies/${p.slug}`} className="btn btn-secondary btn-sm">{p.title}</Link>
          ))}
        </div>
      </div>
    </div>
  );
}
