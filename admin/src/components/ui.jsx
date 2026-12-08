import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { X, Upload, ImageIcon, Check, AlertCircle, Search, Loader2 } from 'lucide-react';
import { api, readFileAsDataUrl } from '../api';

/* ---------- Toasts ---------- */
const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toast-stack">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            {t.type === 'error' ? <AlertCircle size={16} /> : <Check size={16} />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ---------- Layout bits ---------- */
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading">
      <Loader2 size={18} className="spin" /> {label}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="empty">{children}</div>;
}

export function SearchBox({ value, onChange, placeholder = 'Search…' }) {
  return (
    <label className="search-box">
      <Search size={15} />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

const STATUS_TONES = {
  Placed: 'blue', Processing: 'amber', Dispatched: 'violet', Delivered: 'green', Cancelled: 'red',
  Paid: 'green', Pending: 'amber', Refunded: 'red', Failed: 'red', 'Partially refunded': 'amber', 'Awaiting Payment': 'amber',
  'To be quoted': 'amber', Quoted: 'blue', 'Link sent': 'violet', Free: 'green', Active: 'green', Inactive: 'gray',
  Confirmed: 'blue', Completed: 'green',
  New: 'blue', 'In Progress': 'amber', Replied: 'green', Closed: 'gray',
  admin: 'violet', customer: 'gray'
};

export function Badge({ children }) {
  return <span className={`badge badge-${STATUS_TONES[children] || 'gray'}`}>{children}</span>;
}

export function Modal({ title, onClose, children, footer, wide }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Form fields ---------- */
export function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="toggle-track"><span className="toggle-thumb" /></span>
      {label && <span>{label}</span>}
    </label>
  );
}

/* ---------- Images ---------- */
export function useImageUpload() {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);
  const upload = async (file) => {
    if (!file) return null;
    if (file.size > 10 * 1024 * 1024) {
      toast('Image is larger than 10 MB', 'error');
      return null;
    }
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await api.uploadImage(file.name, dataUrl);
      toast('Image uploaded');
      return res.url;
    } catch (err) {
      toast(err.message, 'error');
      return null;
    } finally {
      setUploading(false);
    }
  };
  return { upload, uploading };
}

export function MediaPicker({ onPick, onClose }) {
  const [media, setMedia] = useState(null);
  const [q, setQ] = useState('');
  const { upload, uploading } = useImageUpload();
  const fileRef = useRef();

  useEffect(() => {
    api.media().then((r) => setMedia(r.media)).catch(() => setMedia([]));
  }, []);

  const onFile = async (e) => {
    const url = await upload(e.target.files[0]);
    e.target.value = '';
    if (url) onPick(url);
  };

  const list = (media || []).filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <Modal
      title="Choose an image"
      onClose={onClose}
      wide
      footer={
        <>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          <button className="btn" onClick={() => fileRef.current.click()} disabled={uploading}>
            <Upload size={15} /> {uploading ? 'Uploading…' : 'Upload new image'}
          </button>
        </>
      }
    >
      <div style={{ marginBottom: 14 }}>
        <SearchBox value={q} onChange={setQ} placeholder="Search images…" />
      </div>
      {!media ? (
        <Loading />
      ) : (
        <div className="media-grid">
          {list.map((m) => (
            <button key={m.url} className="media-tile" onClick={() => onPick(m.url)} title={m.url}>
              <img src={m.url} alt={m.name} loading="lazy" />
              <span>{m.name}</span>
            </button>
          ))}
          {!list.length && <Empty>No images found.</Empty>}
        </div>
      )}
    </Modal>
  );
}

export function ImageField({ value, onChange, compact }) {
  const [picking, setPicking] = useState(false);
  return (
    <div className={`image-field ${compact ? 'image-field-compact' : ''}`}>
      <div className="image-preview">
        {value ? <img src={value} alt="" /> : <ImageIcon size={22} />}
      </div>
      <div className="image-field-controls">
        <input className="input" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="/images/…" />
        <button type="button" className="btn btn-sm" onClick={() => setPicking(true)}>
          <ImageIcon size={14} /> Choose / upload
        </button>
      </div>
      {picking && (
        <MediaPicker
          onClose={() => setPicking(false)}
          onPick={(url) => {
            onChange(url);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}
