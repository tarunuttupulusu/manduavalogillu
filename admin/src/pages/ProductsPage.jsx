import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X, ExternalLink } from 'lucide-react';
import { api, formatINR, SITE_URL } from '../api';
import { PageHeader, Loading, Empty, SearchBox, Field, Toggle, ImageField, Modal, useToast } from '../components/ui';

const MATERIAL_GROUPS = ['wood', 'brass', 'kansa', 'clay', 'stone', 'textile', 'cane'];

const BLANK = {
  name: '', type: '', category: '', collection: '', price: '', originalPrice: '', image: '', images: [],
  shortDesc: '', description: '', badge: '', sku: '', material: '', materialGroup: 'wood', finish: '',
  dimensions: '', weight: '', stockCount: 1, inStock: true, featured: false, gstRate: '', hsnCode: ''
};

function ProductEditor({ product, categories, onClose, onSaved }) {
  const toast = useToast();
  const [p, setP] = useState(() => ({ ...BLANK, ...product, images: product?.images || [] }));
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setP((x) => ({ ...x, [k]: v }));
  const bind = (k) => ({ value: p[k] ?? '', onChange: (e) => set(k, e.target.value) });

  const save = async () => {
    if (!p.name.trim() || !p.category.trim() || !p.price) {
      toast('Name, category and price are required', 'error');
      return;
    }
    setSaving(true);
    const payload = {
      ...p,
      price: Number(p.price),
      originalPrice: p.originalPrice ? Number(p.originalPrice) : undefined,
      stockCount: Number(p.stockCount) || 0,
      images: p.images.length ? p.images : p.image ? [p.image] : []
    };
    try {
      const res = product?.id ? await api.updateProduct(product.id, payload) : await api.createProduct(payload);
      toast(product?.id ? 'Product saved' : 'Product added');
      onSaved(res.product);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={product?.id ? `Edit · ${product.name}` : 'Add product'}
      onClose={onClose}
      wide
      footer={
        <>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save product'}</button>
        </>
      }
    >
      <div className="form-grid-2">
        <Field label="Product name *"><input className="input" {...bind('name')} /></Field>
        <Field label="Type"><input className="input" {...bind('type')} placeholder="e.g. Showcase Almirah" /></Field>
        <Field label="Category *" hint="Used in shop filters, e.g. almirah, mirrors, sofas">
          <input className="input" list="cat-list" {...bind('category')} />
          <datalist id="cat-list">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Collection"><input className="input" {...bind('collection')} placeholder="e.g. manduva, haveli, farmhouse" /></Field>
        <Field label="Price (₹) *"><input className="input" type="number" min="0" {...bind('price')} /></Field>
        <Field label="Original price (₹)" hint="Shown struck-through when higher than price"><input className="input" type="number" min="0" {...bind('originalPrice')} /></Field>
        <Field label="Badge"><input className="input" {...bind('badge')} placeholder="e.g. Rare Heirloom" /></Field>
        <Field label="SKU"><input className="input" {...bind('sku')} /></Field>
      </div>

      <Field label="Main image"><ImageField value={p.image} onChange={(v) => set('image', v)} /></Field>
      <Field label="Gallery images">
        <div className="stack-sm">
          {p.images.map((img, i) => (
            <div key={i} className="row-with-remove">
              <ImageField compact value={img} onChange={(v) => set('images', p.images.map((x, j) => (j === i ? v : x)))} />
              <button type="button" className="icon-btn" onClick={() => set('images', p.images.filter((_, j) => j !== i))}><X size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-sm" onClick={() => set('images', [...p.images, ''])}><Plus size={14} /> Add gallery image</button>
        </div>
      </Field>

      <Field label="Short description"><input className="input" {...bind('shortDesc')} /></Field>
      <Field label="Full description"><textarea className="input" rows={4} {...bind('description')} /></Field>

      <div className="form-grid-2">
        <Field label="Material"><input className="input" {...bind('material')} /></Field>
        <Field label="Material group" hint="Used by the Materials menu">
          <select className="input" {...bind('materialGroup')}>
            {MATERIAL_GROUPS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </Field>
        <Field label="Finish"><input className="input" {...bind('finish')} /></Field>
        <Field label="Dimensions"><input className="input" {...bind('dimensions')} /></Field>
        <Field label="Weight"><input className="input" {...bind('weight')} /></Field>
        <Field label="Stock count" hint="Goes down automatically when an order is paid"><input className="input" type="number" min="0" {...bind('stockCount')} /></Field>
        <Field label="GST rate %" hint="Leave empty to use the default rate in Settings"><input className="input" type="number" min="0" max="28" {...bind('gstRate')} placeholder="Default" /></Field>
        <Field label="HSN code" hint="Printed on the GST invoice, e.g. 9403"><input className="input" {...bind('hsnCode')} /></Field>
        <Field label="Reel video URL (optional)" hint="An .mp4 link. Plays in the home page Watch & Buy reels; the photo is used if empty."><input className="input" {...bind('video')} placeholder="https://…/video.mp4" /></Field>
      </div>
      <div className="toggle-row">
        <Toggle checked={p.inStock} onChange={(v) => set('inStock', v)} label="In stock" />
        <Toggle checked={p.featured} onChange={(v) => set('featured', v)} label="Featured on home page" />
      </div>
    </Modal>
  );
}

export default function ProductsPage() {
  const toast = useToast();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [editing, setEditing] = useState(null); // null | {} (new) | product

  useEffect(() => {
    api.products().then((r) => setProducts(r.products)).catch((e) => setError(e.message));
  }, []);

  const categories = useMemo(() => [...new Set((products || []).map((p) => p.category).filter(Boolean))].sort(), [products]);

  const filtered = (products || []).filter((p) => {
    if (cat !== 'all' && p.category !== cat) return false;
    const t = q.trim().toLowerCase();
    return !t || [p.name, p.sku, p.type, p.material].some((v) => v && v.toLowerCase().includes(t));
  });

  const quickUpdate = async (p, patch) => {
    try {
      const res = await api.updateProduct(p.id, patch);
      setProducts((list) => list.map((x) => (x.id === p.id ? res.product : x)));
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete “${p.name}”? This cannot be undone.`)) return;
    try {
      await api.deleteProduct(p.id);
      setProducts((list) => list.filter((x) => x.id !== p.id));
      toast('Product deleted');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!products) return <Loading />;

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products in your catalogue`}
        actions={<button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={15} /> Add product</button>}
      />
      <div className="filters">
        <select className="input input-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <SearchBox value={q} onChange={setQ} placeholder="Search name, SKU, material…" />
      </div>
      <div className="card no-pad">
        {filtered.length ? (
          <table className="table">
            <thead>
              <tr><th></th><th>Product</th><th>Category</th><th className="right">Price</th><th>Stock</th><th>In stock</th><th>Featured</th><th></th></tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.id}>
                  <td className="thumb-cell">{p.image && <img src={p.image} alt="" className="thumb" />}</td>
                  <td><strong>{p.name}</strong><div className="muted small">{p.sku || p.id}</div></td>
                  <td>{p.category}</td>
                  <td className="right">{formatINR(p.price)}</td>
                  <td>{p.stockCount ?? '—'}</td>
                  <td><Toggle checked={p.inStock} onChange={(v) => quickUpdate(p, { inStock: v })} /></td>
                  <td><Toggle checked={p.featured} onChange={(v) => quickUpdate(p, { featured: v })} /></td>
                  <td className="right nowrap">
                    <a className="icon-btn" title="View on website" href={`${SITE_URL.replace(/\/$/, '')}/product/${p.slug || p.id}`} target="_blank" rel="noreferrer"><ExternalLink size={15} /></a>
                    <button className="icon-btn" title="Edit" onClick={() => setEditing(p)}><Pencil size={15} /></button>
                    <button className="icon-btn danger" title="Delete" onClick={() => remove(p)}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>No products match.</Empty>
        )}
      </div>
      {editing && (
        <ProductEditor
          product={editing.id ? editing : null}
          categories={categories}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setProducts((list) => (list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list]));
            setEditing(null);
          }}
        />
      )}
    </>
  );
}
