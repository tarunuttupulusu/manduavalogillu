import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import CustomerTestimonials3D from '../components/CustomerTestimonials3D';
import WatchAndBuySection from '../components/WatchAndBuySection';
import { api } from '../services/api';
import { useContent, RichText } from '../context/ContentContext';

export default function HomePage({ onOpenBookingModal, onQuickView }) {
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSent, setNewsletterSent] = useState(false);

  useEffect(() => {
    async function loadFeatured() {
      try {
        const res = await api.getProducts({ featured: true });
        setFeaturedProducts(res.products || []);
      } catch (err) {
        console.error('Failed to load featured products:', err);
      } finally {
        setLoading(false);
      }
    }
    loadFeatured();
  }, []);

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (newsletterEmail) {
      setNewsletterSent(true);
      setNewsletterEmail('');
    }
  };

  const { home, site } = useContent();
  const categories = home.categories.items;
  const testimonials = home.testimonials.items;

  return (
    <div>
      {/* 1. Hero Editorial Section (Clean photographic showcase) */}
      <section className="hero-section">
        <Link to={home.hero.link || '/shop'} style={{ display: "block", width: "100%", height: "100%" }} aria-label="Explore Collection">
          <img
            src={home.hero.image}
            alt={home.hero.alt}
            className="hero-bg-image"
          />
        </Link>
      </section>



      {/* 3. Heritage Category Grid */}
      <section className="section-padding" style={{ backgroundColor: "var(--color-warm-bg)" }}>
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">{home.categories.eyebrow}</span>
            <h2>{home.categories.title}</h2>
            <p className="section-subtitle">{home.categories.subtitle}</p>
          </div>

          <div
            style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "24px" }}
          >
            {categories.map((cat) => (
              <Link
                key={cat.name + cat.image}
                to={`/shop?category=${cat.slug}`}
                style={{ position: "relative", borderRadius: "var(--radius-sm)", overflow: "hidden", height: "320px", display: "block", group: "hover" }}
                className="category-card"
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover", transition: "transform 0.6s ease" }}
                />
                <div
                  style={{ position: "absolute", inset: "0", background: "linear-gradient(180deg, rgba(0,0,0,0.1) 0%, rgba(25,18,12,0.85) 100%)", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "24px", color: "#ffffff" }}
                >
                  <span style={{ fontFamily: "var(--font-sans)", fontSize: "0.72rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "#dfbf9b", fontWeight: "600", marginBottom: "4px" }}>
                    {cat.label}
                  </span>
                  <h3 style={{ color: "#ffffff", fontSize: "1.4rem", marginBottom: "8px" }}>
                    {cat.name}
                  </h3>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontFamily: "var(--font-sans)", fontSize: "0.8rem", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.08em", color: "#ffffff" }}>
                    Browse Collection <ChevronRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Featured Masterpieces Collection */}
      <section className="section-padding">
        <div className="container">
          <div className="section-header">
            <span className="section-eyebrow">{home.featured.eyebrow}</span>
            <h2>{home.featured.title}</h2>
            <p className="section-subtitle">{home.featured.subtitle}</p>
          </div>

          {loading ? (
            <div style={{ textAlign: "center", padding: "60px", color: "var(--color-text-muted)" }}>
              Loading handcrafted collection...
            </div>
          ) : (
            <div className="yv-products-grid">
              {featuredProducts.slice(0, Number(home.featured.count) || 6).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={onQuickView}
                />
              ))}
            </div>
          )}

          <div style={{ textAlign: "center", marginTop: "48px" }}>
            <Link to="/shop" className="btn btn-primary btn-lg">
              {home.featured.buttonText} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Split Story Editorial Banner */}
      <section className="split-story-section">
        <div className="split-grid">
          <div className="split-image-col">
            <img src={home.story.image} alt={home.story.title} />
          </div>
          <div className="split-content-col">
            <span className="section-eyebrow">{home.story.eyebrow}</span>
            <h2 style={{ marginBottom: "20px" }}>{home.story.title}</h2>
            {home.story.paragraphs.map((para, i) => (
              <p
                key={i}
                style={i === 0
                  ? { fontSize: "1.05rem", lineHeight: "1.8", marginBottom: "20px" }
                  : { fontSize: "0.98rem", lineHeight: "1.8", color: "var(--color-text-body)", marginBottom: i === home.story.paragraphs.length - 1 ? "32px" : "20px" }}
              >
                <RichText text={para} />
              </p>
            ))}
            <div style={{ display: "flex", gap: "16px", flexWrap: "wrap" }}>
              <Link to="/about" className="btn btn-primary">
                {home.story.primaryButton}
              </Link>
              <button onClick={onOpenBookingModal} className="btn btn-secondary">
                {home.story.secondaryButton}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Customer Testimonials — flip cards in two moving rows */}
      <CustomerTestimonials3D
        title={home.testimonials.title}
        subtitle={home.testimonials.subtitle}
        items={testimonials}
      />

      {/* 7. Shoppable reels (WATCH & BUY) built from featured products */}
      <WatchAndBuySection products={featuredProducts} title={home.reels?.title} subtitle={home.reels?.subtitle} />

      {/* 8. Newsletter Section */}
      <section style={{ backgroundColor: "var(--color-primary-darker)", color: "#ffffff", padding: "60px 0" }}>
        <div className="container" style={{ maxWidth: "680px", textAlign: "center" }}>
          <h2 style={{ color: "#ffffff", marginBottom: "12px" }}>{home.newsletter.title}</h2>
          <p style={{ color: "#dfdbd5", fontSize: "0.98rem", marginBottom: "30px" }}>{home.newsletter.text}</p>

          {newsletterSent ? (
            <div style={{ background: "rgba(255, 255, 255, 0.15)", padding: "16px", borderRadius: "var(--radius-sm)", fontSize: "0.95rem" }}>
              {home.newsletter.successText}
            </div>
          ) : (
            <form onSubmit={handleNewsletterSubmit} className="responsive-newsletter-form">
              <input
                type="email"
                placeholder="Enter your email address"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                style={{ flex: "1", padding: "14px 18px", borderRadius: "var(--radius-sm)", border: "1px solid rgba(255,255,255,0.2)", background: "#ffffff", fontSize: "0.9rem" }}
              />
              <button type="submit" className="btn btn-primary" style={{ backgroundColor: "var(--color-primary-dark)", borderColor: "var(--color-primary-dark)" }}>
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
