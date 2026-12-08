const express = require('express');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const config = require('../config');
const store = require('../data/store');
const { generateToken, protect, optionalUser, adminOnly, loginLimiter } = require('../middleware/auth');
const { priceOrder, PricingError, last10 } = require('../pricing');
const razorpay = require('../services/razorpay');
const { notify } = require('../services/notify');
const { renderInvoice } = require('../services/invoice');

const router = express.Router();

// Wraps async handlers so thrown errors become JSON responses.
const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    const status = err.status || (err instanceof PricingError ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ message: err.message || 'Server error' });
  }
};

const clean = (v, max = 300) => String(v ?? '').trim().slice(0, max);

// ==========================================
// 1. AUTHENTICATION
// ==========================================

router.post('/auth/register', handle(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Please provide name, email, and password' });
  if (String(password).length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });
  if (store.getUserByEmail(clean(email, 120))) return res.status(400).json({ message: 'An account with this email already exists' });
  const user = store.addUser({
    name: clean(name, 80),
    email: clean(email, 120).toLowerCase(),
    passwordHash: await bcrypt.hash(password, 10),
    phone: clean(phone, 20)
  });
  res.status(201).json({ user, token: generateToken(user), message: 'Account created successfully' });
}));

router.post('/auth/login', loginLimiter, handle(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Please provide email and password' });
  const user = store.getUserByEmail(clean(email, 120));
  if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  const { passwordHash, ...safeUser } = user;
  res.json({ user: safeUser, token: generateToken(safeUser), message: 'Logged in successfully' });
}));

router.get('/auth/me', protect, (req, res) => res.json({ user: req.user }));

router.put('/auth/profile', protect, handle(async (req, res) => {
  const { name, phone, address } = req.body;
  const updatedUser = store.updateUserProfile(req.user.id, { name: clean(name, 80), phone: clean(phone, 20), address: clean(address, 300) });
  res.json({ user: updatedUser, message: 'Profile updated successfully' });
}));

// Change password (customers and admin). Signs out every other session.
router.put('/auth/password', protect, handle(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const record = store.getUserRecord(req.user.id);
  if (!(await bcrypt.compare(String(currentPassword || ''), record.passwordHash))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  if (String(newPassword || '').length < 10) return res.status(400).json({ message: 'New password must be at least 10 characters' });
  store.setPassword(req.user.id, await bcrypt.hash(String(newPassword), 10));
  res.json({ token: generateToken(req.user), message: 'Password changed. Other devices have been signed out.' });
}));

// ==========================================
// 2. PRODUCTS
// ==========================================

// Sample (placeholder) products show only while developing, never on the live site.
const hideSamples = config.isProduction;

router.get('/products', (req, res) => {
  let products = store.getProducts(req.query);
  if (hideSamples) products = products.filter((p) => !p.sample);
  res.json({ count: products.length, products });
});

router.get('/products/:id', (req, res) => {
  const product = store.getProductById(req.params.id);
  if (!product || (hideSamples && product.sample)) return res.status(404).json({ message: 'Product not found' });
  res.json({ product, reviews: store.getProductReviews(product.id) });
});

function productInput(body) {
  const out = { ...body };
  delete out.id;
  delete out.rating;
  delete out.numReviews;
  for (const key of ['price', 'originalPrice', 'stockCount']) {
    if (out[key] === '' || out[key] === null || out[key] === undefined) delete out[key];
    else out[key] = Number(out[key]);
  }
  // Empty GST rate = use the store default (Settings › Tax).
  if ('gstRate' in out) {
    const rate = out.gstRate === '' || out.gstRate === null ? null : Number(out.gstRate);
    if (rate !== null && !(rate >= 0 && rate <= 28)) throw Object.assign(new Error('GST rate must be between 0 and 28'), { status: 400 });
    out.gstRate = rate;
  }
  if ('video' in out) {
    const v = String(out.video || '').trim();
    out.video = /^(https:\/\/|\/images\/uploads\/)[^\s"'<>]+$/i.test(v) ? v.slice(0, 500) : '';
  }
  if ('hsnCode' in out) out.hsnCode = String(out.hsnCode || '').replace(/[^0-9]/g, '').slice(0, 8);
  if ('inStock' in out) out.inStock = !!out.inStock;
  if ('featured' in out) out.featured = !!out.featured;
  return out;
}

router.post('/products', protect, adminOnly, handle(async (req, res) => {
  const data = productInput(req.body);
  if (!data.name || !(data.price > 0) || !data.category) {
    return res.status(400).json({ message: 'Product name, price, and category are required' });
  }
  res.status(201).json({ product: store.addProduct(data), message: 'Product added successfully' });
}));

router.put('/products/:id', protect, adminOnly, handle(async (req, res) => {
  const updated = store.updateProduct(req.params.id, productInput(req.body));
  if (!updated) return res.status(404).json({ message: 'Product not found' });
  res.json({ product: updated, message: 'Product updated successfully' });
}));

router.delete('/products/:id', protect, adminOnly, (req, res) => {
  if (!store.deleteProduct(req.params.id)) return res.status(404).json({ message: 'Product not found' });
  res.json({ message: 'Product deleted successfully' });
});

router.post('/products/:id/reviews', handle(async (req, res) => {
  const { rating, comment, userName, userEmail } = req.body;
  if (!comment || !rating) return res.status(400).json({ message: 'Rating and review comment are required' });
  const result = store.addReview(req.params.id, { rating, comment, userName, userEmail });
  if (!result) return res.status(404).json({ message: 'Product not found' });
  res.status(201).json({ message: 'Review submitted successfully', ...result });
}));

// ==========================================
// 3. CHECKOUT & PAYMENTS
// ==========================================

// What the checkout page can offer.
router.get('/checkout/config', (req, res) => {
  const { payments } = store.getSettings();
  res.json({
    online: razorpay.isConfigured(),
    razorpayKeyId: razorpay.isConfigured() ? config.razorpay.keyId : '',
    cod: !!payments.codEnabled,
    codLabel: payments.codLabel
  });
});

// Price a cart (used for the order summary and the coupon box). Never trusts browser prices.
router.post('/checkout/quote', handle(async (req, res) => {
  const { items, couponCode, customer } = req.body || {};
  const quote = priceOrder(store, { items, couponCode, customer }, { ignoreCouponErrors: true });
  res.json({ quote });
}));

function cleanCustomer(c = {}) {
  return {
    name: clean(c.name, 80),
    email: clean(c.email, 120).toLowerCase(),
    phone: clean(c.phone, 20),
    address: clean(c.address, 300),
    city: clean(c.city, 60),
    state: clean(c.state, 60),
    postalCode: clean(c.postalCode, 10),
    gstin: clean(c.gstin, 15).toUpperCase()
  };
}

// Public view of an order (no internal notes or payment ids).
function publicOrder(o) {
  const {
    adminNotes, userId, payments, stockDeducted, stockRestored, razorpayOrderId, razorpayPaymentId, ...rest
  } = o;
  const freight = o.freight ? { amount: o.freight.amount, status: o.freight.status, note: o.freight.note, linkUrl: o.freight.status === 'Link sent' ? o.freight.linkUrl : undefined } : undefined;
  return { ...rest, freight, refunds: (o.refunds || []).map(({ id, ...r }) => r) };
}

async function razorpayCheckoutFor(order) {
  if (!order.razorpayOrderId) {
    const rzp = await razorpay.createOrder({ amount: order.total, receipt: order.id, notes: { orderId: order.id } });
    store.updateOrder(order, { razorpayOrderId: rzp.id });
  }
  const c = order.customer;
  return {
    keyId: config.razorpay.keyId,
    orderId: order.razorpayOrderId,
    amount: Math.round(order.total * 100),
    currency: 'INR',
    name: store.getSettings().business.legalName,
    description: `Order ${order.id}`,
    prefill: { name: c.name, email: c.email, contact: c.phone }
  };
}

router.post('/orders', optionalUser, handle(async (req, res) => {
  const { items, customer: rawCustomer, couponCode, notes, paymentMethod } = req.body || {};
  const customer = cleanCustomer(rawCustomer);
  if (!customer.name || !customer.phone || !customer.address || !customer.city || !customer.state || !customer.postalCode) {
    return res.status(400).json({ message: 'Please fill in your name, phone and full delivery address.' });
  }
  if (last10(customer.phone).length !== 10) return res.status(400).json({ message: 'Please enter a valid 10-digit mobile number.' });

  const method = paymentMethod === 'cod' ? 'cod' : 'razorpay';
  const settings = store.getSettings();
  if (method === 'cod' && !settings.payments.codEnabled) return res.status(400).json({ message: 'Pay on delivery is not available.' });
  if (method === 'razorpay' && !razorpay.isConfigured()) return res.status(400).json({ message: 'Online payment is not available right now. Please choose another option.' });

  const priced = priceOrder(store, { items, couponCode, customer });
  const order = store.createOrder(priced, { customer, notes: clean(notes, 2000), paymentMethod: method, userId: req.user ? req.user.id : null });

  if (method === 'cod') {
    notify.orderConfirmed(order);
    return res.status(201).json({ order: publicOrder(order), message: 'Order placed successfully' });
  }

  try {
    const checkout = await razorpayCheckoutFor(order);
    res.status(201).json({ order: publicOrder(order), razorpay: checkout });
  } catch (err) {
    store.updateOrderStatus(order.id, { status: 'Cancelled', note: `Could not start payment: ${err.message}` });
    throw Object.assign(new Error('Could not start the online payment. Please try again in a minute.'), { status: 502 });
  }
}));

function accessAllowed(req, order) {
  if (req.user && (req.user.role === 'admin' || req.user.id === order.userId)) return true;
  const key = String(req.query.key || (req.body && req.body.key) || '');
  return key && key === order.accessKey;
}

// Retry payment for an order that is still awaiting payment.
router.post('/orders/:id/pay', optionalUser, handle(async (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order || !accessAllowed(req, order)) return res.status(404).json({ message: 'Order not found' });
  if (order.status !== 'Awaiting Payment') return res.status(400).json({ message: 'This order does not need a payment.' });
  res.json({ razorpay: await razorpayCheckoutFor(order) });
}));

function markOrderPaid(order, paymentId, amount) {
  if (order.status === 'Cancelled' && !order.confirmedAt) {
    // Paid after it was cancelled: keep the payment on record but don't take stock or issue an invoice.
    if ((order.payments || []).some((p) => p.id === paymentId)) return;
    store.updateOrder(order, { razorpayPaymentId: paymentId, paymentStatus: 'Paid', payments: [...(order.payments || []), { id: paymentId, kind: 'order', amount, at: new Date().toISOString() }] });
    store.addOrderHistory(order, '⚠️ Payment received after the order was cancelled — refund it, or change the status to re-open the order');
    return;
  }
  const wasConfirmed = !!order.confirmedAt;
  store.confirmOrder(order, { paymentId, amount, note: 'Payment received online' });
  if (!wasConfirmed) notify.orderConfirmed(order);
}

router.post('/payments/razorpay/verify', handle(async (req, res) => {
  const { orderId, razorpay_order_id: rzpOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body || {};
  const order = store.getOrderById(orderId);
  if (!order || order.razorpayOrderId !== rzpOrderId) return res.status(404).json({ message: 'Order not found' });
  if (!razorpay.verifyCheckoutSignature({ razorpayOrderId: rzpOrderId, razorpayPaymentId: paymentId, signature })) {
    return res.status(400).json({ message: 'Payment could not be verified. If money was taken, it will be confirmed automatically within a few minutes.' });
  }
  markOrderPaid(order, paymentId, order.total);
  res.json({ order: publicOrder(order), message: 'Payment successful' });
}));

function markFreightPaid(order, paymentId, how) {
  if (order.freight.status === 'Paid') return;
  order.freight.status = 'Paid';
  order.freight.paidAt = new Date().toISOString();
  order.freight.paymentId = paymentId || '';
  order.freight.paidVia = how || '';
  if (paymentId) (order.payments = order.payments || []).push({ id: paymentId, kind: 'freight', amount: order.freight.amount, at: order.freight.paidAt });
  store.addOrderHistory(order, `Delivery charge ₹${Number(order.freight.amount).toLocaleString('en-IN')} paid${how ? ` (${how})` : ''}`);
  notify.freightPaid(order);
}

// Razorpay redirects here after the customer pays a delivery-charge payment link.
router.get('/payments/freight-callback', (req, res) => {
  const q = req.query;
  const order = store.findOrderByFreightLinkId(q.razorpay_payment_link_id);
  const ok = order && q.razorpay_payment_link_status === 'paid' && razorpay.verifyPaymentLinkSignature({
    linkId: q.razorpay_payment_link_id,
    referenceId: q.razorpay_payment_link_reference_id,
    status: q.razorpay_payment_link_status,
    paymentId: q.razorpay_payment_id,
    signature: q.razorpay_signature
  });
  if (ok) markFreightPaid(order, q.razorpay_payment_id, 'online');
  const target = order ? `${config.siteUrl}/track-order?order=${encodeURIComponent(order.id)}&key=${order.accessKey}&freight=${ok ? 'paid' : 'failed'}` : config.siteUrl;
  res.redirect(target);
});

// Razorpay webhook: payments confirmed here even if the customer closed the browser.
// Set it up in Razorpay Dashboard › Webhooks with URL <site>/api/payments/razorpay/webhook
// and events: payment.captured, order.paid, payment_link.paid
router.post('/payments/razorpay/webhook', (req, res) => {
  if (!razorpay.verifyWebhookSignature(req.rawBody, req.headers['x-razorpay-signature'])) {
    return res.status(400).json({ message: 'Invalid signature' });
  }
  const { event, payload } = req.body || {};
  try {
    if (event === 'payment.captured' || event === 'order.paid') {
      const payment = payload.payment && payload.payment.entity;
      const order = payment && store.findOrderByRazorpayOrderId(payment.order_id);
      if (order) markOrderPaid(order, payment.id, payment.amount / 100);
    } else if (event === 'payment_link.paid') {
      const link = payload.payment_link && payload.payment_link.entity;
      const payment = payload.payment && payload.payment.entity;
      const order = link && store.findOrderByFreightLinkId(link.id);
      if (order) markFreightPaid(order, payment && payment.id, 'online');
    }
  } catch (err) {
    console.error('Webhook handling failed:', err);
  }
  res.json({ ok: true });
});

// ==========================================
// 4. ORDERS
// ==========================================

router.get('/orders/my-orders', protect, (req, res) => {
  res.json({ orders: store.getOrdersByUser(req.user.id).map(publicOrder) });
});

// Track an order with its number + the phone used at checkout.
router.post('/orders/track', loginLimiter, handle(async (req, res) => {
  const { orderId, phone } = req.body || {};
  const order = store.getOrderById(clean(orderId, 30).toUpperCase());
  if (!order || !last10(phone) || last10(order.customer && order.customer.phone) !== last10(phone)) {
    return res.status(404).json({ message: 'No order found with that order number and phone number.' });
  }
  res.json({ order: publicOrder(order) });
}));

router.get('/orders', protect, adminOnly, (req, res) => {
  res.json({ orders: store.getAllOrders() });
});

router.get('/orders/:id', optionalUser, (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order || !accessAllowed(req, order)) return res.status(404).json({ message: 'Order not found' });
  res.json({ order: req.user && req.user.role === 'admin' ? order : publicOrder(order) });
});

router.get('/orders/:id/invoice', optionalUser, (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order || !accessAllowed(req, order)) return res.status(404).send('Invoice not found');
  if (!order.invoiceNumber) return res.status(400).send('The invoice is created once the order is confirmed.');
  res.type('html').send(renderInvoice(order));
});

router.put('/orders/:id/status', protect, adminOnly, handle(async (req, res) => {
  const { status, paymentStatus, courier, trackingNumber, trackingUrl, adminNotes, note, notifyCustomer } = req.body;
  const result = store.updateOrderStatus(req.params.id, { status, paymentStatus, courier, trackingNumber, trackingUrl, adminNotes, note });
  if (!result) return res.status(404).json({ message: 'Order not found' });
  if (result.statusChanged && notifyCustomer !== false) notify.statusChanged(result.order);
  res.json({ order: result.order, message: 'Order updated' });
}));

// Set the delivery charge quote.
router.put('/orders/:id/freight', protect, adminOnly, handle(async (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (order.freight && order.freight.status === 'Paid') return res.status(400).json({ message: 'The delivery charge is already paid.' });
  const amount = Number(req.body.amount);
  if (!(amount >= 0)) return res.status(400).json({ message: 'Enter a valid amount' });
  order.freight = { ...order.freight, amount, note: clean(req.body.note, 300), status: amount === 0 ? 'Free' : 'Quoted', linkUrl: '', linkId: '' };
  store.addOrderHistory(order, amount === 0 ? 'Free delivery' : `Delivery charge quoted: ₹${amount.toLocaleString('en-IN')}`);
  res.json({ order });
}));

// Create a Razorpay payment link for the quoted delivery charge and send it to the customer.
router.post('/orders/:id/freight-link', protect, adminOnly, handle(async (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  const f = order.freight || {};
  if (!(Number(f.amount) > 0) || !['Quoted', 'Link sent'].includes(f.status)) {
    return res.status(400).json({ message: 'Save a delivery charge first.' });
  }
  const attempt = (f.linkAttempts || 0) + 1;
  const link = await razorpay.createPaymentLink({
    amount: f.amount,
    description: `Delivery charge for order ${order.id}`,
    customer: order.customer,
    referenceId: `${order.id}-F${attempt}`,
    callbackUrl: `${config.siteUrl}/api/payments/freight-callback`,
    notes: { orderId: order.id, kind: 'freight' }
  });
  order.freight = { ...f, status: 'Link sent', linkId: link.id, linkUrl: link.short_url, linkAttempts: attempt, linkSentAt: new Date().toISOString() };
  store.addOrderHistory(order, 'Delivery charge payment link sent to customer');
  notify.freightLink(order);
  res.json({ order, message: 'Payment link sent' });
}));

// Mark the delivery charge paid by cash / UPI to the driver.
router.post('/orders/:id/freight-paid', protect, adminOnly, handle(async (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  if (!(Number(order.freight && order.freight.amount) > 0)) return res.status(400).json({ message: 'Save a delivery charge first.' });
  markFreightPaid(order, '', clean(req.body.method, 40) || 'paid offline');
  res.json({ order });
}));

router.post('/orders/:id/refund', protect, adminOnly, handle(async (req, res) => {
  const order = store.getOrderById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order not found' });
  const paymentId = order.razorpayPaymentId;
  if (!paymentId) return res.status(400).json({ message: 'This order was not paid online, so there is nothing to refund through Razorpay.' });
  const refunded = (order.refunds || []).reduce((s, r) => s + r.amount, 0);
  const max = order.total - refunded;
  const amount = req.body.amount ? Number(req.body.amount) : max;
  if (!(amount > 0) || amount > max) return res.status(400).json({ message: `Refund amount must be between ₹1 and ₹${max.toLocaleString('en-IN')}` });
  const refund = await razorpay.refundPayment(paymentId, amount, { orderId: order.id, reason: clean(req.body.reason, 200) });
  order.refunds = [...(order.refunds || []), { id: refund.id, amount, reason: clean(req.body.reason, 200), at: new Date().toISOString() }];
  order.paymentStatus = amount === max ? 'Refunded' : 'Partially refunded';
  store.addOrderHistory(order, `Refund of ₹${amount.toLocaleString('en-IN')} started`);
  res.json({ order, message: 'Refund started — it reaches the customer in 5–7 working days' });
}));

// ==========================================
// 5. SHOWROOM VISITS & INQUIRIES
// ==========================================

router.post('/appointments', handle(async (req, res) => {
  const { name, email, phone, date, timeSlot, furnitureInterest, notes } = req.body;
  if (!name || !phone || !date) return res.status(400).json({ message: 'Name, phone, and date are required' });
  const appointment = store.createAppointment({
    name: clean(name, 80),
    email: clean(email, 120),
    phone: clean(phone, 20),
    date: clean(date, 20),
    timeSlot: clean(timeSlot, 40) || '11:00 AM - 01:00 PM',
    furnitureInterest: clean(furnitureInterest, 120) || 'General Showroom Visit',
    notes: clean(notes, 1000)
  });
  notify.newLead('appointment', appointment);
  res.status(201).json({ appointment, message: 'Showroom consultation booked! Our Moinabad team will confirm shortly.' });
}));

router.get('/appointments', protect, adminOnly, (req, res) => res.json({ appointments: store.getAllAppointments() }));

router.put('/appointments/:id/status', protect, adminOnly, (req, res) => {
  const apt = store.updateAppointmentStatus(req.params.id, req.body.status);
  if (!apt) return res.status(404).json({ message: 'Appointment not found' });
  res.json({ appointment: apt, message: 'Appointment status updated' });
});

router.delete('/appointments/:id', protect, adminOnly, (req, res) => {
  if (!store.deleteAppointment(req.params.id)) return res.status(404).json({ message: 'Appointment not found' });
  res.json({ message: 'Appointment deleted' });
});

router.post('/inquiries', handle(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;
  if (!name || !phone || !message) return res.status(400).json({ message: 'Name, phone, and message are required' });
  const inquiry = store.createInquiry({
    name: clean(name, 80),
    email: clean(email, 120),
    phone: clean(phone, 20),
    subject: clean(subject, 120) || 'General Inquiry',
    message: clean(message, 3000)
  });
  notify.newLead('inquiry', inquiry);
  res.status(201).json({ inquiry, message: 'Thank you! Your inquiry has been received. We will respond promptly.' });
}));

router.get('/inquiries', protect, adminOnly, (req, res) => res.json({ inquiries: store.getAllInquiries() }));

router.put('/inquiries/:id/status', protect, adminOnly, (req, res) => {
  const inquiry = store.updateInquiryStatus(req.params.id, req.body.status);
  if (!inquiry) return res.status(404).json({ message: 'Inquiry not found' });
  res.json({ inquiry, message: 'Inquiry updated' });
});

router.delete('/inquiries/:id', protect, adminOnly, (req, res) => {
  if (!store.deleteInquiry(req.params.id)) return res.status(404).json({ message: 'Inquiry not found' });
  res.json({ message: 'Inquiry deleted' });
});

// ==========================================
// 6. ADMIN: DASHBOARD, CUSTOMERS, REVIEWS, COUPONS, SETTINGS
// ==========================================

router.get('/admin/stats', protect, adminOnly, (req, res) => res.json({ stats: store.getAdminStats() }));
router.get('/admin/customers', protect, adminOnly, (req, res) => res.json({ customers: store.getAllUsers() }));
router.get('/admin/reviews', protect, adminOnly, (req, res) => res.json({ reviews: store.getAllReviews() }));

router.delete('/admin/reviews/:id', protect, adminOnly, (req, res) => {
  if (!store.deleteReview(req.params.id)) return res.status(404).json({ message: 'Review not found' });
  res.json({ message: 'Review deleted' });
});

router.get('/admin/coupons', protect, adminOnly, (req, res) => res.json({ coupons: store.getCoupons() }));

router.post('/admin/coupons', protect, adminOnly, handle(async (req, res) => {
  try {
    res.status(201).json({ coupon: store.saveCoupon(req.body) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}));

router.put('/admin/coupons/:id', protect, adminOnly, handle(async (req, res) => {
  try {
    const coupon = store.saveCoupon(req.body, req.params.id);
    if (!coupon) return res.status(404).json({ message: 'Coupon not found' });
    res.json({ coupon });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
}));

router.delete('/admin/coupons/:id', protect, adminOnly, (req, res) => {
  if (!store.deleteCoupon(req.params.id)) return res.status(404).json({ message: 'Coupon not found' });
  res.json({ message: 'Coupon deleted' });
});

router.get('/admin/settings', protect, adminOnly, (req, res) => {
  res.json({
    settings: store.getSettings(),
    integrations: config.integrations,
    siteUrl: config.siteUrl,
    webhookUrl: `${config.siteUrl}/api/payments/razorpay/webhook`
  });
});

router.put('/admin/settings/:section', protect, adminOnly, handle(async (req, res) => {
  const value = req.body && req.body.value;
  if (req.params.section === 'tax') {
    const rate = Number(value && value.defaultGstRate);
    if (!(rate >= 0 && rate <= 28)) return res.status(400).json({ message: 'GST rate must be between 0 and 28' });
    value.defaultGstRate = rate;
  }
  if (req.params.section === 'business' && value && value.gstin && !/^[0-9]{2}[A-Z0-9]{13}$/.test(String(value.gstin).toUpperCase())) {
    return res.status(400).json({ message: 'GSTIN should be 15 characters, e.g. 36ABCDE1234F1Z5' });
  }
  const settings = store.updateSettings(req.params.section, value);
  if (!settings) return res.status(404).json({ message: 'Unknown settings section' });
  res.json({ settings, message: 'Settings saved' });
}));

router.post('/admin/test-notification', protect, adminOnly, handle(async (req, res) => {
  const { channel, to } = req.body || {};
  if (!to) return res.status(400).json({ message: 'Enter where to send the test' });
  try {
    await notify.test(channel === 'whatsapp' ? 'whatsapp' : 'email', to);
  } catch (err) {
    // Not set up / rejected by the provider: show the reason in the CMS instead of a server error.
    return res.status(400).json({ message: err.message || 'Could not send the test' });
  }
  res.json({ message: 'Test sent — check your inbox / WhatsApp' });
}));

// ==========================================
// 7. WEBSITE CONTENT (CMS)
// ==========================================

router.get('/content', (req, res) => res.json({ content: store.getContent() }));

router.put('/content/:section', protect, adminOnly, (req, res) => {
  const value = req.body && req.body.value;
  if (value === undefined || value === null || typeof value !== 'object') {
    return res.status(400).json({ message: 'Section value must be an object' });
  }
  const section = store.updateContentSection(req.params.section, value);
  if (!section) return res.status(404).json({ message: 'Unknown content section' });
  res.json({ section, message: 'Content saved' });
});

router.delete('/content/:section', protect, adminOnly, (req, res) => {
  const section = store.resetContentSection(req.params.section);
  if (!section) return res.status(404).json({ message: 'Unknown content section' });
  res.json({ section, message: 'Section restored to default' });
});

// ==========================================
// 8. MEDIA LIBRARY (Admin only)
// ==========================================

const IMAGES_DIR = path.join(__dirname, '../../client/public/images');
const UPLOADS_DIR = path.join(IMAGES_DIR, 'uploads');
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|avif)$/i;

router.get('/media', protect, adminOnly, (req, res) => {
  const list = [];
  const walk = (dir, urlPrefix) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(path.join(dir, entry.name), `${urlPrefix}/${entry.name}`);
      else if (IMAGE_EXT.test(entry.name) || entry.name.endsWith('.svg')) {
        const stat = fs.statSync(path.join(dir, entry.name));
        list.push({ url: `${urlPrefix}/${entry.name}`, name: entry.name, size: stat.size, modifiedAt: stat.mtime });
      }
    }
  };
  walk(IMAGES_DIR, '/images');
  list.sort((a, b) => new Date(b.modifiedAt) - new Date(a.modifiedAt));
  res.json({ media: list });
});

// POST /api/media  { filename, dataUrl }  (base64 image upload; SVG is refused because it can carry scripts)
router.post('/media', protect, adminOnly, handle(async (req, res) => {
  // shortcut: uploads are saved to disk, which Vercel does not allow; add cloud storage (e.g. Cloudinary) to upload there.
  if (process.env.VERCEL) return res.status(400).json({ message: 'Image upload is not available on this hosting yet. Paste an image link in the product form instead.' });
  const { filename, dataUrl } = req.body || {};
  const match = /^data:image\/(png|jpe?g|webp|gif|avif);base64,(.+)$/.exec(dataUrl || '');
  if (!match) return res.status(400).json({ message: 'Please upload a PNG, JPG, WEBP, GIF or AVIF image' });
  const ext = match[1].replace('jpeg', 'jpg');
  const base = String(filename || 'image').replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 50) || 'image';
  const name = `${base}-${Date.now()}.${ext}`;
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOADS_DIR, name), Buffer.from(match[2], 'base64'));
  res.status(201).json({ url: `/images/uploads/${name}`, message: 'Image uploaded' });
}));

router.delete('/media', protect, adminOnly, (req, res) => {
  const url = String(req.query.url || '');
  if (!url.startsWith('/images/uploads/')) return res.status(400).json({ message: 'Only uploaded images can be deleted' });
  const file = path.join(UPLOADS_DIR, path.basename(url));
  if (!fs.existsSync(file)) return res.status(404).json({ message: 'Image not found' });
  fs.unlinkSync(file);
  res.json({ message: 'Image deleted' });
});

module.exports = router;
