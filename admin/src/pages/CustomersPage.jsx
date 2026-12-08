import React, { useEffect, useState } from 'react';
import { api, formatINR, formatDate } from '../api';
import { PageHeader, Loading, Empty, Badge, SearchBox, useToast } from '../components/ui';

export default function CustomersPage() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    api.customers().then((r) => setList(r.customers)).catch((e) => toast(e.message, 'error'));
  }, [toast]);

  if (!list) return <Loading />;
  const t = q.toLowerCase();
  const shown = list.filter((c) => !t || [c.name, c.email, c.phone].some((v) => v && v.toLowerCase().includes(t)));

  return (
    <>
      <PageHeader title="Customers" subtitle={`${list.length} registered accounts`} />
      <div className="filters"><SearchBox value={q} onChange={setQ} placeholder="Search name, email, phone…" /></div>
      <div className="card no-pad">
        {shown.length ? (
          <table className="table">
            <thead><tr><th>Name</th><th>Contact</th><th>Role</th><th>Orders</th><th className="right">Total spent</th><th>Joined</th></tr></thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.email}<div className="muted small">{c.phone}</div></td>
                  <td><Badge>{c.role}</Badge></td>
                  <td>{c.orderCount}</td>
                  <td className="right">{formatINR(c.totalSpent)}</td>
                  <td className="small">{formatDate(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <Empty>No customers match.</Empty>}
      </div>
    </>
  );
}
