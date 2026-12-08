import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Star, RotateCw, Quote, ChevronRight } from 'lucide-react';

/**
 * Two marquee rows of flip cards: the review on the front, the piece's photo on the back.
 * Reviews come from the CMS (Website Content › Home Page › Testimonials) — edit them there.
 * Each item: name, location, text, stars, item, and optional image (photo of the piece) and link.
 */
export default function CustomerTestimonials3D({ title, subtitle, items = [] }) {
  const [flipped, setFlipped] = useState({});
  const toggleFlip = (i) => setFlipped((prev) => ({ ...prev, [i]: !prev[i] }));

  // Gently flip a random card now and then (skip for people who prefer reduced motion).
  useEffect(() => {
    if (items.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => {
      const i = Math.floor(Math.random() * items.length);
      setFlipped((prev) => ({ ...prev, [i]: !prev[i] }));
    }, 4500);
    return () => clearInterval(id);
  }, [items.length]);

  if (!items.length) return null;

  const cards = items.map((t, i) => ({ ...t, idx: i }));
  const half = Math.ceil(cards.length / 2);
  const rows = cards.length >= 4 ? [cards.slice(0, half), cards.slice(half)] : [cards];
  // Repeat cards so each row scrolls as a seamless loop.
  const loop = (row) => [...row, ...row, ...row];

  const initials = (name) => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  const renderCard = (t, key) => {
    const isFlipped = !!flipped[t.idx];
    const stars = Math.max(0, Math.min(5, Number(t.stars) || 0));
    return (
      <div key={key} className={`testimonial-3d-card-wrapper ${isFlipped ? 'flipped' : ''}`} onClick={() => toggleFlip(t.idx)} title="Click to turn the card">
        <div className="testimonial-3d-card-inner">
          <div className="testimonial-card-face testimonial-card-front">
            <div className="testimonial-card-header">
              <div className="testimonial-avatar-wrap">
                {t.avatar
                  ? <img src={t.avatar} alt={t.name} className="testimonial-avatar" />
                  : <span className="testimonial-avatar testimonial-avatar-initials">{initials(t.name)}</span>}
              </div>
              <div className="testimonial-user-info">
                <h4 className="testimonial-user-name">{t.name}</h4>
                <div className="testimonial-stars">
                  {[...Array(stars)].map((_, i) => <Star key={i} size={14} fill="#d4883b" stroke="#d4883b" />)}
                </div>
              </div>
            </div>

            <div className="testimonial-body">
              <Quote size={20} className="testimonial-quote-icon" />
              <p className="testimonial-quote-text">"{t.text}"</p>
            </div>

            <div className="testimonial-card-footer">
              <div className="testimonial-purchased-tag">
                {t.item && <><span className="purchased-label">Purchased:</span> {String(t.item).replace(/^Purchased\s*/i, '')}</>}
                <div className="testimonial-user-loc">{t.location}</div>
              </div>
              {t.image && (
                <button type="button" className="testimonial-flip-btn" onClick={(e) => { e.stopPropagation(); toggleFlip(t.idx); }} title="See the piece">
                  <RotateCw size={13} /> <span>Photo</span>
                </button>
              )}
            </div>
          </div>

          <div className="testimonial-card-face testimonial-card-back">
            <div className="testimonial-back-img-wrap">
              <img src={t.image || '/images/hero-banner.jpg'} alt={t.item || t.name} className="testimonial-back-img" />
              <div className="testimonial-back-overlay" />
            </div>
            <div className="testimonial-back-content">
              {t.location && <span className="testimonial-back-category">{t.location}</span>}
              <h4 className="testimonial-back-title">{String(t.item || 'Manduva Logillu piece').replace(/^Purchased\s*/i, '')}</h4>
              <div className="testimonial-back-actions">
                <Link to={t.link || '/shop'} className="testimonial-back-shop-link" onClick={(e) => e.stopPropagation()}>
                  Explore Collection <ChevronRight size={14} />
                </Link>
                <button type="button" className="testimonial-back-flip-btn" onClick={(e) => { e.stopPropagation(); toggleFlip(t.idx); }}>
                  <RotateCw size={12} /> <span>Review</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="testimonials-3d-section">
      <div className="container">
        <div className="testimonials-header">
          <h2 className="testimonials-heading">{title}</h2>
          {subtitle && <p className="testimonials-subheading">{subtitle}</p>}
        </div>
      </div>
      <div className="testimonials-dual-carousel">
        {rows.map((row, r) => (
          <div key={r} className="testimonials-row-wrapper" style={r ? { marginTop: '24px' } : undefined}>
            <div className={`testimonials-marquee-track ${r ? 'track-right-to-left' : 'track-left-to-right'}`}>
              {loop(row).map((t, i) => renderCard(t, `${r}-${i}`))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
