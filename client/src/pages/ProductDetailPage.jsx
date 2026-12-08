import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Heart, Star, Calendar, ChevronRight } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ProductImageGallery from '../components/ProductImageGallery';
import ProductPurchaseOptions from '../components/ProductPurchaseOptions';
import { useCart } from '../context/CartContext';
import { useContent } from '../context/ContentContext';
import { useWishlist } from '../context/WishlistContext';
import { api } from '../services/api';

export default function ProductDetailPage({ onOpenBookingModal, onQuickView }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  // Review Form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const { addToCart } = useCart();
  const { site } = useContent();
  const { isInWishlist, toggleWishlist } = useWishlist();

  useEffect(() => {
    async function loadProductData() {
      setLoading(true);
      try {
        const res = await api.getProduct(id);
        setProduct(res.product);
        setReviews(res.reviews || []);

        // Load related items
        const allRes = await api.getProducts({ category: res.product?.category });
        const filtered = (allRes.products || []).filter(p => p.id !== res.product?.id);
        setRelatedProducts(filtered.slice(0, 4));
        setQuantity(1);
      } catch (err) {
        console.error('Error loading product detail:', err);
      } finally {
        setLoading(false);
      }
    }
    loadProductData();
    window.scrollTo(0, 0);
  }, [id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewComment || !reviewName) return;
    setSubmittingReview(true);
    try {
      const res = await api.submitReview(product.id, {
        rating: reviewRating,
        userName: reviewName,
        comment: reviewComment
      });
      setReviews(prev => [res.review, ...prev]);
      setProduct(prev => ({
        ...prev,
        rating: res.productRating,
        numReviews: res.numReviews
      }));
      setReviewSubmitted(true);
      setReviewComment('');
    } catch (err) {
      alert('Error submitting review: ' + err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-muted)" }}>
        Loading heirloom furniture details...
      </div>
    );
  }

  if (!product) {
    return (
      <div style={{ minHeight: "60vh", textAlign: "center", padding: "100px 20px" }}>
        <h2>Product Not Found</h2>
        <p style={{ marginBottom: "24px" }}>The vintage piece you are looking for may have been sold or moved.</p>
        <Link to="/shop" className="btn btn-primary">Browse Active Collection</Link>
      </div>
    );
  }

  const isFavorited = isInWishlist(product.id);
  const formatPrice = (p) => '₹' + Number(p).toLocaleString('en-IN');

  const origPrice = Number(product.originalPrice) || 0;
  const currentPrice = Number(product.price) || 0;
  const discountPercent = origPrice > currentPrice ? Math.round(((origPrice - currentPrice) / origPrice) * 100) : 0;

  const titleBlock = (
    <>
      <div className="pdp-header-eyebrow">
        <span className="pdp-category-tag">{product.type || product.category}</span>
        {product.sku && <span className="pdp-sku-tag">SKU: {product.sku}</span>}
      </div>
      <h1 className="pdp-main-title">{product.name}</h1>
      {product.numReviews > 0 && (
        <div className="pdp-rating-strip">
          <div style={{ display: "flex", color: "var(--color-gold)" }}>
            {[...Array(5)].map((_, i) => (
              <Star key={i} size={16} fill={i < Math.round(product.rating || 0) ? 'currentColor' : 'none'} stroke="currentColor" />
            ))}
          </div>
          <span className="pdp-rating-num">{product.rating} / 5.0</span>
          <span className="pdp-reviews-count">({product.numReviews} {product.numReviews === 1 ? 'review' : 'reviews'})</span>
        </div>
      )}
    </>
  );

  const whatsappMessage = encodeURIComponent(
    `Hello Manduva Logillu Furnitures! I am inquiring about the "${product.name}" (${formatPrice(product.price)}). Is this piece currently available for viewing at your Shamshabad showroom?`
  );

  return (
    <div style={{ paddingBottom: "80px" }}>
      {/* Breadcrumb */}
      <div style={{ backgroundColor: "var(--color-warm-bg)", borderBottom: "1px solid var(--color-border)", padding: "16px 0" }}>
        <div className="container">
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-sans)", fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
            <Link to="/" style={{ color: "var(--color-text-main)" }}>Home</Link>
            <ChevronRight size={14} />
            <Link to="/shop" style={{ color: "var(--color-text-main)" }}>Shop</Link>
            <ChevronRight size={14} />
            <Link to={`/shop?category=${product.category}`} style={{ color: "var(--color-text-main)", textTransform: "capitalize" }}>
              {product.type || product.category}
            </Link>
            <ChevronRight size={14} />
            <span style={{ color: "var(--color-primary)", fontWeight: "600" }}>{product.name}</span>
          </div>
        </div>
      </div>

      <div className="container pdp-page-container" style={{ paddingTop: "40px" }}>
        <div className="pdp-main-layout">
          {/* Title block shown above the photos on mobile */}
          <div className="pdp-mobile-top-header">
            {titleBlock}
          </div>

          <div className="pdp-gallery-col">
            <ProductImageGallery product={product} showTopPriceBar={false} />
          </div>

          <div className="pdp-info-col">
            <div className="pdp-desktop-top-header">
              {titleBlock}
            </div>

            <div className="pdp-pricing-header-line">
              <span className="pdp-price-amount">{formatPrice(product.price)}</span>
              {origPrice > currentPrice && <span className="pdp-orig-price-amount">{formatPrice(origPrice)}</span>}
              {discountPercent > 0 && <span className="pdp-discount-pill">{discountPercent}% off</span>}
            </div>
            <p className="pdp-tax-note">Inclusive of GST · Delivery charge quoted after you order</p>

            <ProductPurchaseOptions
              product={product}
              quantity={quantity}
              onQuantityChange={setQuantity}
              onAddToCart={(customOptions, opts) => addToCart({ ...product, ...customOptions }, quantity, opts)}
              whatsappHref={`https://wa.me/${site.whatsappNumber}?text=${whatsappMessage}`}
            />

            <div className="pdp-secondary-actions">
              <button className={`pdp-wishlist-btn ${isFavorited ? 'active' : ''}`} onClick={() => toggleWishlist(product)}>
                <Heart size={16} fill={isFavorited ? 'currentColor' : 'none'} /> {isFavorited ? 'Saved to wishlist' : 'Save to wishlist'}
              </button>
              <button className="pdp-wishlist-btn" onClick={onOpenBookingModal}>
                <Calendar size={16} /> Book a showroom visit
              </button>
            </div>
          </div>
        </div>

        {/* Customer Reviews & Ratings Submission Section */}
        <section style={{ backgroundColor: "var(--color-warm-bg)", padding: "50px 40px", borderRadius: "var(--radius-sm)", border: "1px solid var(--color-border-light)", marginBottom: "80px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "32px", marginBottom: "40px" }}>
            <div>
              <span className="section-eyebrow">Artisan Feedback</span>
              <h2>Client Reviews ({reviews.length})</h2>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "6px" }}>
                <div style={{ display: "flex", color: "var(--color-gold)" }}>
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} size={18} fill="currentColor" />
                  ))}
                </div>
                <span style={{ fontSize: "1.1rem", fontWeight: "700", color: "var(--color-text-main)" }}>
                  {product.numReviews > 0 ? `${product.rating} Average Rating` : 'No ratings yet'}
                </span>
              </div>
            </div>
          </div>

          <div className="responsive-reviews-grid">
            {/* Reviews List */}
            <div>
              {reviews.length === 0 ? (
                <p style={{ color: "var(--color-text-muted)" }}>No reviews written yet. Be the first to share your experience!</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      style={{ background: "#ffffff", padding: "22px", borderRadius: "var(--radius-sm)", border: "1px solid var(--color-border-light)" }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                        <span style={{ fontWeight: "700", color: "var(--color-text-main)" }}>{rev.userName}</span>
                        <div style={{ display: "flex", color: "var(--color-gold)" }}>
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              size={13}
                              fill={i < rev.rating ? 'currentColor' : 'none'}
                            />
                          ))}
                        </div>
                      </div>
                      <p style={{ fontSize: "0.95rem", lineHeight: "1.6", color: "var(--color-text-body)", margin: "0" }}>
                        "{rev.comment}"
                      </p>
                      <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "10px" }}>
                        {new Date(rev.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Review Form */}
            <div style={{ background: "#ffffff", padding: "28px", borderRadius: "var(--radius-sm)", border: "1px solid var(--color-border-light)" }}>
              <h4 style={{ fontFamily: "var(--font-serif-header)", fontSize: "1.3rem", marginBottom: "16px" }}>
                Write an Heirloom Review
              </h4>

              {reviewSubmitted && (
                <div style={{ background: "rgba(60, 126, 67, 0.1)", color: "var(--color-success)", padding: "10px", borderRadius: "var(--radius-sm)", fontSize: "0.85rem", marginBottom: "16px" }}>
                  ✓ Thank you! Your review has been added to this piece.
                </div>
              )}

              <form onSubmit={handleReviewSubmit}>
                <div className="form-group">
                  <label className="form-label">Your Rating</label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setReviewRating(star)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "var(--color-gold)", padding: "2px" }}
                      >
                        <Star size={24} fill={star <= reviewRating ? 'currentColor' : 'none'} />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Your Name</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Anand Varma"
                    required
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Review Details</label>
                  <textarea
                    className="form-textarea"
                    rows={4}
                    placeholder="Describe the craftsmanship, wood texture, and finish..."
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ width: "100%" }}
                  disabled={submittingReview}
                >
                  {submittingReview ? 'Submitting...' : 'Post Review'}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section>
            <div className="section-header">
              <span className="section-eyebrow">Harmonious Pairings</span>
              <h2>Complementary Furniture Pieces</h2>
            </div>
            <div className="yv-products-grid">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} onQuickView={onQuickView} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
