import React, { useEffect, useState } from 'react';
import { Save, RotateCcw, ExternalLink, Plus, Trash2, ChevronUp, ChevronDown, ChevronRight } from 'lucide-react';
import { api, SITE_URL } from '../api';
import { CONTENT_SECTIONS } from '../contentSchema';
import { PageHeader, Loading, Field, Toggle, ImageField, useToast } from '../components/ui';

const clone = (v) => JSON.parse(JSON.stringify(v));

function move(list, i, dir) {
  const next = [...list];
  const j = i + dir;
  if (j < 0 || j >= next.length) return next;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function ListControls({ i, len, onMove, onRemove }) {
  return (
    <div className="list-controls">
      <button type="button" className="icon-btn" disabled={i === 0} onClick={() => onMove(i, -1)} title="Move up"><ChevronUp size={15} /></button>
      <button type="button" className="icon-btn" disabled={i === len - 1} onClick={() => onMove(i, 1)} title="Move down"><ChevronDown size={15} /></button>
      <button type="button" className="icon-btn danger" onClick={() => onRemove(i)} title="Remove"><Trash2 size={15} /></button>
    </div>
  );
}

function StringsEditor({ value = [], onChange, multiline }) {
  return (
    <div className="stack-sm">
      {value.map((text, i) => (
        <div key={i} className="row-with-remove">
          {multiline ? (
            <textarea className="input" rows={3} value={text} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          ) : (
            <input className="input" value={text} onChange={(e) => onChange(value.map((x, j) => (j === i ? e.target.value : x)))} />
          )}
          <ListControls i={i} len={value.length} onMove={(a, d) => onChange(move(value, a, d))} onRemove={(a) => onChange(value.filter((_, j) => j !== a))} />
        </div>
      ))}
      <button type="button" className="btn btn-sm" onClick={() => onChange([...value, ''])}><Plus size={14} /> Add</button>
    </div>
  );
}

function ItemsEditor({ field, value = [], onChange }) {
  const [open, setOpen] = useState(null);
  const blank = () => Object.fromEntries(field.fields.map((f) => [f.key, f.type === 'number' ? 5 : (f.type === 'items' || f.type === 'strings') ? [] : '']));
  return (
    <div className="items-editor">
      {value.map((item, i) => (
        <div key={i} className={`item-card ${open === i ? 'open' : ''}`}>
          <div className="item-card-head">
            <button type="button" className="item-toggle" onClick={() => setOpen(open === i ? null : i)}>
              <ChevronRight size={15} className="chev" />
              {item.image && <img src={item.image} alt="" className="thumb-xs" />}
              <span>{item[field.itemTitle] || `Item ${i + 1}`}</span>
            </button>
            <ListControls
              i={i}
              len={value.length}
              onMove={(a, d) => { onChange(move(value, a, d)); setOpen(null); }}
              onRemove={(a) => { if (window.confirm('Remove this item?')) { onChange(value.filter((_, j) => j !== a)); setOpen(null); } }}
            />
          </div>
          {open === i && (
            <div className="item-card-body">
              {field.fields.map((f) => (
                <FieldEditor key={f.key} field={f} value={item[f.key]} onChange={(v) => onChange(value.map((x, j) => (j === i ? { ...x, [f.key]: v } : x)))} />
              ))}
            </div>
          )}
        </div>
      ))}
      <button type="button" className="btn btn-sm" onClick={() => { onChange([...value, blank()]); setOpen(value.length); }}>
        <Plus size={14} /> Add {field.label.toLowerCase().replace(/s$/, '')}
      </button>
    </div>
  );
}

function FieldEditor({ field, value, onChange }) {
  let control;
  switch (field.type) {
    case 'textarea':
      control = <textarea className="input" rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
      break;
    case 'number':
      control = <input className="input input-narrow" type="number" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))} />;
      break;
    case 'toggle':
      return <div className="field"><Toggle checked={value} onChange={onChange} label={field.label} /></div>;
    case 'image':
      control = <ImageField value={value} onChange={onChange} />;
      break;
    case 'strings':
      return <Field label={field.label} hint={field.hint}><StringsEditor value={value} onChange={onChange} multiline={field.multiline} /></Field>;
    case 'items':
      return <div className="field"><span className="field-label">{field.label}</span><ItemsEditor field={field} value={value} onChange={onChange} /></div>;
    default:
      control = <input className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
  }
  return <Field label={field.label} hint={field.hint}>{control}</Field>;
}

function SectionEditor({ section, initial, onSaved }) {
  const toast = useToast();
  const [draft, setDraft] = useState(() => clone(initial));
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);

  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const updateGroupField = (group, key, v) => {
    setDraft((d) => {
      const next = clone(d);
      if (group.path) next[group.path] = { ...next[group.path], [key]: v };
      else next[key] = v;
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await api.saveContent(section.id, draft);
      onSaved(res.section);
      toast('Saved — the website is updated');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    if (!window.confirm(`Restore “${section.label}” to the original default text? Your edits to this section will be lost.`)) return;
    try {
      const res = await api.resetContent(section.id);
      onSaved(res.section);
      setDraft(clone(res.section));
      toast('Restored to default');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title={section.label}
        subtitle={section.description}
        actions={
          <>
            <a className="btn" href={`${SITE_URL.replace(/\/$/, '')}${section.preview}`} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Preview</a>
            <button className="btn" onClick={reset}><RotateCcw size={15} /> Restore default</button>
            <button className="btn btn-primary" onClick={save} disabled={!dirty || saving}><Save size={15} /> {saving ? 'Saving…' : 'Save'}</button>
          </>
        }
      />
      {dirty && (
        <div className="unsaved-bar">
          You have unsaved changes.
          <button className="btn btn-sm" onClick={() => setDraft(clone(initial))}>Discard</button>
          <button className="btn btn-sm btn-primary" onClick={save} disabled={saving}>Save now</button>
        </div>
      )}
      <div className="stack">
        {section.groups.map((group) => {
          const source = group.path ? draft[group.path] || {} : draft;
          return (
            <section key={group.label} className="card">
              <div className="card-head"><h2>{group.label}</h2></div>
              {group.fields.map((f) => (
                <FieldEditor key={f.key} field={f} value={source[f.key]} onChange={(v) => updateGroupField(group, f.key, v)} />
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}

export default function ContentPage({ param }) {
  const [content, setContent] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.content().then((r) => setContent(r.content)).catch((e) => setError(e.message));
  }, []);

  const section = CONTENT_SECTIONS.find((s) => s.id === param) || CONTENT_SECTIONS[0];

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!content) return <Loading />;

  return (
    <div className="content-layout">
      <nav className="content-nav card">
        <span className="nav-group-label">Pages & sections</span>
        {CONTENT_SECTIONS.map((s) => (
          <a key={s.id} href={`#/content/${s.id}`} className={`content-nav-item ${s.id === section.id ? 'active' : ''}`}>
            {s.label}
          </a>
        ))}
      </nav>
      <div className="content-main">
        <SectionEditor
          key={section.id}
          section={section}
          initial={content[section.id]}
          onSaved={(value) => setContent((c) => ({ ...c, [section.id]: value }))}
        />
      </div>
    </div>
  );
}
