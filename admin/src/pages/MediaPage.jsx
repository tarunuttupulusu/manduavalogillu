import React, { useEffect, useRef, useState } from 'react';
import { Upload, Copy, Trash2 } from 'lucide-react';
import { api } from '../api';
import { PageHeader, Loading, Empty, SearchBox, useImageUpload, useToast } from '../components/ui';

const kb = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export default function MediaPage() {
  const toast = useToast();
  const [media, setMedia] = useState(null);
  const [q, setQ] = useState('');
  const { upload, uploading } = useImageUpload();
  const fileRef = useRef();

  const load = () => api.media().then((r) => setMedia(r.media)).catch((e) => toast(e.message, 'error'));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onFiles = async (e) => {
    for (const file of e.target.files) await upload(file);
    e.target.value = '';
    load();
  };

  const copy = (url) => {
    navigator.clipboard.writeText(url).then(() => toast('Image path copied'));
  };

  const remove = async (m) => {
    if (!window.confirm(`Delete ${m.name}? Pages still using it will show a broken image.`)) return;
    try {
      await api.deleteImage(m.url);
      toast('Image deleted');
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const list = (media || []).filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageHeader
        title="Media Library"
        subtitle="All images available to the website. Upload new ones here or straight from any image field."
        actions={
          <>
            <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={onFiles} />
            <button className="btn btn-primary" onClick={() => fileRef.current.click()} disabled={uploading}>
              <Upload size={15} /> {uploading ? 'Uploading…' : 'Upload images'}
            </button>
          </>
        }
      />
      <div className="filters"><SearchBox value={q} onChange={setQ} placeholder="Search images…" /></div>
      {!media ? <Loading /> : (
        <div className="media-grid media-grid-lg">
          {list.map((m) => (
            <div key={m.url} className="media-tile static">
              <img src={m.url} alt={m.name} loading="lazy" />
              <span>{m.name}</span>
              <span className="muted small">{kb(m.size)}</span>
              <div className="media-actions">
                <button className="icon-btn" title="Copy path" onClick={() => copy(m.url)}><Copy size={14} /></button>
                {m.url.startsWith('/images/uploads/') && (
                  <button className="icon-btn danger" title="Delete" onClick={() => remove(m)}><Trash2 size={14} /></button>
                )}
              </div>
            </div>
          ))}
          {!list.length && <Empty>No images found.</Empty>}
        </div>
      )}
    </>
  );
}
