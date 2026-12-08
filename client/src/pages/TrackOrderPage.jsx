import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api } from '../services/api';
import OrderView from '../components/OrderView';

export default function TrackOrderPage() {
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState(params.get('order') || '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const linkKey = params.get('key');

  // Links in emails carry the order's private key, so the order opens directly.
  useEffect(() => {
    if (params.get('order') && linkKey) {
      setLoading(true);
      api.getOrder(params.get('order'), linkKey)
        .then((r) => setOrder(r.order))
        .catch(() => setError('This link has expired. Enter your order number and phone number.'))
        .finally(() => setLoading(false));
    }
  }, [params, linkKey]);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const r = await api.trackOrder(orderId.trim(), phone.trim());
      setOrder(r.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ backgroundColor: "var(--color-warm-bg)", minHeight: "85vh", padding: "50px 0" }}>
      <div className="container" style={{ maxWidth: "820px" }}>
        {order ? (
          <>
            <OrderView key={order.id} order={order} accessKey={order.accessKey} freightNotice={params.get('freight')} />
            <p style={{ textAlign: "center", marginTop: 20 }}>
              <button className="btn btn-secondary btn-sm" onClick={() => setOrder(null)}>Track another order</button>
            </p>
          </>
        ) : (
          <div style={{ background: "#fff", padding: "40px", borderRadius: "var(--radius-sm)", border: "1px solid var(--color-border-light)", maxWidth: 480, margin: "0 auto" }}>
            <span className="section-eyebrow">Order status</span>
            <h1 style={{ fontSize: "2rem", marginBottom: 10 }}>Track Your Order</h1>
            <p style={{ color: "var(--color-text-body)", marginBottom: 24 }}>Enter the order number from your confirmation email and the mobile number you used at checkout.</p>
            {error && (
              <div style={{ background: "rgba(201,74,74,0.1)", borderLeft: "4px solid var(--color-danger)", color: "var(--color-danger)", padding: "12px 16px", borderRadius: "var(--radius-sm)", marginBottom: 18 }}>{error}</div>
            )}
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-label">Order number</label>
                <input className="form-input" required placeholder="e.g. ML-ORD-1003" value={orderId} onChange={(e) => setOrderId(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Mobile number</label>
                <input className="form-input" type="tel" required placeholder="+91 9876543210" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <button className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
                <Search size={16} /> {loading ? 'Finding your order…' : 'Track order'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
