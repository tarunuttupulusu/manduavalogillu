import React, { useState, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isAvailable, maxQty } from '../context/CartContext';

const CUSTOM_SIZE = 'Custom size — we will call you';
const CUSTOM_FINISH = 'Different finish — we will call you';

/**
 * Size / finish / personalization / quantity block on the product page.
 * Every piece is one of a kind, so the choices are the piece as photographed,
 * or a custom request that goes to the team with the order (no price change online).
 */
export default function ProductPurchaseOptions({ product, quantity, onQuantityChange, onAddToCart, whatsappHref }) {
  const navigate = useNavigate();
  const actualSize = product.dimensions || 'As shown in the photos';
  const actualFinish = product.finish || 'As shown in the photos';

  const [size, setSize] = useState(actualSize);
  const [finish, setFinish] = useState(actualFinish);
  const [personalization, setPersonalization] = useState('');
  const [specsOpen, setSpecsOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const available = isAvailable(product);
  const max = maxQty(product);

  useEffect(() => {
    setSize(actualSize);
    setFinish(actualFinish);
    setPersonalization('');
  }, [product.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Only send options the customer actually changed.
  const options = () => {
    const o = {};
    if (size !== actualSize) o.selectedDimension = size;
    if (finish !== actualFinish) o.selectedFinish = finish;
    if (personalization.trim()) o.personalization = personalization.trim();
    return o;
  };

  const handleAdd = () => {
    if (!available) return;
    onAddToCart(options());
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1600);
  };

  const handleBuyNow = () => {
    if (!available) return;
    onAddToCart(options(), { silent: true });
    navigate('/checkout');
  };

  const specRows = [
    ['Material', product.material],
    ['Finish in photo', product.finish],
    ['Size', product.dimensions],
    ['Weight', product.weight],
    ['SKU', product.sku],
    ['Delivery', 'White-glove delivery anywhere in India. The delivery charge is quoted after you order.'],
    ['Customisation', 'Size and finish can often be adjusted on commission — choose "custom" above or chat with us first.']
  ].filter(([, v]) => v);

  return (
    <div className="pdp-purchase-options-section">
      <div className="pdp-field-group">
        <label className="pdp-field-label" htmlFor="pdp-size-select">S: {size}</label>
        <div className="pdp-select-wrapper">
          <select id="pdp-size-select" value={size} onChange={(e) => setSize(e.target.value)} className="pdp-custom-select">
            <option value={actualSize}>{actualSize}</option>
            <option value={CUSTOM_SIZE}>{CUSTOM_SIZE}</option>
          </select>
          <ChevronDown size={17} className="pdp-select-chevron" />
        </div>
      </div>

      <div className={`pdp-specs-accordion-wrapper ${specsOpen ? 'open' : ''}`}>
        <button type="button" className="pdp-specs-accordion-toggle" onClick={() => setSpecsOpen(!specsOpen)} aria-expanded={specsOpen}>
          <span>SPECIFICATIONS</span>
          <ChevronDown size={18} strokeWidth={1.8} className={`pdp-specs-chevron ${specsOpen ? 'rotated' : ''}`} />
        </button>
        <div className={`pdp-specs-drawer ${specsOpen ? 'open' : ''}`}>
          <div className="pdp-specs-scroll-body">
            {product.description && <p className="pdp-spec-paragraph">{product.description}</p>}
            <hr className="pdp-spec-divider" />
            <h4 className="pdp-spec-section-title">SPECIFICATIONS</h4>
            <div className="pdp-spec-meta-list">
              {specRows.map(([k, v]) => (
                <p key={k}><strong>{k} :</strong> {v}</p>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="pdp-field-group">
        <label className="pdp-field-label" htmlFor="pdp-finish-select">Finishes*</label>
        <div className="pdp-select-wrapper">
          <select id="pdp-finish-select" value={finish} onChange={(e) => setFinish(e.target.value)} className="pdp-custom-select">
            <option value={actualFinish}>{actualFinish}</option>
            <option value={CUSTOM_FINISH}>{CUSTOM_FINISH}</option>
          </select>
          <ChevronDown size={17} className="pdp-select-chevron" />
        </div>
      </div>

      <div className="pdp-field-group">
        <label className="pdp-field-label" htmlFor="pdp-personalization-input">Personalization Box</label>
        <div className="pdp-textarea-wrapper">
          <textarea
            id="pdp-personalization-input"
            value={personalization}
            onChange={(e) => setPersonalization(e.target.value.slice(0, 500))}
            maxLength={500}
            rows={3}
            placeholder="Add custom dimensions, carving notes, brass hardware preference, or an inscription…"
            className="pdp-personalization-textarea"
          />
          <div className="pdp-char-counter">{personalization.length}/500</div>
        </div>
      </div>

      <div className="pdp-qty-add-row">
        <div className="pdp-qty-col">
          <span className="pdp-field-label" style={{ display: 'block', marginBottom: '6px' }}>Quantity</span>
          <div className="pdp-stepper-box">
            <button type="button" onClick={() => onQuantityChange(Math.max(1, quantity - 1))} aria-label="Decrease quantity">−</button>
            <span className="pdp-stepper-val">{quantity}</span>
            <button type="button" onClick={() => onQuantityChange(Math.min(max, quantity + 1))} disabled={quantity >= max} aria-label="Increase quantity">+</button>
          </div>
        </div>
        <div className="pdp-add-col">
          <button type="button" className={`pdp-clean-add-to-cart-btn ${justAdded ? 'added' : ''}`} onClick={handleAdd} disabled={!available}>
            {!available ? 'SOLD OUT' : justAdded ? <><Check size={16} /> ADDED TO CART</> : 'ADD TO CART'}
          </button>
        </div>
      </div>

      <button type="button" className="pdp-buy-it-now-btn" onClick={handleBuyNow} disabled={!available}>
        {available ? 'BUY IT NOW' : 'SOLD OUT — ASK US FOR A SIMILAR PIECE'}
      </button>

      {available && typeof product.stockCount === 'number' && product.stockCount <= 3 && (
        <p className="pdp-stock-note">Only {product.stockCount} {product.stockCount === 1 ? 'piece' : 'pieces'} left</p>
      )}

      {whatsappHref && (
        <div className="pdp-concierge-note">
          <a href={whatsappHref} target="_blank" rel="noreferrer" className="pdp-concierge-link">
            💬 Looking for custom dimensions or finish? Chat with our curator on WhatsApp →
          </a>
        </div>
      )}
    </div>
  );
}
