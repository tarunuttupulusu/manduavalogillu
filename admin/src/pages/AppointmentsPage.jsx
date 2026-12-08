import React, { useEffect, useState } from 'react';
import { Trash2, Phone, MessageCircle } from 'lucide-react';
import { api, formatDate } from '../api';
import { PageHeader, Loading, Empty, SearchBox, useToast } from '../components/ui';

const STATUSES = ['Pending', 'Confirmed', 'Completed', 'Cancelled'];

export default function AppointmentsPage() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');

  useEffect(() => {
    api.appointments().then((r) => setList(r.appointments)).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  const update = async (a, status) => {
    try {
      const r = await api.updateAppointment(a.id, status);
      setList((l) => l.map((x) => (x.id === a.id ? r.appointment : x)));
      toast(`Visit marked ${status}`);
    } catch (err) { toast(err.message, 'error'); }
  };
  const remove = async (a) => {
    if (!window.confirm(`Delete the visit booked by ${a.name}?`)) return;
    try {
      await api.deleteAppointment(a.id);
      setList((l) => l.filter((x) => x.id !== a.id));
      toast('Visit deleted');
    } catch (err) { toast(err.message, 'error'); }
  };

  if (!list) return <Loading />;
  const t = q.toLowerCase();
  const shown = list.filter((a) => (filter === 'All' || a.status === filter) && (!t || [a.name, a.phone, a.email, a.furnitureInterest].some((v) => v && v.toLowerCase().includes(t))));

  return (
    <>
      <PageHeader title="Showroom Visits" subtitle="Visit bookings made from the website's “Visit Showroom” form." />
      <div className="filters">
        <div className="chip-row">
          {['All', ...STATUSES].map((s) => (
            <button key={s} className={`chip ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {s} <span>{s === 'All' ? list.length : list.filter((a) => a.status === s).length}</span>
            </button>
          ))}
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, phone, interest…" />
      </div>
      <div className="card no-pad">
        {shown.length ? (
          <table className="table">
            <thead><tr><th>Visitor</th><th>Visit date</th><th>Interested in</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {shown.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.name}</strong>
                    <div className="muted small">{a.phone}{a.email ? ` · ${a.email}` : ''}</div>
                  </td>
                  <td>{a.date}<div className="muted small">{a.timeSlot}</div></td>
                  <td>{a.furnitureInterest}{a.notes && <div className="muted small">“{a.notes}”</div>}</td>
                  <td>
                    <select className="input input-auto" value={a.status} onChange={(e) => update(a, e.target.value)}>
                      {STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="right nowrap">
                    <a className="icon-btn" title="Call" href={`tel:${a.phone}`}><Phone size={15} /></a>
                    <a className="icon-btn" title="WhatsApp" target="_blank" rel="noreferrer" href={`https://wa.me/${String(a.phone).replace(/\D/g, '')}`}><MessageCircle size={15} /></a>
                    <button className="icon-btn danger" title="Delete" onClick={() => remove(a)}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No visits match.</Empty>}
      </div>
      <p className="muted small" style={{ marginTop: 10 }}>Booked {list.length ? formatDate(list[0].createdAt) : '—'} most recently.</p>
    </>
  );
}
