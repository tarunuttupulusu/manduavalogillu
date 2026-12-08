import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Calendar } from 'lucide-react';
import { useContent, RichText } from '../context/ContentContext';

export default function AboutPage({ onOpenBookingModal }) {
  const { about } = useContent();
  const { header, story, stats, showroom } = about;

  return (
    <div style={{ paddingBottom: "80px" }}>
      {/* Editorial Header */}
      <div style={{ backgroundColor: "var(--color-warm-bg)", borderBottom: "1px solid var(--color-border)", padding: "70px 0 60px" }}>
        <div className="container" style={{ textAlign: "center", maxWidth: "800px" }}>
          <span className="section-eyebrow">{header.eyebrow}</span>
          <h1 style={{ fontSize: "clamp(2.4rem, 4.5vw, 3.8rem)", marginBottom: "16px" }}>
            {header.title}
          </h1>
          <p style={{ fontSize: "1.15rem", lineHeight: "1.8", color: "var(--color-text-body)" }}>
            {header.text}
          </p>
        </div>
      </div>

      <div className="container" style={{ paddingTop: "60px" }}>
        {/* Split Story 1: What is Manduva Logillu */}
        <div className="responsive-split-grid" style={{ alignItems: "center", marginBottom: "80px" }}>
          <div>
            <span className="section-eyebrow">{story.eyebrow}</span>
            <h2 style={{ marginBottom: "20px" }}>{story.title}</h2>
            {story.paragraphs.map((para, i) => (
              <p
                key={i}
                style={i === 0
                  ? { fontSize: "1.05rem", lineHeight: "1.8", marginBottom: "16px" }
                  : { fontSize: "1rem", lineHeight: "1.8", color: "var(--color-text-body)", marginBottom: "24px" }}
              >
                <RichText text={para} />
              </p>
            ))}
            <div style={{ display: "flex", gap: "20px", fontFamily: "var(--font-sans)", fontSize: "0.9rem", flexWrap: "wrap" }}>
              {story.highlights.map((item) => (
                <div key={item} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle size={18} color="var(--color-primary)" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ borderRadius: "var(--radius-sm)", overflow: "hidden", background: "#f7f4ee" }}>
            <img
              src={story.image}
              alt={story.title}
              style={{ width: "100%", height: "420px", objectFit: "cover" }}
            />
          </div>
        </div>

        {/* Numbers Strip */}
        <div
          className="responsive-stats-grid"
          style={{ backgroundColor: "var(--color-primary-darker)", color: "#ffffff", borderRadius: "var(--radius-sm)", padding: "50px 30px", textAlign: "center", marginBottom: "80px" }}
        >
          {stats.map((stat, i) => (
            <div key={i}>
              <h3 style={{ color: "#ffffff", fontSize: "2.8rem", fontFamily: "var(--font-sans)", fontWeight: "700", marginBottom: "4px" }}>{stat.value}</h3>
              <span style={{ fontSize: "0.85rem", color: "#dfbf9b", textTransform: "uppercase", letterSpacing: "0.08em" }}>{stat.label}</span>
            </div>
          ))}
        </div>

        {/* Split Story 2: The Moinabad Showroom */}
        <div className="responsive-split-grid" style={{ alignItems: "center", marginBottom: "80px" }}>
          <div style={{ borderRadius: "var(--radius-sm)", overflow: "hidden", background: "#f7f4ee" }}>
            <img
              src={showroom.image}
              alt={showroom.title}
              style={{ width: "100%", height: "420px", objectFit: "cover" }}
            />
          </div>

          <div>
            <span className="section-eyebrow">{showroom.eyebrow}</span>
            <h2 style={{ marginBottom: "20px" }}>{showroom.title}</h2>
            {showroom.paragraphs.map((para, i) => (
              <p
                key={i}
                style={i === 0
                  ? { fontSize: "1.05rem", lineHeight: "1.8", marginBottom: "16px" }
                  : { fontSize: "1rem", lineHeight: "1.8", color: "var(--color-text-body)", marginBottom: "28px" }}
              >
                <RichText text={para} />
              </p>
            ))}
            <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
              <button onClick={onOpenBookingModal} className="btn btn-primary">
                <Calendar size={16} /> {showroom.primaryButton}
              </button>
              <Link to="/contact" className="btn btn-secondary">
                {showroom.secondaryButton}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
