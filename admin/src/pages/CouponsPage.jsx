import React, { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { api, formatINR } from '../api';
import { PageHeader, Loading, Empty, Badge, Field, Toggle, Modal, useToast } from '../components/ui';

const BLANK = {
  code: '', description: '', type: 'percent', value: 10, minOrder: '', maxDiscount: '',
  startsAt: '', endsAt: '', usageLimit: '', firstOrderOnly: false, active: true
};

function CouponEditor({ coupon, onClose, onSaved }) {
  const toast = useToast();
  const [c, setC] = useState(() => ({ ...BLANK, ...coupon }));
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setC((x) => ({ ...x, [k]: v }));
  const bind = (k) => ({ value: c[k] ?? '', onChange: (e) => set(k, e.target.value) });

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.saveCoupon(c, coupon?.id);
      toast(coupon?.id ? 'Coupon saved' : 'Coupon created');
      onSaved(res.coupon);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={coupon?.id ? `Edit ${coupon.code}` : 'New coupon'}
      onClose={onClose}
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save coupon'}</button>
        </>
      }
    >
      <div className="form-grid-2">
        <Field label="Code" hint="Customers type this at checkout. Letters and numbers.">
          <input className="input" {...bind('code')} onChange={(e) => set('code', e.target.value.toUpperCase().replace(/\s/g, ''))} />
        </Field>
        <Field label="Description (shown to customers)"><input className="input" {...bind('description')} placeholder="10% off your first order" /></Field>
        <Field label="Discount type">
          <select className="input" {...bind('type')}>
            <option value="percent">Percentage (%)</option>
            <option value="fixed">Fixed amount (₹)</option>
          </select>
        </Field>
        <Field label={c.type === 'percent' ? 'Percent off' : 'Amount off (₹)'}><input className="input" type="number" min="1" {...bind('value')} /></Field>
        <Field label="Minimum order (₹)" hint="Empty = no minimum"><input className="input" type="number" min="0" {...bind('minOrder')} /></Field>
        {c.type === 'percent' && <Field label="Maximum discount (₹)" hint="Empty = no cap"><input className="input" type="number" min="0" {...bind('maxDiscount')} /></Field>}
        <Field label="Starts on" hint="Empty = now"><input className="input" type="date" {...bind('startsAt')} /></Field>
        <Field label="Ends on" hint="Empty = never"><input className="input" type="date" {...bind('endsAt')} /></Field>
        <Field label="Total uses allowed" hint="Empty = unlimited"><input className="input" type="number" min="0" {...bind('usageLimit')} /></Field>
      </div>
      <div className="toggle-row">
        <Toggle checked={c.firstOrderOnly} onChange={(v) => set('firstOrderOnly', v)} label="First order only (checked by phone & email)" />
        <Toggle checked={c.active} onChange={(v) => set('active', v)} label="Active" />
      </div>
    </Modal>
  );
}

export default function CouponsPage() {
  const toast = useToast();
  const [coupons, setCoupons] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    api.coupons().then((r) => setCoupons(r.coupons)).catch((e) => setError(e.message));
  }, []);

  const remove = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}? Customers will no longer be able to use it.`)) return;
    try {
      await api.deleteCoupon(c.id);
      setCoupons((list) => list.filter((x) => x.id !== c.id));
      toast('Coupon deleted');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!coupons) return <Loading />;

  const describe = (c) => {
    const off = c.type === 'percent' ? `${c.value}% off` : `${formatINR(c.value)} off`;
    const rules = [
      c.minOrder ? `min ${formatINR(c.minOrder)}` : '',
      c.maxDiscount ? `max ${formatINR(c.maxDiscount)}` : '',
      c.firstOrderOnly ? 'first order only' : ''
    ].filter(Boolean);
    return `${off}${rules.length ? ' · ' + rules.join(' · ') : ''}`;
  };

  return (
    <>
      <PageHeader
        title="Coupons"
        subtitle="Discount codes customers can enter at checkout."
        actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={15} /> New coupon</button>}
      />
      <div className="card no-pad">
        {coupons.length ? (
          <table className="table">
            <thead><tr><th>Code</th><th>Discount</th><th>Valid</th><th>Used</th><th>Status</th><th /></tr></thead>
            <tbody>
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.code}</strong><div className="muted small">{c.description}</div></td>
                  <td>{describe(c)}</td>
                  <td className="small">{c.startsAt || 'now'} → {c.endsAt || 'no end'}</td>
                  <td>{c.usedCount || 0}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</td>
                  <td><Badge>{c.active ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="right nowrap">
                    <button className="icon-btn" title="Edit" onClick={() => setEditing(c)}><Pencil size={15} /></button>
                    <button className="icon-btn danger" title="Delete" onClick={() => remove(c)}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>No coupons yet.</Empty>
        )}
      </div>
      {editing && (
        <CouponEditor
          coupon={editing.id ? editing : null}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setCoupons((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list]));
            setEditing(null);
          }}
        />
      )}
    </>
  );
}
