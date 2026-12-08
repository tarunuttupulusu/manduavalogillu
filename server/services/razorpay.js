// Minimal Razorpay REST client (no SDK needed). Docs: https://razorpay.com/docs/api/
const crypto = require('crypto');
const config = require('../config');

const API = 'https://api.razorpay.com/v1';

function isConfigured() {
  return config.integrations.razorpay;
}

async function call(method, endpoint, body) {
  if (!isConfigured()) throw Object.assign(new Error('Razorpay is not set up yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to server/.env.'), { status: 400 });
  const auth = Buffer.from(`${config.razorpay.keyId}:${config.razorpay.keySecret}`).toString('base64');
  const res = await fetch(API + endpoint, {
    method,
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data.error && data.error.description) || `Razorpay error (${res.status})`;
    throw new Error(msg);
  }
  return data;
}

const toPaise = (rupees) => Math.round(Number(rupees) * 100);

function createOrder({ amount, receipt, notes }) {
  return call('POST', '/orders', { amount: toPaise(amount), currency: 'INR', receipt, notes });
}

function fetchOrderPayments(rzpOrderId) {
  return call('GET', `/orders/${rzpOrderId}/payments`);
}

function createPaymentLink({ amount, description, customer, referenceId, callbackUrl, notes }) {
  return call('POST', '/payment_links', {
    amount: toPaise(amount),
    currency: 'INR',
    description,
    reference_id: referenceId,
    customer: {
      name: customer.name,
      email: customer.email || undefined,
      contact: customer.phone ? '+91' + String(customer.phone).replace(/\D/g, '').slice(-10) : undefined
    },
    notify: { sms: true, email: !!customer.email },
    reminder_enable: true,
    callback_url: callbackUrl,
    callback_method: 'get',
    notes
  });
}

function refundPayment(paymentId, amount, notes) {
  return call('POST', `/payments/${paymentId}/refund`, { amount: amount ? toPaise(amount) : undefined, notes });
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Signature sent back by Razorpay Checkout after a successful payment.
function verifyCheckoutSignature({ razorpayOrderId, razorpayPaymentId, signature }) {
  if (!config.razorpay.keySecret) return false;
  const expected = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');
  return safeEqual(expected, signature);
}

// Signature on the redirect after a payment-link payment.
function verifyPaymentLinkSignature({ linkId, referenceId, status, paymentId, signature }) {
  if (!config.razorpay.keySecret) return false;
  const expected = crypto
    .createHmac('sha256', config.razorpay.keySecret)
    .update(`${linkId}|${referenceId}|${status}|${paymentId}`)
    .digest('hex');
  return safeEqual(expected, signature);
}

function verifyWebhookSignature(rawBody, signature) {
  if (!config.razorpay.webhookSecret || !rawBody) return false;
  const expected = crypto.createHmac('sha256', config.razorpay.webhookSecret).update(rawBody).digest('hex');
  return safeEqual(expected, signature);
}

module.exports = {
  isConfigured,
  createOrder,
  fetchOrderPayments,
  createPaymentLink,
  refundPayment,
  verifyCheckoutSignature,
  verifyPaymentLinkSignature,
  verifyWebhookSignature
};
