import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';

// Only the product's own photos (each piece is one of a kind, so never borrow other pieces' photos).
export function getProductGallery(product) {
  if (!product) return [];
  const list = Array.isArray(product.images) ? product.images.filter(Boolean) : [];
  if (product.image && !list.includes(product.image)) list.unshift(product.image);
  return list;
}

export default function ProductImageGallery({ product, showTopPriceBar = false }) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [gallery, setGallery] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);

  // Touch swipe tracking for mobile
  const [touchStartX, setTouchStartX] = useState(null);
  const [touchEndX, setTouchEndX] = useState(null);
  const thumbRefs = React.useRef([]);

  useEffect(() => {
    if (product) {
      const imgs = getProductGallery(product);
      setGallery(imgs);
      setActiveIdx(0);
    }
  }, [product]);

  useEffect(() => {
    if (thumbRefs.current[activeIdx]) {
      thumbRefs.current[activeIdx].scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center'
      });
    }
  }, [activeIdx]);

  if (!product) return null;

  const isFavorited = isInWishlist(product.id);
  const activeImage = gallery[activeIdx] || product.image;

  // Calculate discount percent
  const origPrice = Number(product.originalPrice) || 0;
  const currentPrice = Number(product.price) || 0;
  const discountPercent = origPrice > currentPrice
    ? Math.round(((origPrice - currentPrice) / origPrice) * 100)
    : 0;

  const formatPrice = (p) => '₹' + Number(p).toLocaleString('en-IN');

  const handlePrev = (e) => {
    if (e) e.stopPropagation();
    setActiveIdx((prev) => (prev > 0 ? prev - 1 : gallery.length - 1));
  };

  const handleNext = (e) => {
    if (e) e.stopPropagation();
    setActiveIdx((prev) => (prev < gallery.length - 1 ? prev + 1 : 0));
  };

  const handleTouchStart = (e) => {
    setTouchEndX(null);
    setTouchStartX(e.targetTouches[0].clientX);
  };

  const handleTouchMove = (e) => {
    setTouchEndX(e.targetTouches[0].clientX);
  };

  const handleTouchEnd = () => {
    if (!touchStartX || !touchEndX) return;
    const distance = touchStartX - touchEndX;
    if (distance > 45) {
      // Swiped left -> next photo
      handleNext();
    } else if (distance < -45) {
      // Swiped right -> prev photo
      handlePrev();
    }
  };

  return (
    <div className="pdp-gallery-container">
      {/* 1. Top Price Bar with Discount Badge */}
      {showTopPriceBar && (
        <div className="pdp-top-price-header">
          {origPrice > currentPrice && (
            <span className="pdp-top-orig-price">{formatPrice(origPrice)}</span>
          )}
          <span className="pdp-top-current-price">{formatPrice(currentPrice)}</span>
          {discountPercent > 0 && (
            <span className="pdp-top-discount-tag">{discountPercent}% off</span>
          )}
        </div>
      )}

      {/* 2. Gallery Layout: Vertical Thumbnails on LEFT for Desktop, Horizontal on Mobile */}
      <div className="pdp-gallery-desktop-flex">
        {/* Left Thumbnails Column / Strip */}
        {gallery.length > 1 && (
          <div
            className="pdp-thumbnails-col"
            role="tablist"
            aria-label="Product thumbnail photos"
          >
            {gallery.map((img, idx) => {
              const isActive = activeIdx === idx;
              return (
                <button
                  key={idx}
                  ref={(el) => (thumbRefs.current[idx] = el)}
                  type="button"
                  className={`pdp-thumb-item-btn ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveIdx(idx)}
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`View photo ${idx + 1}`}
                >
                  <img
                    src={img}
                    alt={`${product.name} Thumbnail ${idx + 1}`}
                    className="pdp-thumb-img"
                    loading="lazy"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Main Large Photo View with Touch Swipe Support */}
        <div
          className="pdp-main-image-wrap"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={activeImage}
            alt={`${product.name} - View ${activeIdx + 1}`}
            className="pdp-main-hero-img"
            loading="eager"
          />

          {/* Square black star/favorite button in bottom-left */}
          <button
            type="button"
            className="pdp-favorite-star-btn"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product);
            }}
            title={isFavorited ? 'Saved in Wishlist' : 'Save to Wishlist'}
            aria-label="Save to Wishlist"
          >
            <Star
              size={16}
              fill={isFavorited ? '#ffffff' : 'none'}
              stroke="#ffffff"
              strokeWidth={1.8}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
