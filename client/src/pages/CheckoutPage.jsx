import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Banknote, CreditCard, Tag, X, Truck } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

const formatPrice = (p) => '₹' + Number(p || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

// Custom size / finish / personalization picked on the product page travel with the order notes.
function withItemRequests(notes, items) {
  const lines = items
    .map((i) => {
      const parts = [i.selectedDimension && `size: ${i.selectedDimension}`, i.selectedFinish && `finish: ${i.selectedFinish}`, i.personalization && `note: ${i.personalization}`].filter(Boolean);
      return parts.length ? `• ${i.name} — ${parts.join('; ')}` : '';
    })
    .filter(Boolean);
  return [notes, lines.length ? `Requests:\n${lines.join('\n')}` : ''].filter(Boolean).join('\n\n');
}

// Opens Razorpay Checkout; resolves with the verified order, or rejects if the payment did not complete.

export async function payWithRazorpay(rzp, orderId) {
  const ok = await loadRazorpayScript();
  if (!ok) throw new Error('Could not load the payment window. Check your internet connection and try again.');
  return new Promise((resolve, reject) => {
    const checkout = new window.Razorpay({
      key: rzp.keyId,
      order_id: rzp.orderId,
      amount: rzp.amount,
      currency: rzp.currency,
      name: rzp.name,
      description: rzp.description,
      image: '/images/logo.jpg',
      prefill: rzp.prefill,
      theme: { color: '#8f6c4a' },
      handler: async (response) => {
        try {
          const res = await api.verifyPayment({ orderId, ...response });
          resolve(res.order);
        } catch (err) {
          reject(err);
        }
      },
      modal: { ondismiss: () => reject(Object.assign(new Error('Payment was cancelled.'), { cancelled: true })) }
    });
    checkout.on('payment.failed', (resp) => reject(new Error(resp.error?.description || 'Payment failed. Please try again.')));
    checkout.open();
  });
}

export default function CheckoutPage() {
  const { cartItems, clearCart, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [customer, setCustomer] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    address: user?.address || '',
    city: 'Hyderabad',
    state: 'Telangana',
    postalCode: '',
    gstin: ''
  });
  const [config, setConfig] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('');
  const [notes, setNotes] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getCheckoutConfig().then((c) => {
      setConfig(c);
      setPaymentMethod(c.online ? 'razorpay' : c.cod ? 'cod' : '');
    }).catch(() => setConfig({ online: false, cod: false }));
  }, []);

  const itemsKey = JSON.stringify(cartItems.map((i) => [i.id, i.quantity]));
  useEffect(() => {
    if (!cartItems.length) return;
    const t = setTimeout(() => {
      api.getQuote({
        items: cartItems.map((i) => ({ productId: i.id, quantity: i.quantity })),
        couponCode,
        customer: { state: customer.state, phone: customer.phone, email: customer.email }
      })
        .then((r) => { setQuote(r.quote); setQuoteError(''); })
        .catch((err) => { setQuote(null); setQuoteError(err.message); });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey, couponCode, customer.state, customer.phone, customer.email]);

  if (cartItems.length === 0) {
    return (
      <div style={{ minHeight: "60vh", textAlign: "center", padding: "100px 20px" }}>
        <h2>Your Shopping Cart is Empty</h2>
        <p style={{ marginBottom: "24px" }}>Add items to your cart before proceeding to checkout.</p>
        <Link to="/shop" className="btn btn-primary">Browse Furniture Collection</Link>
      </div>
    );
  }

  const handleInputChange = (e) => setCustomer((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (!paymentMethod) {
      setError('Please choose a payment option.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        customer,
        items: cartItems.map((item) => ({ productId: item.id, quantity: item.quantity })),
        couponCode: quote?.coupon ? couponCode : '',
        paymentMethod,
        notes: withItemRequests(notes, cartItems)
      });
      const { order } = res;
      const target = `/order-success/${encodeURIComponent(order.id)}?key=${order.accessKey}`;
      if (paymentMethod === 'cod') {
        clearCart();
        navigate(target);
        return;
      }
      try {
        await payWithRazorpay(res.razorpay, order.id);
        clearCart();
        navigate(target);
      } catch (payErr) {
        // The order exists but is unpaid: send the shopper to it so they can retry payment.
        clearCart();
        navigate(`${target}&payment=${payErr.cancelled ? 'cancelled' : 'failed'}`);
      }
    } catch (err) {
      setError(err.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const applyCoupon = () => setCouponCode(couponInput.trim().toUpperCase());
  const removeCoupon = () => { setCouponCode(''); setCouponInput(''); };

  const optionStyle = (active) => ({
    display: 'flex', alignItems: 'center', gap: '12px', padding: '16px',
    border: `1px solid ${active ? 'var(--color-primary)' : 'var(--color-border)'}`,
    background: active ? 'var(--color-primary-ultralight)' : '#ffffff',
    borderRadius: 'var(--radius-sm)', cursor: 'pointer'
  });
  const card = { background: "#ffffff", padding: "36px", borderRadius: "var(--radius-sm)", border: "1px solid var(--color-border-light)", boxShadow: "var(--shadow-subtle)" };
  const h3 = { fontFamily: "var(--font-serif-header)", fontSize: "1.45rem", marginBottom: "20px", borderBottom: "1px solid var(--color-border-light)", paddingBottom: "12px" };
  const row = { display: "flex", justifyContent: "space-between" };
  const total = quote ? quote.total : cartItems.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div style={{ backgroundColor: "var(--color-warm-bg)", minHeight: "85vh", padding: "50px 0 80px" }}>
      <div className="container" style={{ maxWidth: "1100px" }}>
        <div style={{ marginBottom: "24px" }}>
          <Link to="/shop" style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontFamily: "var(--font-sans)", fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
            <ArrowLeft size={16} /> Continue Browsing Collections
          </Link>
          <h1 style={{ fontSize: "2.2rem", marginTop: "10px" }}>Complete Your Order</h1>
        </div>

        {(error || quoteError) && (
          <div style={{ background: "rgba(201, 74, 74, 0.1)", borderLeft: "4px solid var(--color-danger)", color: "var(--color-danger)", padding: "14px 20px", borderRadius: "var(--radius-sm)", marginBottom: "24px" }}>
            {error || quoteError}
          </div>
        )}

        <form onSubmit={handlePlaceOrder}>
          <div className="responsive-checkout-grid">
            <div style={card}>
              <h3 style={h3}>1. Delivery & Contact Details</h3>

              <div className="responsive-form-grid">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input type="text" name="name" required className="form-input" placeholder="e.g. Priya Sharma" value={customer.name} onChange={handleInputChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Mobile Number *</label>
                  <input type="tel" name="phone" required pattern="[+0-9 \-]{10,15}" className="form-input" placeholder="+91 9876543210" value={customer.phone} onChange={handleInputChange} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input type="email" name="email" required className="form-input" placeholder="name@example.com" value={customer.email} onChange={handleInputChange} />
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Street Address (Resort / Villa / Farm) *</label>
                <input type="text" name="address" required className="form-input" placeholder="Plot 12, Gurukul Road, Villa 4..." value={customer.address} onChange={handleInputChange} />
              </div>

              <div className="responsive-form-grid-3">
                <div className="form-group">
                  <label className="form-label">City *</label>
                  <input type="text" name="city" required className="form-input" value={customer.city} onChange={handleInputChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">State *</label>
                  <input type="text" name="state" required className="form-input" value={customer.state} onChange={handleInputChange} />
                </div>
                <div className="form-group">
                  <label className="form-label">Pincode *</label>
                  <input type="text" name="postalCode" required pattern="[0-9]{6}" title="6-digit pincode" className="form-input" value={customer.postalCode} onChange={handleInputChange} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Business GSTIN (optional, for a B2B invoice)</label>
                <input type="text" name="gstin" maxLength={15} className="form-input" placeholder="e.g. 36ABCDE1234F1Z5" value={customer.gstin} onChange={handleInputChange} />
              </div>

              <div className="form-group">
                <label className="form-label">Delivery Floor / Access Instructions</label>
                <textarea className="form-textarea" rows={2} placeholder="e.g. Ground floor living room, wide doorway..." value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>

              <h3 style={{ ...h3, margin: "32px 0 20px" }}>2. Payment</h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "24px" }}>
                {!config && <p style={{ color: "var(--color-text-muted)" }}>Loading payment options…</p>}
                {config?.online && (
                  <label style={optionStyle(paymentMethod === 'razorpay')}>
                    <input type="radio" name="paymentMethod" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={(e) => setPaymentMethod(e.target.value)} />
                    <CreditCard size={20} color="var(--color-primary)" />
                    <div style={{ flex: "1" }}>
                      <strong style={{ fontSize: "0.95rem", color: "var(--color-text-main)" }}>Pay Online — UPI, Cards, Net Banking (Recommended)</strong>
                      <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", margin: "0" }}>GPay, PhonePe, Paytm, Visa, Mastercard, RuPay — secured by Razorpay</p>
                    </div>
                  </label>
                )}
                {config?.cod && (
                  <label style={optionStyle(paymentMethod === 'cod')}>
                    <input type="radio" name="paymentMethod" value="cod" checked={paymentMethod === 'cod'} onChange={(e) => setPaymentMethod(e.target.value)} />
                    <Banknote size={20} color="var(--color-primary)" />
                    <div style={{ flex: "1" }}>
                      <strong style={{ fontSize: "0.95rem", color: "var(--color-text-main)" }}>{config.codLabel}</strong>
                      <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", margin: "0" }}>Inspect your furniture in person and pay on arrival</p>
                    </div>
                  </label>
                )}
                {config && !config.online && !config.cod && (
                  <p style={{ color: "var(--color-danger)" }}>Online ordering is paused. Please call or WhatsApp us to order.</p>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "0.82rem", color: "var(--color-text-muted)", marginBottom: "8px" }}>
                <Truck size={18} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                <span>Delivery charges depend on your location and the size of the piece. We will message you the delivery charge with a secure payment link after you order.</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.82rem", color: "var(--color-text-muted)" }}>
                <ShieldCheck size={18} color="var(--color-success)" />
                <span>Secure checkout. We never see or store your card details.</span>
              </div>
            </div>

            {/* Order Summary */}
            <div style={{ ...card, padding: "32px", alignSelf: "start" }}>
              <h3 style={h3}>Order Summary ({cartItems.length} items)</h3>

              <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxHeight: "280px", overflowY: "auto", marginBottom: "20px", paddingRight: "4px" }}>
                {cartItems.map((item) => (
                  <div key={item.id} style={{ display: "flex", gap: "14px", alignItems: "center" }}>
                    <img src={item.image} alt={item.name} style={{ width: "54px", height: "54px", borderRadius: "var(--radius-sm)", objectFit: "cover" }} />
                    <div style={{ flex: "1" }}>
                      <div style={{ fontSize: "0.9rem", fontWeight: "600", color: "var(--color-text-main)", lineHeight: "1.2" }}>{item.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--color-text-muted)" }}>Qty: {item.quantity} × {formatPrice(item.price)}</div>
                    </div>
                    <div style={{ fontFamily: "var(--font-sans)", fontSize: "0.9rem", fontWeight: "700" }}>{formatPrice(item.price * item.quantity)}</div>
                    {quoteError && quoteError.includes(item.name) && (
                      <button type="button" onClick={() => removeFromCart(item.id)} title="Remove" style={{ border: "none", background: "none", cursor: "pointer", color: "var(--color-danger)" }}><X size={16} /></button>
                    )}
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div style={{ marginBottom: "18px" }}>
                {quote?.coupon ? (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(60,126,67,0.08)", border: "1px dashed var(--color-success)", padding: "10px 12px", borderRadius: "var(--radius-sm)", fontSize: "0.88rem" }}>
                    <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--color-success)", fontWeight: 600 }}><Tag size={15} /> {quote.coupon.code} applied</span>
                    <button type="button" onClick={removeCoupon} style={{ border: "none", background: "none", color: "var(--color-text-muted)", cursor: "pointer", fontSize: "0.8rem" }}>Remove</button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <input className="form-input" placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }} style={{ textTransform: "uppercase" }} />
                      <button type="button" className="btn btn-secondary btn-sm" onClick={applyCoupon} disabled={!couponInput.trim()}>Apply</button>
                    </div>
                    {quote?.couponError && <div style={{ color: "var(--color-danger)", fontSize: "0.8rem", marginTop: "6px" }}>{quote.couponError}</div>}
                  </>
                )}
              </div>

              <div style={{ borderTop: "1px solid var(--color-border-light)", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "10px", fontFamily: "var(--font-sans)", fontSize: "0.9rem" }}>
                <div style={row}><span style={{ color: "var(--color-text-body)" }}>Subtotal</span><span>{formatPrice(quote ? quote.subtotal : total)}</span></div>
                {quote?.discount > 0 && (
                  <div style={{ ...row, color: "var(--color-success)" }}><span>Discount ({quote.coupon.code})</span><span>− {formatPrice(quote.discount)}</span></div>
                )}
                <div style={row}><span style={{ color: "var(--color-text-body)" }}>White-Glove Delivery</span><span style={{ color: "var(--color-text-muted)" }}>Quoted after order</span></div>
                {quote && (
                  <div style={{ ...row, fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
                    <span>Includes GST ({quote.gst.type === 'IGST' ? 'IGST' : 'CGST + SGST'})</span><span>{formatPrice(quote.gst.total)}</span>
                  </div>
                )}
                <div style={{ ...row, borderTop: "1px solid var(--color-border)", paddingTop: "14px", marginTop: "6px", fontSize: "1.25rem", fontWeight: "700", color: "var(--color-primary-darker)" }}>
                  <span>Pay Now</span><span>{formatPrice(total)}</span>
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: "100%", marginTop: "24px", padding: "16px" }} disabled={submitting || !quote || !paymentMethod}>
                {submitting ? 'Placing your order…' : paymentMethod === 'cod' ? `Place Order (${formatPrice(total)})` : `Pay ${formatPrice(total)} Securely`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
