import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Truck, Phone, Mail, MapPin, RefreshCw, Save, Printer, FileText, Send, CheckCircle2, Undo2 } from 'lucide-react';
import { api, formatINR, formatDate } from '../api';
import { PageHeader, Loading, Badge, Empty, SearchBox, Field, Toggle, useToast } from '../components/ui';

export const ORDER_STATUSES = ['Placed', 'Processing', 'Dispatched', 'Delivered', 'Cancelled'];
const PAYMENT_STATUSES = ['Pending', 'Paid', 'Partially refunded', 'Refunded', 'Failed'];
const FILTERS = ['All', 'Awaiting Payment', ...ORDER_STATUSES];

// Delivery charge (quoted after the order) and refunds.
function MoneyCard({ order, onSaved }) {
  const toast = useToast();
  const f = order.freight || { status: 'To be quoted' };
  const [amount, setAmount] = useState(f.status && f.status !== 'To be quoted' ? f.amount : '');
  const [note, setNote] = useState(f.note || '');
  const [refundAmt, setRefundAmt] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState('');

  const run = async (key, fn, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(key);
    try {
      const res = await fn();
      toast(res.message || 'Saved');
      onSaved(res.order);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy('');
    }
  };

  const refunded = (order.refunds || []).reduce((n, r) => n + r.amount, 0);
  const canRefund = order.razorpayPaymentId && refunded < order.total;
  const paid = f.status === 'Paid';

  return (
    <section className="card">
      <div className="card-head"><h2>Delivery charge</h2><Badge>{f.status || 'To be quoted'}</Badge></div>
      {paid ? (
        <p>{formatINR(f.amount)} received{f.paidVia ? ` (${f.paidVia})` : ''}.</p>
      ) : (
        <>
          <div className="form-grid-2">
            <Field label="Amount (₹)" hint="0 = free delivery">
              <input className="input" type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="Note for customer" hint="e.g. Truck to Bengaluru, 4–5 days">
              <input className="input" value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </div>
          <div className="btn-row">
            <button className="btn" disabled={busy || amount === ''} onClick={() => run('save', () => api.saveFreight(order.id, Number(amount), note))}>
              <Save size={14} /> Save quote
            </button>
            {['Quoted', 'Link sent'].includes(f.status) && (
              <button className="btn btn-primary" disabled={!!busy} onClick={() => run('link', () => api.sendFreightLink(order.id), `Send a Razorpay payment link for ${formatINR(f.amount)} to ${order.customer?.name}?`)}>
                <Send size={14} /> {f.status === 'Link sent' ? 'Send new link' : 'Send payment link'}
              </button>
            )}
            {['Quoted', 'Link sent'].includes(f.status) && (
              <button className="btn" disabled={!!busy} onClick={() => run('paid', () => api.markFreightPaid(order.id, 'cash / UPI'), 'Mark the delivery charge as paid by cash or UPI?')}>
                <CheckCircle2 size={14} /> Paid offline
              </button>
            )}
          </div>
          {f.linkUrl && <p className="small muted" style={{ marginTop: 8 }}>Link: <a className="link" href={f.linkUrl} target="_blank" rel="noreferrer">{f.linkUrl}</a></p>}
        </>
      )}

      {order.razorpayPaymentId && (
        <>
          <hr className="divider" />
          <div className="card-head"><h2>Refund</h2>{refunded > 0 && <span className="small muted">{formatINR(refunded)} refunded</span>}</div>
          {(order.refunds || []).map((r, i) => (
            <p key={i} className="small">{formatINR(r.amount)} · {formatDate(r.at)}{r.reason ? ` · ${r.reason}` : ''}</p>
          ))}
          {canRefund && (
            <>
              <div className="form-grid-2">
                <Field label="Amount (₹)" hint={`Empty = full remaining ${formatINR(order.total - refunded)}`}>
                  <input className="input" type="number" min="1" value={refundAmt} onChange={(e) => setRefundAmt(e.target.value)} />
                </Field>
                <Field label="Reason"><input className="input" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
              </div>
              <button className="btn" disabled={!!busy} onClick={() => run('refund', () => api.refund(order.id, refundAmt ? Number(refundAmt) : undefined, reason), `Refund ${formatINR(refundAmt || order.total - refunded)} to the customer through Razorpay? This cannot be undone.`)}>
                <Undo2 size={14} /> Refund via Razorpay
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}

function OrderDetail({ order, onBack, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    status: order.status,
    paymentStatus: order.paymentStatus || 'Pending',
    courier: order.courier || '',
    trackingNumber: order.trackingNumber || '',
    trackingUrl: order.trackingUrl || '',
    adminNotes: order.adminNotes || '',
    note: '',
    notifyCustomer: true
  });
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.updateOrder(order.id, form);
      toast('Order updated');
      setForm((f) => ({ ...f, note: '' }));
      onSaved(res.order);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const history = order.statusHistory || [{ status: order.status, at: order.createdAt, note: 'Order placed' }];
  const currentStep = ORDER_STATUSES.indexOf(order.status);
  const c = order.customer || {};

  return (
    <>
      <PageHeader
        title={`Order ${order.id}`}
        subtitle={`Placed ${formatDate(order.createdAt)}`}
        actions={
          <>
            <button className="btn" onClick={onBack}><ArrowLeft size={15} /> All orders</button>
            {order.invoiceNumber && (
              <a className="btn" href={`/api/orders/${encodeURIComponent(order.id)}/invoice?key=${order.accessKey}`} target="_blank" rel="noreferrer"><FileText size={15} /> Invoice {order.invoiceNumber}</a>
            )}
            <button className="btn" onClick={() => window.print()}><Printer size={15} /> Print</button>
          </>
        }
      />

      {order.status === 'Awaiting Payment' && (
        <div className="alert alert-warn">The customer started an online payment but hasn't finished it. This order is not confirmed and stock is not reserved.</div>
      )}

      {order.status !== 'Cancelled' && order.status !== 'Awaiting Payment' && (
        <div className="card tracker">
          {ORDER_STATUSES.filter((s) => s !== 'Cancelled').map((s, i) => (
            <div key={s} className={`tracker-step ${i <= currentStep ? 'done' : ''} ${i === currentStep ? 'current' : ''}`}>
              <div className="tracker-dot">{i + 1}</div>
              <span>{s}</span>
            </div>
          ))}
        </div>
      )}

      <div className="two-col two-col-wide-left">
        <div className="stack">
          <section className="card">
            <div className="card-head"><h2>Items</h2></div>
            <table className="table">
              <tbody>
                {(order.items || []).map((it, i) => (
                  <tr key={i}>
                    <td className="thumb-cell">{it.image && <img src={it.image} alt="" className="thumb" />}</td>
                    <td>
                      <strong>{it.name}</strong>
                      <div className="muted small">{formatINR(it.price)} × {it.quantity}</div>
                    </td>
                    <td className="right">{formatINR(it.price * it.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="totals">
              <div><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
              {order.discount > 0 && <div><span>Discount{order.coupon ? ` (${order.coupon.code})` : ''}</span><span>− {formatINR(order.discount)}</span></div>}
              {order.gst && (
                <div className="muted small">
                  <span>Includes GST {order.gst.type === 'IGST' ? `IGST ${formatINR(order.gst.igst)}` : `CGST ${formatINR(order.gst.cgst)} + SGST ${formatINR(order.gst.sgst)}`}</span>
                  <span>{formatINR(order.gst.total)}</span>
                </div>
              )}
              <div className="totals-grand"><span>Total</span><span>{formatINR(order.total)}</span></div>
              <div><span>Delivery charge</span><span>{order.freight?.amount ? `${formatINR(order.freight.amount)} (${order.freight.status})` : order.freight?.status || 'To be quoted'}</span></div>
              <div><span>Payment</span><span>{order.paymentMethod} · {order.paymentStatus}</span></div>
              {order.customer?.gstin && <div><span>Customer GSTIN</span><span>{order.customer.gstin}</span></div>}
            </div>
            {order.notes && <div className="note-box"><strong>Customer note:</strong> {order.notes}</div>}
          </section>

          <section className="card">
            <div className="card-head"><h2>Tracking history</h2></div>
            <ol className="timeline">
              {[...history].reverse().map((h, i) => (
                <li key={i}>
                  <Badge>{h.status}</Badge>
                  <span className="muted small">{formatDate(h.at)}</span>
                  {h.note && <p>{h.note}</p>}
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <div className="card-head"><h2>Update order</h2></div>
            <div className="form-grid-2">
              <Field label="Order status">
                <select className="input" value={form.status} onChange={set('status')}>
                  {ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Payment">
                <select className="input" value={form.paymentStatus} onChange={set('paymentStatus')}>
                  {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
              <Field label="Courier / transporter">
                <input className="input" value={form.courier} onChange={set('courier')} placeholder="e.g. Own truck, Delhivery" />
              </Field>
              <Field label="Tracking / LR number">
                <input className="input" value={form.trackingNumber} onChange={set('trackingNumber')} />
              </Field>
            </div>
            <Field label="Tracking link">
              <input className="input" value={form.trackingUrl} onChange={set('trackingUrl')} placeholder="https://…" />
            </Field>
            <Field label="Add a note to the tracking history" hint="Optional — e.g. “Left Moinabad workshop”">
              <input className="input" value={form.note} onChange={set('note')} />
            </Field>
            <Field label="Internal notes" hint="Only visible in this portal">
              <textarea className="input" rows={3} value={form.adminNotes} onChange={set('adminNotes')} />
            </Field>
            <div className="field"><Toggle checked={form.notifyCustomer} onChange={(v) => setForm((f) => ({ ...f, notifyCustomer: v }))} label="Tell the customer when the status changes" /></div>
            <button className="btn btn-primary btn-block" onClick={save} disabled={saving}>
              <Save size={15} /> {saving ? 'Saving…' : 'Save changes'}
            </button>
            {order.trackingUrl && (
              <a className="btn btn-block" style={{ marginTop: 8 }} href={order.trackingUrl} target="_blank" rel="noreferrer">
                <Truck size={15} /> Open tracking link
              </a>
            )}
          </section>

          <MoneyCard order={order} onSaved={onSaved} />

          <section className="card">
            <div className="card-head"><h2>Customer</h2></div>
            <p><strong>{c.name}</strong></p>
            {c.phone && <p className="icon-line"><Phone size={14} /> <a href={`tel:${c.phone}`}>{c.phone}</a></p>}
            {c.email && <p className="icon-line"><Mail size={14} /> <a href={`mailto:${c.email}`}>{c.email}</a></p>}
            <p className="icon-line"><MapPin size={14} /> {[c.address, c.city, c.state, c.postalCode].filter(Boolean).join(', ')}</p>
          </section>
        </div>
      </div>
    </>
  );
}

export default function OrdersPage({ param }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('All');

  const load = () => {
    setError('');
    api.orders().then((r) => setOrders(r.orders)).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (orders || []).filter((o) => {
      if (status !== 'All' && o.status !== status) return false;
      if (!term) return true;
      const c = o.customer || {};
      return [o.id, c.name, c.phone, c.email, c.city, o.trackingNumber].some((v) => v && String(v).toLowerCase().includes(term));
    });
  }, [orders, q, status]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!orders) return <Loading />;

  if (param) {
    const order = orders.find((o) => o.id === param);
    if (!order) return <Empty>Order {param} not found. <a href="#/orders" className="link">Back to orders</a></Empty>;
    return (
      <OrderDetail
        key={order.id + (order.updatedAt || '')}
        order={order}
        onBack={() => (window.location.hash = '/orders')}
        onSaved={(updated) => setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)))}
      />
    );
  }

  const counts = orders.reduce((acc, o) => ({ ...acc, [o.status]: (acc[o.status] || 0) + 1 }), {});

  return (
    <>
      <PageHeader
        title="Orders & Tracking"
        subtitle="Follow every order from placed to delivered, and add courier tracking."
        actions={<button className="btn" onClick={load}><RefreshCw size={15} /> Refresh</button>}
      />
      <div className="filters">
        <div className="chip-row">
          {FILTERS.map((s) => (
            <button key={s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>
              {s} <span>{s === 'All' ? orders.length : counts[s] || 0}</span>
            </button>
          ))}
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="Search order #, customer, phone, tracking…" />
      </div>
      <div className="card no-pad">
        {filtered.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Order</th><th>Customer</th><th>Items</th><th className="right">Total</th><th>Payment</th><th>Status</th><th>Tracking</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="row-link" onClick={() => (window.location.hash = `/orders/${encodeURIComponent(o.id)}`)}>
                  <td><strong>{o.id}</strong><div className="muted small">{formatDate(o.createdAt)}</div></td>
                  <td>{o.customer?.name}<div className="muted small">{o.customer?.phone}</div></td>
                  <td>{(o.items || []).reduce((n, i) => n + i.quantity, 0)}</td>
                  <td className="right">{formatINR(o.total)}</td>
                  <td><Badge>{o.paymentStatus || 'Pending'}</Badge></td>
                  <td><Badge>{o.status}</Badge></td>
                  <td className="small">{o.trackingNumber ? `${o.courier || ''} ${o.trackingNumber}` : <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>No orders match.</Empty>
        )}
      </div>
    </>
  );
}
