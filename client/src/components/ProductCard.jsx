import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Eye, Check } from 'lucide-react';
import { useCart, isAvailable } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

// Gallery-style product card: full-bleed photo, name, price and a black "Add To Cart" bar.
export default function ProductCard({ product, onQuickView }) {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const [justAdded, setJustAdded] = useState(false);

  const isFavorited = isInWishlist(product.id);
  const available = isAvailable(product);
  const href = `/product/${product.id || product.slug}`;
  const formatPrice = (price) => 'Rs. ' + Number(price).toLocaleString('en-IN');

  const handleAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!available) return;
    addToCart(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div className={`yellow-verandah-card ${available ? '' : 'is-sold-out'}`}>
      <div className="yv-card-image-wrap">
        <Link to={href} className="yv-card-image-link">
          <img src={product.image} alt={product.name} loading="lazy" className="yv-product-img" />
        </Link>

        {!available && <span className="yv-sold-out-tag">{product.sample ? 'Sample' : 'Sold Out'}</span>}

        {/* Hover actions on desktop */}
        <div className="yv-floating-actions">
          <button
            type="button"
            className={`yv-icon-btn ${isFavorited ? 'active' : ''}`}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product);
            }}
            title={isFavorited ? 'Remove from wishlist' : 'Save to wishlist'}
            aria-label="Wishlist"
          >
            <Heart size={14} fill={isFavorited ? '#b35d38' : 'none'} color={isFavorited ? '#b35d38' : '#26221d'} />
          </button>
          {onQuickView && (
            <button
              type="button"
              className="yv-icon-btn"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onQuickView(product);
              }}
              title="Quick view"
              aria-label="Quick View"
            >
              <Eye size={14} color="#26221d" />
            </button>
          )}
        </div>
      </div>

      <div className="yv-card-details">
        <h3 className="yv-card-title">
          <Link to={href}>{product.name}</Link>
        </h3>

        <div className="yv-card-price-row">
          <span className="yv-current-price">{formatPrice(product.price)}</span>
        </div>

        <button
          type="button"
          className={`yv-add-to-cart-btn ${justAdded ? 'added' : ''}`}
          onClick={handleAdd}
          disabled={!available}
          aria-label={available ? `Add ${product.name} to cart` : `${product.name} is sold out`}
        >
          {!available ? (product.sample ? 'Sample – not for sale' : 'Sold Out') : justAdded ? <span className="yv-btn-feedback"><Check size={14} /> Added</span> : 'Add To Cart'}
        </button>
      </div>
    </div>
  );
}
