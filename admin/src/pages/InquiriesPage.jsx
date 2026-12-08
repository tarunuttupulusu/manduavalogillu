import React, { useEffect, useState } from 'react';
import { Trash2, Phone, Mail, MessageCircle } from 'lucide-react';
import { api, formatDate } from '../api';
import { PageHeader, Loading, Empty, Badge, SearchBox, useToast } from '../components/ui';

const STATUSES = ['New', 'In Progress', 'Replied', 'Closed'];

export default function InquiriesPage() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');

  useEffect(() => {
    api.inquiries().then((r) => setList(r.inquiries)).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  const update = async (inq, status) => {
    try {
      const r = await api.updateInquiry(inq.id, status);
      setList((l) => l.map((x) => (x.id === inq.id ? r.inquiry : x)));
    } catch (err) { toast(err.message, 'error'); }
  };
  const remove = async (inq) => {
    if (!window.confirm(`Delete the inquiry from ${inq.name}?`)) return;
    try {
      await api.deleteInquiry(inq.id);
      setList((l) => l.filter((x) => x.id !== inq.id));
      toast('Inquiry deleted');
    } catch (err) { toast(err.message, 'error'); }
  };

  if (!list) return <Loading />;
  const t = q.toLowerCase();
  const status = (i) => i.status || 'New';
  const shown = list.filter((i) => (filter === 'All' || status(i) === filter) && (!t || [i.name, i.phone, i.email, i.subject, i.message].some((v) => v && v.toLowerCase().includes(t))));

  return (
    <>
      <PageHeader title="Customer Inquiries" subtitle="Messages sent from the website's contact form." />
      <div className="filters">
        <div className="chip-row">
          {['All', ...STATUSES].map((s) => (
            <button key={s} className={`chip ${filter === s ? 'active' : ''}`} onClick={() => setFilter(s)}>
              {s} <span>{s === 'All' ? list.length : list.filter((i) => status(i) === s).length}</span>
            </button>
          ))}
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="Search messages…" />
      </div>
      <div className="stack">
        {shown.map((i) => (
          <article key={i.id} className="card inquiry">
            <div className="inquiry-head">
              <div>
                <strong>{i.name}</strong> <Badge>{status(i)}</Badge>
                <div className="muted small">{i.subject} · {formatDate(i.createdAt)}</div>
              </div>
              <div className="nowrap">
                <select className="input input-auto" value={status(i)} onChange={(e) => update(i, e.target.value)}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button className="icon-btn danger" title="Delete" onClick={() => remove(i)}><Trash2 size={15} /></button>
              </div>
            </div>
            <p className="inquiry-body">{i.message}</p>
            <div className="inquiry-actions">
              {i.phone && <a className="btn btn-sm" href={`tel:${i.phone}`}><Phone size={14} /> {i.phone}</a>}
              {i.phone && <a className="btn btn-sm" target="_blank" rel="noreferrer" href={`https://wa.me/${String(i.phone).replace(/\D/g, '')}`}><MessageCircle size={14} /> WhatsApp</a>}
              {i.email && <a className="btn btn-sm" href={`mailto:${i.email}?subject=${encodeURIComponent('Re: ' + (i.subject || 'Your inquiry'))}`}><Mail size={14} /> {i.email}</a>}
            </div>
          </article>
        ))}
        {!shown.length && <Empty>No inquiries match.</Empty>}
      </div>
    </>
  );
}
