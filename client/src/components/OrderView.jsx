import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Clock, Truck, FileText, MessageCircle, CreditCard, AlertCircle, XCircle } from 'lucide-react';
import { api } from '../services/api';
import { useContent } from '../context/ContentContext';
import { payWithRazorpay } from '../pages/CheckoutPage';

const formatPrice = (p) => '₹' + Number(p || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const formatDate = (d) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const STEPS = ['Placed', 'Processing', 'Dispatched', 'Delivered'];

const box = { background: "#ffffff", padding: "28px", borderRadius: "var(--radius-sm)", border: "1px solid var(--color-border-light)", boxShadow: "var(--shadow-subtle)", marginBottom: "20px" };
const h4 = { fontFamily: "var(--font-serif-header)", fontSize: "1.2rem", marginBottom: "14px" };
const row = { display: "flex", justifyContent: "space-between", gap: "12px" };

function Banner({ tone, icon: Icon, children }) {
  const colors = {
    success: ['rgba(60,126,67,0.1)', 'var(--color-success)'],
    warn: ['rgba(201,150,40,0.12)', '#8a6210'],
    danger: ['rgba(201,74,74,0.1)', 'var(--color-danger)']
  }[tone];
  return (
    <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", background: colors[0], borderLeft: `4px solid ${colors[1]}`, color: colors[1], padding: "14px 18px", borderRadius: "var(--radius-sm)", marginBottom: "20px" }}>
      <Icon size={20} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1 }}>{children}</div>
    </div>
  );
}

/**
 * Shows an order to its customer (after checkout and on the Track Order page).
 * `accessKey` proves the visitor is allowed to see the order.
 */
export default function OrderView({ order: initial, accessKey, paymentNotice, freightNotice }) {
  const { site } = useContent();
  const [order, setOrder] = useState(initial);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState(paymentNotice === 'failed' ? 'Your payment did not go through. You can try again below.' : '');
  const key = accessKey || order.accessKey;

  const retryPayment = async () => {
    setPaying(true);
    setPayError('');
    try {
      const res = await api.retryPayment(order.id, key);
      const paid = await payWithRazorpay(res.razorpay, order.id);
      setOrder(paid);
    } catch (err) {
      if (!err.cancelled) setPayError(err.message);
    } finally {
      setPaying(false);
    }
  };

  const awaiting = order.status === 'Awaiting Payment';
  const cancelled = order.status === 'Cancelled';
  const step = STEPS.indexOf(order.status);
  const f = order.freight || {};
  const c = order.customer || {};
  const invoiceHref = `/api/orders/${encodeURIComponent(order.id)}/invoice?key=${key}`;
  const waText = encodeURIComponent(`Hi ${site.brandName}, about my order ${order.id}:`);

  return (
    <div>
      <div style={{ ...box, textAlign: "center", padding: "36px 28px" }}>
        {awaiting ? <Clock size={54} color="#b8862b" style={{ margin: "0 auto 14px" }} /> : cancelled ? <XCircle size={54} color="var(--color-danger)" style={{ margin: "0 auto 14px" }} /> : <CheckCircle size={54} color="var(--color-success)" style={{ margin: "0 auto 14px" }} />}
        <span className="section-eyebrow">{awaiting ? 'Payment pending' : cancelled ? 'Order cancelled' : 'Order confirmed'}</span>
        <h1 style={{ fontSize: "2rem", margin: "6px 0" }}>{awaiting ? 'Almost there' : `Thank you, ${c.name}!`}</h1>
        <p style={{ color: "var(--color-text-body)", margin: 0 }}>
          Order <strong>{order.id}</strong> · placed {formatDate(order.createdAt)}
        </p>
      </div>

      {awaiting && (
        <Banner tone="warn" icon={CreditCard}>
          <strong>We haven't received your payment yet.</strong> Your order will be confirmed as soon as you pay {formatPrice(order.total)}.
          {payError && <div style={{ marginTop: 6 }}>{payError}</div>}
          <div style={{ marginTop: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={retryPayment} disabled={paying}>{paying ? 'Opening payment…' : `Pay ${formatPrice(order.total)} now`}</button>
          </div>
        </Banner>
      )}
      {freightNotice === 'paid' && <Banner tone="success" icon={CheckCircle}>Thank you — your delivery charge payment was received.</Banner>}
      {freightNotice === 'failed' && <Banner tone="danger" icon={AlertCircle}>The delivery charge payment did not complete. Please use the payment link again.</Banner>}

      {f.status === 'Link sent' && f.linkUrl && (
        <Banner tone="warn" icon={Truck}>
          <strong>Delivery charge: {formatPrice(f.amount)}</strong>{f.note ? ` — ${f.note}` : ''}
          <div style={{ marginTop: 10 }}><a className="btn btn-primary btn-sm" href={f.linkUrl}>Pay delivery charge</a></div>
        </Banner>
      )}

      {!awaiting && !cancelled && (
        <div style={box}>
          <h4 style={h4}>Order progress</h4>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            {STEPS.map((s, i) => (
              <div key={s} style={{ flex: 1, textAlign: "center" }}>
                <div style={{ height: 6, borderRadius: 6, background: i <= step ? 'var(--color-primary)' : 'var(--color-border)', marginBottom: 8 }} />
                <span style={{ fontSize: "0.82rem", fontWeight: i === step ? 700 : 500, color: i <= step ? 'var(--color-text-main)' : 'var(--color-text-muted)' }}>{s}</span>
              </div>
            ))}
          </div>
          {order.trackingNumber && (
            <div style={{ marginTop: 18, fontSize: "0.9rem" }}>
              <Truck size={16} style={{ verticalAlign: -3 }} /> {order.courier || 'Courier'} · Tracking no. <strong>{order.trackingNumber}</strong>
              {order.trackingUrl && <> · <a href={order.trackingUrl} target="_blank" rel="noreferrer" style={{ color: "var(--color-primary)", fontWeight: 600 }}>Track shipment</a></>}
            </div>
          )}
          {order.statusHistory?.length > 0 && (
            <ul style={{ listStyle: "none", padding: 0, margin: "18px 0 0", fontSize: "0.85rem", color: "var(--color-text-body)" }}>
              {[...order.statusHistory].reverse().map((h, i) => (
                <li key={i} style={{ padding: "6px 0", borderTop: i ? "1px solid var(--color-border-light)" : "none" }}>
                  <strong>{h.status}</strong> · <span style={{ color: "var(--color-text-muted)" }}>{formatDate(h.at)}</span>{h.note ? ` — ${h.note}` : ''}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div style={box}>
        <h4 style={h4}>Items</h4>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>
          {order.items?.map((item, idx) => (
            <div key={idx} style={{ ...row, alignItems: "center" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                {item.image && <img src={item.image} alt="" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: "var(--radius-sm)" }} />}
                <div><strong>{item.name}</strong><div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>{item.quantity} × {formatPrice(item.price)}</div></div>
              </div>
              <strong>{formatPrice(item.price * item.quantity)}</strong>
            </div>
          ))}
        </div>
        <div style={{ borderTop: "1px solid var(--color-border-light)", paddingTop: 12, display: "flex", flexDirection: "column", gap: 6, fontSize: "0.9rem" }}>
          <div style={row}><span>Subtotal</span><span>{formatPrice(order.subtotal)}</span></div>
          {order.discount > 0 && <div style={{ ...row, color: "var(--color-success)" }}><span>Discount{order.coupon ? ` (${order.coupon.code})` : ''}</span><span>− {formatPrice(order.discount)}</span></div>}
          {order.gst && <div style={{ ...row, fontSize: "0.8rem", color: "var(--color-text-muted)" }}><span>Includes GST</span><span>{formatPrice(order.gst.total)}</span></div>}
          <div style={{ ...row, fontWeight: 700, fontSize: "1.1rem", color: "var(--color-primary-darker)" }}><span>Order total</span><span>{formatPrice(order.total)}</span></div>
          <div style={row}>
            <span>Delivery charge</span>
            <span>{f.status === 'To be quoted' || !f.status ? 'We will message you' : f.status === 'Free' ? 'Free' : `${formatPrice(f.amount)} · ${f.status === 'Paid' ? 'Paid' : 'Unpaid'}`}</span>
          </div>
          <div style={{ ...row, fontSize: "0.85rem", color: "var(--color-text-muted)" }}><span>Payment</span><span>{order.paymentMethod} · {order.paymentStatus}</span></div>
        </div>
      </div>

      <div className="responsive-form-grid" style={{ fontSize: "0.88rem", marginBottom: 20 }}>
        <div style={{ background: "var(--color-warm-bg)", padding: 18, borderRadius: "var(--radius-sm)" }}>
          <h5 style={{ marginBottom: 6, fontWeight: 700 }}>Delivery address</h5>
          <p style={{ margin: 0, color: "var(--color-text-body)" }}>{c.name}<br />{c.address}<br />{c.city}, {c.state} — {c.postalCode}<br />{c.phone}</p>
        </div>
        <div style={{ background: "var(--color-warm-bg)", padding: 18, borderRadius: "var(--radius-sm)" }}>
          <h5 style={{ marginBottom: 6, fontWeight: 700 }}>Need help?</h5>
          <p style={{ margin: 0, color: "var(--color-text-body)" }}>Call {site.phone}<br />{site.email}</p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
        {order.invoiceNumber && (
          <a className="btn btn-secondary btn-sm" href={invoiceHref} target="_blank" rel="noreferrer"><FileText size={15} /> GST Invoice {order.invoiceNumber}</a>
        )}
        <a href={`https://wa.me/${site.whatsappNumber}?text=${waText}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm" style={{ borderColor: "#25d366", color: "#128c7e" }}>
          <MessageCircle size={15} color="#25d366" /> WhatsApp us
        </a>
        <Link to="/shop" className="btn btn-primary btn-sm">Continue Shopping</Link>
      </div>
    </div>
  );
}
