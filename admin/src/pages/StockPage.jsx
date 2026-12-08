import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { api, formatINR } from '../api';
import { PageHeader, Loading, Empty, SearchBox, useToast } from '../components/ui';

// Stock management: see what is low or sold out and change counts in one click.
export default function StockPage() {
  const toast = useToast();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all'); // all | low | out

  useEffect(() => {
    api.products().then((r) => setProducts(r.products)).catch((e) => setError(e.message));
  }, []);

  const count = (p) => (typeof p.stockCount === 'number' ? p.stockCount : 0);
  const isOut = (p) => !p.inStock || count(p) === 0;

  const setCount = async (p, n) => {
    const stockCount = Math.max(0, n);
    try {
      const res = await api.updateProduct(p.id, { stockCount, inStock: stockCount > 0 });
      setProducts((list) => list.map((x) => (x.id === p.id ? res.product : x)));
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!products) return <Loading />;

  const out = products.filter(isOut);
  const low = products.filter((p) => !isOut(p) && count(p) <= 1);
  const pieces = products.reduce((s, p) => s + count(p), 0);
  const value = products.reduce((s, p) => s + count(p) * (Number(p.price) || 0), 0);

  const list = (show === 'out' ? out : show === 'low' ? low : products).filter((p) => {
    const t = q.trim().toLowerCase();
    return !t || [p.name, p.sku, p.category].some((v) => v && v.toLowerCase().includes(t));
  });

  return (
    <>
      <PageHeader title="Stock" subtitle="Stock goes down automatically when an order is confirmed and back up if it is cancelled." />
      <div className="stat-grid">
        <div className="stat-card"><div className="stat-label">Pieces in stock</div><div className="stat-value">{pieces}</div></div>
        <div className="stat-card"><div className="stat-label">Stock value</div><div className="stat-value">{formatINR(value)}</div></div>
        <button type="button" className="stat-card" style={{ font: "inherit", textAlign: "left", cursor: "pointer" }} onClick={() => setShow('low')}><div className="stat-label">Last piece left</div><div className="stat-value">{low.length}</div></button>
        <button type="button" className="stat-card" style={{ font: "inherit", textAlign: "left", cursor: "pointer" }} onClick={() => setShow('out')}><div className="stat-label">Sold out</div><div className="stat-value">{out.length}</div></button>
      </div>
      <div className="filters">
        <select className="input input-auto" value={show} onChange={(e) => setShow(e.target.value)}>
          <option value="all">All products ({products.length})</option>
          <option value="low">Last piece left ({low.length})</option>
          <option value="out">Sold out ({out.length})</option>
        </select>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, SKU, category…" />
      </div>
      <div className="card no-pad">
        {list.length ? (
          <table className="table">
            <thead><tr><th></th><th>Product</th><th>Category</th><th className="right">Price</th><th>Status</th><th>Stock</th></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="thumb-cell">{p.image && <img src={p.image} alt="" className="thumb" />}</td>
                  <td><strong>{p.name}</strong><div className="muted small">{p.sku || p.id}</div></td>
                  <td>{p.category}</td>
                  <td className="right">{formatINR(p.price)}</td>
                  <td>{isOut(p) ? <span className="badge badge-red">Sold out</span> : count(p) <= 1 ? <span className="badge badge-amber">Last piece</span> : <span className="badge badge-green">In stock</span>}</td>
                  <td className="nowrap">
                    <button className="icon-btn" title="One less" onClick={() => setCount(p, count(p) - 1)} disabled={count(p) === 0}><Minus size={14} /></button>
                    <input
                      className="input input-auto"
                      style={{ width: 64, textAlign: 'center', margin: '0 6px' }}
                      type="number"
                      min="0"
                      defaultValue={count(p)}
                      key={count(p)}
                      onBlur={(e) => Number(e.target.value) !== count(p) && setCount(p, Number(e.target.value) || 0)}
                      aria-label={`Stock for ${p.name}`}
                    />
                    <button className="icon-btn" title="One more" onClick={() => setCount(p, count(p) + 1)}><Plus size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>Nothing here.</Empty>
        )}
      </div>
    </>
  );
}
