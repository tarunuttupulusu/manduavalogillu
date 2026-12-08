import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, XCircle, Send, KeyRound } from 'lucide-react';
import { api, auth } from '../api';
import { PageHeader, Loading, Field, Toggle, useToast } from '../components/ui';

function Section({ title, subtitle, children, onSave, saving }) {
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p className="muted small" style={{ margin: '4px 0 0' }}>{subtitle}</p>}
        </div>
        {onSave && <button className="btn btn-primary btn-sm" onClick={onSave} disabled={saving}><Save size={14} /> {saving ? 'Saving…' : 'Save'}</button>}
      </div>
      {children}
    </section>
  );
}

const INTEGRATIONS = [
  ['mongo', 'MongoDB Atlas database', 'MONGODB_URI', 'Without it, data is saved to server/data/db.json.'],
  ['razorpay', 'Razorpay online payments', 'RAZORPAY_KEY_ID + RAZORPAY_KEY_SECRET', 'Without it, only Cash on Delivery is offered.'],
  ['razorpayWebhook', 'Razorpay webhook', 'RAZORPAY_WEBHOOK_SECRET', 'Confirms payments even if the customer closes the page.'],
  ['email', 'Email (SMTP)', 'SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM', 'Order emails are only printed in the server log until set.'],
  ['whatsapp', 'WhatsApp Cloud API', 'WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID', 'Needs approved message templates in Meta.']
];

export default function SettingsPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  const [testTo, setTestTo] = useState({ email: '', whatsapp: '' });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });

  useEffect(() => {
    api.settings()
      .then((r) => { setData(r); setDraft(r.settings); })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!draft) return <Loading />;

  const set = (section, key) => (v) => setDraft((d) => ({ ...d, [section]: { ...d[section], [key]: v } }));
  const bind = (section, key) => ({ value: draft[section][key] ?? '', onChange: (e) => set(section, key)(e.target.value) });

  const save = async (section) => {
    setSaving(section);
    try {
      const res = await api.saveSettings(section, draft[section]);
      setDraft(res.settings);
      toast('Settings saved');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving('');
    }
  };

  const sendTest = async (channel) => {
    try {
      const res = await api.testNotification(channel, testTo[channel]);
      toast(res.message);
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) return toast('The new passwords do not match', 'error');
    setSaving('password');
    try {
      const res = await api.changePassword(pw.current, pw.next);
      auth.setToken(res.token);
      setPw({ current: '', next: '', confirm: '' });
      toast(res.message);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving('');
    }
  };

  const n = draft.notifications;

  return (
    <>
      <PageHeader title="Settings" subtitle="Business details for invoices, tax, payments, alerts and your password." />
      <div className="two-col">
        <div className="stack">
          <Section title="Business details" subtitle="Printed on every GST invoice." onSave={() => save('business')} saving={saving === 'business'}>
            <Field label="Legal business name"><input className="input" {...bind('business', 'legalName')} /></Field>
            <div className="form-grid-2">
              <Field label="GSTIN" hint="15 characters. Leave empty until you have it."><input className="input" {...bind('business', 'gstin')} onChange={(e) => set('business', 'gstin')(e.target.value.toUpperCase())} /></Field>
              <Field label="Phone"><input className="input" {...bind('business', 'phone')} /></Field>
              <Field label="State" hint="Orders in this state get CGST + SGST; others get IGST."><input className="input" {...bind('business', 'state')} /></Field>
              <Field label="State code" hint="Telangana = 36"><input className="input" {...bind('business', 'stateCode')} /></Field>
            </div>
            <Field label="Email"><input className="input" {...bind('business', 'email')} /></Field>
            <Field label="Registered address"><textarea className="input" rows={3} {...bind('business', 'address')} /></Field>
          </Section>

          <Section title="Tax" subtitle="Website prices include GST. Each product can override this rate." onSave={() => save('tax')} saving={saving === 'tax'}>
            <Field label="Default GST rate %" hint="Ask your accountant — furniture is usually 18%.">
              <input className="input input-narrow" type="number" min="0" max="28" {...bind('tax', 'defaultGstRate')} />
            </Field>
          </Section>

          <Section title="Payments" onSave={() => save('payments')} saving={saving === 'payments'}>
            <div className="toggle-row">
              <Toggle checked={draft.payments.codEnabled} onChange={set('payments', 'codEnabled')} label="Offer Cash on Delivery" />
            </div>
            <Field label="Cash on Delivery label at checkout"><input className="input" {...bind('payments', 'codLabel')} /></Field>
          </Section>
        </div>

        <div className="stack">
          <Section title="Order alerts" subtitle="Who gets told about new orders and updates." onSave={() => save('notifications')} saving={saving === 'notifications'}>
            <div className="form-grid-2">
              <Field label="Your email for alerts"><input className="input" {...bind('notifications', 'ownerEmail')} /></Field>
              <Field label="Your WhatsApp for alerts" hint="Digits with country code, e.g. 9198…"><input className="input" {...bind('notifications', 'ownerWhatsapp')} /></Field>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              <Toggle checked={n.emailOwner} onChange={set('notifications', 'emailOwner')} label="Email me new orders, visits and inquiries" />
              <Toggle checked={n.emailCustomer} onChange={set('notifications', 'emailCustomer')} label="Email customers order confirmations and updates" />
              <Toggle checked={n.whatsappOwner} onChange={set('notifications', 'whatsappOwner')} label="WhatsApp me new orders" />
              <Toggle checked={n.whatsappCustomer} onChange={set('notifications', 'whatsappCustomer')} label="WhatsApp customers order updates" />
            </div>
            <hr className="divider" />
            <p className="small muted">Send a test to check the setup:</p>
            <div className="form-grid-2">
              <Field label="Test email to">
                <div className="input-with-btn">
                  <input className="input" value={testTo.email} onChange={(e) => setTestTo((t) => ({ ...t, email: e.target.value }))} />
                  <button className="btn btn-sm" onClick={() => sendTest('email')}><Send size={13} /> Send</button>
                </div>
              </Field>
              <Field label="Test WhatsApp to">
                <div className="input-with-btn">
                  <input className="input" value={testTo.whatsapp} onChange={(e) => setTestTo((t) => ({ ...t, whatsapp: e.target.value }))} />
                  <button className="btn btn-sm" onClick={() => sendTest('whatsapp')}><Send size={13} /> Send</button>
                </div>
              </Field>
            </div>
          </Section>

          <Section title="Connections" subtitle="Set in server/.env on the server (never here). Restart the server after changing.">
            <ul className="integration-list">
              {INTEGRATIONS.map(([key, label, env, note]) => {
                const on = data.integrations[key];
                return (
                  <li key={key}>
                    {on ? <CheckCircle2 size={17} className="ok" /> : <XCircle size={17} className="off" />}
                    <div>
                      <strong>{label}</strong> — {on ? 'connected' : 'not set up'}
                      <div className="muted small">{on ? '' : `Add ${env}. ${note}`}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Field label="Razorpay webhook URL" hint="In Razorpay Dashboard › Webhooks, add this URL with events payment.captured, order.paid and payment_link.paid.">
              <input className="input" readOnly value={data.webhookUrl} onFocus={(e) => e.target.select()} />
            </Field>
          </Section>

          <Section title="Change password">
            <form onSubmit={changePassword}>
              <Field label="Current password"><input className="input" type="password" autoComplete="current-password" required value={pw.current} onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))} /></Field>
              <div className="form-grid-2">
                <Field label="New password" hint="At least 10 characters"><input className="input" type="password" autoComplete="new-password" minLength={10} required value={pw.next} onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))} /></Field>
                <Field label="Repeat new password"><input className="input" type="password" autoComplete="new-password" required value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} /></Field>
              </div>
              <button className="btn btn-primary" disabled={saving === 'password'}><KeyRound size={15} /> {saving === 'password' ? 'Changing…' : 'Change password'}</button>
              <p className="muted small" style={{ marginTop: 8 }}>Changing it signs out every other device.</p>
            </form>
          </Section>
        </div>
      </div>
    </>
  );
}
