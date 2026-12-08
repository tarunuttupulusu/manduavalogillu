import React, { useEffect, useState } from 'react';
import { IndianRupee, ShoppingBag, Package, Users, CalendarDays, MessageSquare, AlertTriangle, Star, Truck, Clock } from 'lucide-react';
import { api, formatINR, formatDate } from '../api';
import { PageHeader, Loading, Badge, Empty } from '../components/ui';

const ORDER_FLOW = ['Placed', 'Processing', 'Dispatched', 'Delivered', 'Cancelled'];

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.stats().then((r) => setStats(r.stats)).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!stats) return <Loading />;

  const cards = [
    { label: 'Revenue', value: formatINR(stats.totalRevenue), icon: IndianRupee, href: '#/orders' },
    { label: 'Orders', value: stats.totalOrders, icon: ShoppingBag, href: '#/orders' },
    { label: 'Delivery charge to quote', value: stats.freightToQuote || 0, icon: Truck, href: '#/orders' },
    { label: 'Awaiting payment', value: stats.awaitingPayment || 0, icon: Clock, href: '#/orders' },
    { label: 'Products', value: stats.totalProducts, icon: Package, href: '#/products' },
    { label: 'Customers', value: stats.totalUsers, icon: Users, href: '#/customers' },
    { label: 'Pending visits', value: stats.pendingAppointments, icon: CalendarDays, href: '#/appointments' },
    { label: 'New inquiries', value: stats.newInquiries, icon: MessageSquare, href: '#/inquiries' },
    { label: 'Low / out of stock', value: stats.lowStock, icon: AlertTriangle, href: '#/products' },
    { label: 'Reviews', value: stats.totalReviews, icon: Star, href: '#/reviews' }
  ];

  return (
    <>
      <PageHeader title="Dashboard" subtitle="A quick look at your store, website leads and orders." />

      <div className="stat-grid">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <a key={c.label} href={c.href} className="stat-card">
              <div className="stat-icon"><Icon size={18} /></div>
              <div>
                <div className="stat-value">{c.value}</div>
                <div className="stat-label">{c.label}</div>
              </div>
            </a>
          );
        })}
      </div>

      <div className="two-col">
        <section className="card">
          <div className="card-head"><h2>Orders by status</h2></div>
          <div className="status-bars">
            {ORDER_FLOW.map((s) => {
              const n = stats.ordersByStatus[s] || 0;
              const pct = stats.totalOrders ? Math.round((n / stats.totalOrders) * 100) : 0;
              return (
                <div key={s} className="status-bar-row">
                  <span className="status-bar-label">{s}</span>
                  <div className="status-bar-track"><div className={`status-bar-fill fill-${s.toLowerCase()}`} style={{ width: `${pct}%` }} /></div>
                  <span className="status-bar-count">{n}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Recent orders</h2>
            <a href="#/orders" className="link">View all</a>
          </div>
          {stats.recentOrders.length ? (
            <table className="table">
              <tbody>
                {stats.recentOrders.map((o) => (
                  <tr key={o.id} className="row-link" onClick={() => (window.location.hash = `/orders/${encodeURIComponent(o.id)}`)}>
                    <td>
                      <strong>{o.id}</strong>
                      <div className="muted small">{o.customer?.name} · {formatDate(o.createdAt)}</div>
                    </td>
                    <td className="right">{formatINR(o.total)}</td>
                    <td className="right"><Badge>{o.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>No orders yet.</Empty>
          )}
        </section>
      </div>
    </>
  );
}
