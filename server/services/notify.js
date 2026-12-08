// Email (SMTP via nodemailer) and WhatsApp (Meta Cloud API) alerts.
// When a channel is not configured, the message is logged to the console instead.
// Alerts never block or fail an order: errors are logged only.
const nodemailer = require('nodemailer');
const config = require('../config');
const store = require('../data/store');

let transporter = null;
function mailer() {
  if (!config.integrations.email) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: { user: config.smtp.user, pass: config.smtp.pass }
    });
  }
  return transporter;
}

const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const trackUrl = (order) => `${config.siteUrl}/track-order?order=${encodeURIComponent(order.id)}&key=${order.accessKey}`;
const invoiceUrl = (order) => `${config.siteUrl}/api/orders/${encodeURIComponent(order.id)}/invoice?key=${order.accessKey}`;

function layout(title, bodyHtml) {
  const { business } = store.getSettings();
  return `<!doctype html><html><body style="margin:0;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#2b2219">
  <div style="max-width:600px;margin:0 auto;padding:24px">
    <div style="background:#241b14;color:#f3dcc0;padding:18px 24px;border-radius:10px 10px 0 0;font-size:18px;font-weight:bold">${esc(business.legalName)}</div>
    <div style="background:#fff;padding:24px;border-radius:0 0 10px 10px;line-height:1.55">
      <h2 style="margin:0 0 14px;font-size:20px">${esc(title)}</h2>
      ${bodyHtml}
      <p style="margin-top:28px;color:#7d7064;font-size:12px">${esc(business.address)}<br>${esc(business.phone)} · ${esc(business.email)}</p>
    </div>
  </div></body></html>`;
}

function itemsTable(order) {
  const rows = order.items
    .map((i) => `<tr><td style="padding:6px 0">${esc(i.name)} × ${i.quantity}</td><td style="text-align:right">${inr(i.price * i.quantity)}</td></tr>`)
    .join('');
  return `<table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
    ${order.discount ? `<tr><td style="padding:6px 0">Discount${order.coupon ? ` (${esc(order.coupon.code)})` : ''}</td><td style="text-align:right">− ${inr(order.discount)}</td></tr>` : ''}
    <tr><td style="padding:8px 0;border-top:1px solid #e7e0d6;font-weight:bold">Total paid / payable</td><td style="text-align:right;border-top:1px solid #e7e0d6;font-weight:bold">${inr(order.total)}</td></tr>
    <tr><td colspan="2" style="color:#7d7064;font-size:12px">Prices include GST. Delivery charges will be shared separately.</td></tr></table>`;
}

const button = (href, label) =>
  `<p style="margin:20px 0"><a href="${href}" style="background:#8f6c4a;color:#fff;padding:11px 20px;border-radius:8px;text-decoration:none;font-weight:bold">${esc(label)}</a></p>`;

async function sendEmail(to, subject, html) {
  if (!to) return;
  const t = mailer();
  if (!t) {
    console.log(`✉️  [email not configured] to=${to} subject="${subject}"`);
    return;
  }
  try {
    await t.sendMail({ from: config.smtp.from || config.smtp.user, to, subject, html });
  } catch (err) {
    console.error(`Email to ${to} failed:`, err.message);
  }
}

// WhatsApp business messages must use Meta-approved templates. `params` fill {{1}}, {{2}}, ...
async function sendWhatsApp(phone, template, params) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return;
  const to = digits.length === 10 ? '91' + digits : digits;
  if (!config.integrations.whatsapp) {
    console.log(`💬  [whatsapp not configured] to=${to} template=${template} params=${JSON.stringify(params)}`);
    return;
  }
  try {
    const res = await fetch(`https://graph.facebook.com/v21.0/${config.whatsapp.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.whatsapp.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'template',
        template: {
          name: template,
          language: { code: template === 'hello_world' ? 'en_US' : config.whatsapp.language },
          components: params.length ? [{ type: 'body', parameters: params.map((p) => ({ type: 'text', text: String(p) })) }] : undefined
        }
      })
    });
    if (!res.ok) console.error(`WhatsApp to ${to} failed:`, await res.text());
  } catch (err) {
    console.error(`WhatsApp to ${to} failed:`, err.message);
  }
}

function prefs() {
  return store.getSettings().notifications;
}

const run = (fn) => {
  Promise.resolve()
    .then(fn)
    .catch((err) => console.error('Notification error:', err.message));
};

const notify = {
  orderConfirmed(order) {
    run(async () => {
      const p = prefs();
      const c = order.customer || {};
      const t = config.whatsapp.templates;
      if (p.emailCustomer && c.email) {
        await sendEmail(
          c.email,
          `Order ${order.id} confirmed — ${store.getSettings().business.legalName}`,
          layout(`Thank you, ${c.name}!`, `<p>We have received your order <b>${esc(order.id)}</b>${order.paymentStatus === 'Paid' ? ' and your payment' : ''}.</p>
            ${itemsTable(order)}
            <p>Our team will contact you with the delivery charge for your location. You can follow your order any time:</p>
            ${button(trackUrl(order), 'Track your order')}
            ${order.invoiceNumber ? `<p><a href="${invoiceUrl(order)}">Download GST invoice ${esc(order.invoiceNumber)}</a></p>` : ''}`)
        );
      }
      if (p.whatsappCustomer && c.phone) await sendWhatsApp(c.phone, t.orderConfirmed, [c.name, order.id, inr(order.total), trackUrl(order)]);
      if (p.emailOwner && p.ownerEmail) {
        await sendEmail(
          p.ownerEmail,
          `🛒 New order ${order.id} — ${inr(order.total)} (${order.paymentStatus === 'Paid' ? 'paid online' : order.paymentMethod})`,
          layout(`New order ${order.id}`, `<p><b>${esc(c.name)}</b> · ${esc(c.phone)} · ${esc(c.email)}<br>${esc([c.address, c.city, c.state, c.postalCode].filter(Boolean).join(', '))}</p>
            ${itemsTable(order)}${order.notes ? `<p><b>Note:</b> ${esc(order.notes)}</p>` : ''}
            <p>Next step: quote the delivery charge in the CMS and send the payment link.</p>`)
        );
      }
      if (p.whatsappOwner && p.ownerWhatsapp) await sendWhatsApp(p.ownerWhatsapp, t.ownerNewOrder, [order.id, c.name, inr(order.total)]);
    });
  },

  freightLink(order) {
    run(async () => {
      const p = prefs();
      const c = order.customer || {};
      const f = order.freight;
      if (p.emailCustomer && c.email) {
        await sendEmail(
          c.email,
          `Delivery charge for order ${order.id}`,
          layout('Your delivery charge is ready', `<p>Hi ${esc(c.name)}, the delivery charge for order <b>${esc(order.id)}</b> to ${esc(c.city || 'your address')} is <b>${inr(f.amount)}</b>.</p>
            ${f.note ? `<p>${esc(f.note)}</p>` : ''}${button(f.linkUrl, `Pay ${inr(f.amount)} securely`)}`)
        );
      }
      if (p.whatsappCustomer && c.phone) await sendWhatsApp(c.phone, config.whatsapp.templates.freightLink, [c.name, order.id, inr(f.amount), f.linkUrl]);
    });
  },

  freightPaid(order) {
    run(async () => {
      const p = prefs();
      if (p.emailOwner && p.ownerEmail) {
        await sendEmail(p.ownerEmail, `✅ Delivery charge paid for ${order.id}`, layout(`Delivery charge paid`, `<p>${esc(order.customer.name)} paid ${inr(order.freight.amount)} delivery for order <b>${esc(order.id)}</b>. It is ready to dispatch.</p>`));
      }
    });
  },

  statusChanged(order) {
    if (!['Dispatched', 'Delivered', 'Cancelled'].includes(order.status)) return;
    run(async () => {
      const p = prefs();
      const c = order.customer || {};
      const tracking = order.trackingNumber
        ? `<p>Courier: <b>${esc(order.courier || '—')}</b><br>Tracking number: <b>${esc(order.trackingNumber)}</b></p>${order.trackingUrl ? button(order.trackingUrl, 'Track shipment') : ''}`
        : '';
      const messages = {
        Dispatched: ['Your order is on its way', `<p>Good news, ${esc(c.name)}! Order <b>${esc(order.id)}</b> has been dispatched.</p>${tracking}`],
        Delivered: ['Your order has been delivered', `<p>Order <b>${esc(order.id)}</b> has been delivered. We hope it brings warmth to your home for generations. We would love a review!</p>`],
        Cancelled: ['Your order was cancelled', `<p>Order <b>${esc(order.id)}</b> has been cancelled. If you paid online, any refund will reach your original payment method in 5–7 working days.</p>`]
      };
      const [title, body] = messages[order.status];
      if (p.emailCustomer && c.email) {
        await sendEmail(c.email, `${title} — ${order.id}`, layout(title, body + button(trackUrl(order), 'View order')));
      }
      if (order.status === 'Dispatched' && p.whatsappCustomer && c.phone) {
        await sendWhatsApp(c.phone, config.whatsapp.templates.orderDispatched, [c.name, order.id, order.courier || '—', order.trackingNumber || '—']);
      }
    });
  },

  newLead(kind, lead) {
    run(async () => {
      const p = prefs();
      if (!(p.emailOwner && p.ownerEmail)) return;
      const title = kind === 'appointment' ? 'New showroom visit booking' : 'New website inquiry';
      const details = kind === 'appointment'
        ? `<p><b>${esc(lead.name)}</b> · ${esc(lead.phone)} · ${esc(lead.email)}<br>Visit: ${esc(lead.date)} ${esc(lead.timeSlot)}<br>Interest: ${esc(lead.furnitureInterest)}</p>${lead.notes ? `<p>${esc(lead.notes)}</p>` : ''}`
        : `<p><b>${esc(lead.name)}</b> · ${esc(lead.phone)} · ${esc(lead.email)}<br>Subject: ${esc(lead.subject)}</p><p>${esc(lead.message)}</p>`;
      await sendEmail(p.ownerEmail, title, layout(title, details));
    });
  },

  async test(channel, to) {
    if (channel === 'email') {
      if (!config.integrations.email) throw new Error('Email is not set up — add SMTP_* settings to server/.env');
      await mailer().sendMail({ from: config.smtp.from || config.smtp.user, to, subject: 'Test email from your CMS', html: layout('It works!', '<p>Email alerts are set up correctly.</p>') });
    } else {
      if (!config.integrations.whatsapp) throw new Error('WhatsApp is not set up — add WHATSAPP_* settings to server/.env');
      await sendWhatsApp(to, 'hello_world', []);
    }
  }
};

module.exports = { notify, trackUrl, invoiceUrl };
