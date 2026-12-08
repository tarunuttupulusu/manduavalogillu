import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Volume2, VolumeX, Play, Pause, X, ShoppingBag, ExternalLink } from 'lucide-react';
import { useCart, isAvailable } from '../context/CartContext';

const formatPrice = (p) => '₹' + Number(p || 0).toLocaleString('en-IN');

/**
 * "Watch & Buy" shoppable reels. Each reel is one of your products: it plays the product's
 * video (Products › "Reel video URL" in the CMS) or, without one, slowly pans its photo.
 */
export default function WatchAndBuySection({ products = [], title = 'WATCH & BUY', subtitle }) {
  const carouselRef = useRef(null);
  const modalVideoRef = useRef(null);
  const [active, setActive] = useState(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(true);
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const reels = products.filter((p) => p.image);
  const index = active ? reels.findIndex((p) => p.id === active.id) : -1;

  const scroll = (dir) => carouselRef.current?.scrollBy({ left: dir === 'left' ? -320 : 320, behavior: 'smooth' });
  const open = (p) => { setActive(p); setPlaying(true); };
  const close = () => setActive(null);
  const step = (d) => setActive(reels[(index + d + reels.length) % reels.length]);

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step(1);
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!reels.length) return null;

  const togglePlay = () => {
    const v = modalVideoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); setPlaying(true); } else { v.pause(); setPlaying(false); }
  };

  const media = (p, cls, modal) =>
    p.video ? (
      <video
        ref={modal ? modalVideoRef : undefined}
        className={cls}
        src={p.video}
        poster={p.image}
        autoPlay
        loop
        muted={modal ? muted : true}
        playsInline
        preload="metadata"
      />
    ) : (
      <img className={`${cls} watch-buy-still`} src={p.image} alt={p.name} loading="lazy" />
    );

  return (
    <section className="watch-and-buy-section">
      <div className="container">
        <div className="watch-buy-header">
          <h2 className="watch-buy-title">{title}</h2>
          {subtitle && <p className="watch-buy-subtitle">{subtitle}</p>}
        </div>

        <div className="watch-buy-carousel-wrapper">
          <button type="button" className="watch-buy-nav-btn watch-buy-nav-left" onClick={() => scroll('left')} aria-label="Previous">
            <ChevronLeft size={20} />
          </button>

          <div className="watch-buy-carousel" ref={carouselRef}>
            {reels.map((p) => (
              <div key={p.id} className="watch-buy-card" onClick={() => open(p)}>
                <div className="watch-buy-video-container">
                  {media(p, 'watch-buy-video')}
                  <div className="watch-buy-gradient-overlay" />
                </div>
                <div className="watch-buy-bottom-product">
                  <img src={p.image} alt="" className="watch-buy-product-thumb" />
                  <div className="watch-buy-product-meta">
                    <span className="watch-buy-product-name">{p.name}</span>
                    <span className="watch-buy-product-price">{formatPrice(p.price)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button type="button" className="watch-buy-nav-btn watch-buy-nav-right" onClick={() => scroll('right')} aria-label="Next">
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {active && (
        <div className="watch-buy-modal-backdrop" onClick={close}>
          <div className="watch-buy-modal-container" onClick={(e) => e.stopPropagation()}>
            <button className="watch-buy-modal-close" onClick={close} aria-label="Close">
              <X size={22} />
            </button>

            <div className="watch-buy-modal-content">
              <div className="watch-buy-modal-player">
                {media(active, 'watch-buy-modal-video', true)}
                {active.video && (
                  <div className="watch-buy-player-controls">
                    <button onClick={togglePlay} className="watch-buy-control-btn" title={playing ? 'Pause' : 'Play'}>
                      {playing ? <Pause size={18} /> : <Play size={18} />}
                    </button>
                    <button onClick={() => setMuted((m) => !m)} className="watch-buy-control-btn" title={muted ? 'Unmute' : 'Mute'}>
                      {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                    </button>
                  </div>
                )}
                {reels.length > 1 && (
                  <>
                    <button className="watch-buy-modal-nav watch-buy-modal-prev" onClick={() => step(-1)} aria-label="Previous">
                      <ChevronLeft size={24} />
                    </button>
                    <button className="watch-buy-modal-nav watch-buy-modal-next" onClick={() => step(1)} aria-label="Next">
                      <ChevronRight size={24} />
                    </button>
                  </>
                )}
              </div>

              <div className="watch-buy-modal-details">
                <div className="watch-buy-modal-product-header">
                  <span className="watch-buy-modal-eyebrow">{active.type || active.category}</span>
                  <h3 className="watch-buy-modal-title">{active.name}</h3>
                  <div className="watch-buy-modal-price-box">
                    <span className="watch-buy-modal-price">{formatPrice(active.price)}</span>
                    {active.originalPrice > active.price && <span className="watch-buy-modal-price-inr" style={{ textDecoration: 'line-through' }}>{formatPrice(active.originalPrice)}</span>}
                  </div>
                  <div className="watch-buy-modal-badge">
                    <span>{isAvailable(active) ? `✓ In stock${active.material ? ' • ' + active.material : ''}` : 'Sold out — ask us for a similar piece'}</span>
                  </div>
                </div>

                <p className="watch-buy-modal-description">{active.shortDesc || active.description}</p>

                <div className="watch-buy-modal-actions">
                  <button className="watch-buy-btn-primary" disabled={!isAvailable(active)} onClick={() => { addToCart(active, 1); close(); }}>
                    <ShoppingBag size={18} /> {isAvailable(active) ? 'Add to Cart' : 'Sold Out'}
                  </button>
                  <button className="watch-buy-btn-secondary" onClick={() => { close(); navigate(`/product/${active.id}`); }}>
                    View Product Details <ExternalLink size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
