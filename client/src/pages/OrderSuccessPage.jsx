import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { api } from '../services/api';
import OrderView from '../components/OrderView';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const key = params.get('key') || '';
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getOrder(id, key)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [id, key]);

  if (loading) {
    return <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>Loading your order…</div>;
  }

  if (!order) {
    return (
      <div style={{ minHeight: "60vh", textAlign: "center", padding: "80px 20px" }}>
        <h2>Order not found</h2>
        <p>Use Track Order with your order number and phone number.</p>
        <Link to="/track-order" className="btn btn-primary" style={{ marginTop: "20px" }}>Track Order</Link>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: "var(--color-warm-bg)", minHeight: "85vh", padding: "50px 0" }}>
      <div className="container" style={{ maxWidth: "820px" }}>
        <OrderView order={order} accessKey={key} paymentNotice={params.get('payment')} />
      </div>
    </div>
  );
}
