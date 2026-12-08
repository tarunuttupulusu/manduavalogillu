const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const config = require('../config');
const { JsonFilePersistence, MongoPersistence } = require('./persistence');
const {
  initialProducts,
  initialUsers,
  initialOrders,
  initialAppointments,
  initialInquiries
} = require('./initialData');
const defaultContent = require('../../shared/defaultContent.json');

const DB_FILE = path.join(__dirname, 'db.json');
const LIST_KEYS = ['products', 'users', 'orders', 'appointments', 'inquiries', 'reviews', 'coupons'];

const DEFAULT_SETTINGS = {
  business: {
    legalName: 'Manduva Logillu Furnitures',
    gstin: '',
    address: '1st Floor, Opp. Gurukul, Moinabad, Chevella Road, Hyderabad, Telangana 500075',
    state: 'Telangana',
    stateCode: '36',
    phone: '+91 8602067751',
    email: 'care@manduvalogillu.com'
  },
  tax: { defaultGstRate: 18 },
  payments: { codEnabled: true, codLabel: 'Pay on Delivery / Showroom Inspection' },
  notifications: {
    ownerEmail: '',
    ownerWhatsapp: '',
    emailOwner: true,
    emailCustomer: true,
    whatsappOwner: false,
    whatsappCustomer: false
  }
};

const DEFAULT_COUPONS = [
  {
    id: 'cpn-hellomanduva',
    code: 'HELLOMANDUVA',
    description: 'Flat 10% off your first order',
    type: 'percent',
    value: 10,
    minOrder: 0,
    maxDiscount: 0,
    startsAt: '',
    endsAt: '',
    usageLimit: 0,
    usedCount: 0,
    firstOrderOnly: true,
    active: true,
    createdAt: new Date().toISOString()
  }
];

// Deep-merge saved values over defaults so newly added default fields always exist.
// Arrays are replaced as a whole (the saved list wins).
function mergeDefaults(defaults, saved) {
  if (Array.isArray(defaults)) return Array.isArray(saved) ? saved : defaults;
  if (defaults && typeof defaults === 'object') {
    const out = { ...defaults };
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
      for (const key of Object.keys(saved)) {
        out[key] = key in defaults ? mergeDefaults(defaults[key], saved[key]) : saved[key];
      }
    }
    return out;
  }
  return saved === undefined ? defaults : saved;
}

const last10 = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);
const now = () => new Date().toISOString();

function financialYear(date = new Date()) {
  const y = date.getFullYear();
  const start = date.getMonth() >= 3 ? y : y - 1; // April – March
  return `${start}-${String(start + 1).slice(-2)}`;
}

function seedData() {
  return {
    products: [...initialProducts],
    // Demo accounts (shared demo password) are only created for local development.
    users: config.isProduction ? [] : [...initialUsers],
    orders: config.isProduction ? [] : [...initialOrders],
    appointments: config.isProduction ? [] : [...initialAppointments],
    inquiries: config.isProduction ? [] : [...initialInquiries],
    reviews: [],
    coupons: []
  };
}

class DataStore {
  constructor() {
    this.data = seedData();
    this.persistence = null;
  }

  async init() {
    if (process.env.VERCEL && !config.mongoUri) {
      throw new Error('Set MONGODB_URI in the Vercel project settings: Vercel cannot save data to db.json.');
    }
    this.loadedAt = Date.now();
    if (config.mongoUri) {
      this.persistence = new MongoPersistence(config.mongoUri, LIST_KEYS);
    } else {
      this.persistence = new JsonFilePersistence(DB_FILE);
    }

    let loaded = null;
    try {
      loaded = await this.persistence.load();
    } catch (err) {
      console.error(config.mongoUri ? 'Could not connect to MongoDB:' : 'Could not read server/data/db.json (fix or restore it; it was not overwritten):', err.message);
      // Starting on seed data would save over the real data, so stop instead.
      throw err;
    }

    if (!loaded && config.mongoUri) {
      // First start on MongoDB: copy the existing db.json across (one-time migration).
      const file = new JsonFilePersistence(DB_FILE);
      loaded = await file.load().catch(() => null);
      if (loaded) console.log('MongoDB is empty — importing data from server/data/db.json');
    }

    this.data = { ...seedData(), ...(loaded || {}) };
    for (const key of LIST_KEYS) if (!Array.isArray(this.data[key])) this.data[key] = [];
    if (!this.data.products.length) this.data.products = [...initialProducts];
    if (!this.data.content) this.data.content = {};
    if (!this.data.counters) this.data.counters = {};
    if (!this.data.settings) this.data.settings = {};
    if (!this.data.coupons.length && !this.data.couponsSeeded) {
      this.data.coupons = DEFAULT_COUPONS.map((c) => ({ ...c }));
      this.data.couponsSeeded = true;
    }

    await this.ensureAdminFromEnv();
    this.save();
    await this.persistence.flush();
    console.log(`📦  Data storage: ${this.persistence.name}`);
  }

  // Creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD in .env if it does not exist yet.
  async ensureAdminFromEnv() {
    const { email, password, name } = config.admin;
    if (!email) {
      if (config.isProduction && !this.data.users.some((u) => u.role === 'admin')) {
        console.warn('⚠️  No admin account exists. Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env.');
      }
      return;
    }
    const existing = this.getUserByEmail(email);
    if (existing) {
      if (existing.role !== 'admin') existing.role = 'admin';
      return;
    }
    if (!password || password.length < 8) {
      console.warn('⚠️  ADMIN_PASSWORD must be at least 8 characters — admin account not created.');
      return;
    }
    this.data.users.push({
      id: 'usr-' + crypto.randomBytes(6).toString('hex'),
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'admin',
      createdAt: now()
    });
    console.log(`👤  Admin account created for ${email}`);
  }

  save() {
    if (this.persistence) this.persistence.persist(this.data);
  }

  // On Vercel several short-lived copies of the API run at once, so re-read MongoDB
  // before each request to see orders and changes made by the other copies.
  // shortcut: two copies writing in the same second can still clash (e.g. order numbers); move the API to one always-on server if order volume grows.
  async refresh() {
    if (!process.env.VERCEL || !config.mongoUri) return;
    if (Date.now() - (this.loadedAt || 0) < 1000) return;
    await this.persistence.flush();
    const fresh = await this.persistence.load();
    if (fresh) {
      this.data = { ...this.data, ...fresh };
      for (const key of LIST_KEYS) if (!Array.isArray(this.data[key])) this.data[key] = [];
    }
    this.loadedAt = Date.now();
  }

  nextCounter(key, start = 1) {
    const current = Number(this.data.counters[key]) || start - 1;
    this.data.counters[key] = current + 1;
    return current + 1;
  }

  // --- Products ---
  getProducts({ category, search, minPrice, maxPrice, sort, featured, material, collection } = {}) {
    let list = [...this.data.products];

    if (category && category !== 'all') {
      list = list.filter(p => p.category && p.category.toLowerCase() === category.toLowerCase());
    }

    if (material && material !== 'all') {
      const mat = material.toLowerCase();
      list = list.filter(p => {
        const pMat = (p.material || '').toLowerCase();
        const pGroup = (p.materialGroup || '').toLowerCase();
        if (pGroup && (pGroup === mat || pGroup.includes(mat))) return true;
        if (mat === 'brass' || mat.includes('brass') || mat.includes('metal')) {
          return pMat.includes('brass') || pMat.includes('metal') || pMat.includes('iron') || pGroup === 'brass';
        }
        if (mat === 'kansa' || mat.includes('kansa') || mat.includes('bronze')) {
          return pMat.includes('kansa') || pMat.includes('bronze') || pMat.includes('bell metal') || pGroup === 'kansa';
        }
        if (mat === 'clay' || mat.includes('ceramic') || mat.includes('clay') || mat.includes('terracotta')) {
          return pMat.includes('clay') || pMat.includes('terracotta') || pMat.includes('ceramic') || pGroup === 'clay';
        }
        if (mat === 'stone' || mat.includes('marble') || mat.includes('stone') || mat.includes('granite')) {
          return pMat.includes('stone') || pMat.includes('marble') || pMat.includes('granite') || pGroup === 'stone';
        }
        if (mat === 'wood' || mat.includes('teak') || mat.includes('timber') || mat.includes('wood')) {
          return pMat.includes('wood') || pMat.includes('teak') || pMat.includes('timber') || pMat.includes('sheesham') || pGroup === 'wood';
        }
        if (mat === 'textile' || mat.includes('fabric') || mat.includes('textile') || mat.includes('cotton') || mat.includes('wool')) {
          return pMat.includes('fabric') || pMat.includes('textile') || pMat.includes('linen') || pMat.includes('cotton') || pMat.includes('wool') || pGroup === 'textile';
        }
        if (mat === 'cane' || mat.includes('rattan') || mat.includes('cane')) {
          return pMat.includes('cane') || pMat.includes('rattan') || pGroup === 'cane';
        }
        return pMat.includes(mat);
      });
    }

    if (collection && collection !== 'all') {
      const col = collection.toLowerCase();
      list = list.filter(p => {
        const pCol = (p.collection || '').toLowerCase();
        const pDesc = (p.description || '').toLowerCase();
        const pName = (p.name || '').toLowerCase();
        return pCol.includes(col) || pDesc.includes(col) || pName.includes(col);
      });
    }

    if (featured === 'true' || featured === true) {
      list = list.filter(p => p.featured);
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(p =>
        (p.name && p.name.toLowerCase().includes(q)) ||
        (p.type && p.type.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.material && p.material.toLowerCase().includes(q)) ||
        (p.finish && p.finish.toLowerCase().includes(q))
      );
    }

    if (minPrice) {
      list = list.filter(p => p.price >= Number(minPrice));
    }
    if (maxPrice) {
      list = list.filter(p => p.price <= Number(maxPrice));
    }

    if (sort === 'price-low') {
      list.sort((a, b) => a.price - b.price);
    } else if (sort === 'price-high') {
      list.sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      // default: newest or featured
    }

    // Sample listings (placeholders, not for sale) always come after real pieces.
    list.sort((a, b) => (a.sample ? 1 : 0) - (b.sample ? 1 : 0));
    return list;
  }


  getProductById(id) {
    return this.data.products.find(p => p.id === id || p.slug === id);
  }

  addProduct(productData) {
    const id = 'prod-' + Date.now();
    const slug = productData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const newProduct = {
      id,
      slug,
      rating: 5.0,
      numReviews: 0,
      inStock: true,
      ...productData
    };
    this.data.products.unshift(newProduct);
    this.save();
    return newProduct;
  }

  updateProduct(id, updates) {
    const index = this.data.products.findIndex(p => p.id === id);
    if (index === -1) return null;
    const { id: _id, ...rest } = updates;
    this.data.products[index] = { ...this.data.products[index], ...rest };
    this.save();
    return this.data.products[index];
  }

  deleteProduct(id) {
    const index = this.data.products.findIndex(p => p.id === id);
    if (index === -1) return false;
    this.data.products.splice(index, 1);
    this.save();
    return true;
  }

  // --- Reviews ---
  addReview(productId, reviewData) {
    const product = this.getProductById(productId);
    if (!product) return null;

    const newReview = {
      id: 'rev-' + Date.now(),
      productId: product.id,
      rating: Math.min(5, Math.max(1, Number(reviewData.rating) || 5)),
      userName: String(reviewData.userName || 'Anonymous Visitor').slice(0, 80),
      userEmail: reviewData.userEmail || '',
      comment: String(reviewData.comment).slice(0, 2000),
      createdAt: now()
    };

    this.data.reviews.push(newReview);
    const productReviews = this.data.reviews.filter(r => r.productId === product.id);
    const avg = productReviews.reduce((sum, r) => sum + r.rating, 0) / productReviews.length;
    product.rating = Number(avg.toFixed(1));
    product.numReviews = productReviews.length;

    this.save();
    return { review: newReview, productRating: product.rating, numReviews: product.numReviews };
  }

  getProductReviews(productId) {
    const product = this.getProductById(productId);
    if (!product) return [];
    return this.data.reviews.filter(r => r.productId === product.id).map(({ userEmail, ...r }) => r);
  }

  getAllReviews() {
    return this.data.reviews.map(r => {
      const p = this.data.products.find(x => x.id === r.productId);
      return { ...r, productName: p ? p.name : 'Deleted product' };
    });
  }

  deleteReview(id) {
    const review = this.data.reviews.find(r => r.id === id);
    if (!review) return false;
    this.data.reviews = this.data.reviews.filter(r => r.id !== id);
    const product = this.data.products.find(p => p.id === review.productId);
    if (product) {
      const rest = this.data.reviews.filter(r => r.productId === product.id);
      product.numReviews = rest.length;
      if (rest.length) product.rating = Number((rest.reduce((s, r) => s + r.rating, 0) / rest.length).toFixed(1));
    }
    this.save();
    return true;
  }

  // --- Users ---
  getUserByEmail(email) {
    return this.data.users.find(u => u.email.toLowerCase() === String(email).toLowerCase());
  }

  getUserRecord(id) {
    return this.data.users.find(u => u.id === id) || null;
  }

  getUserById(id) {
    const user = this.getUserRecord(id);
    if (!user) return null;
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  addUser(userData) {
    const newUser = {
      id: 'usr-' + Date.now(),
      createdAt: now(),
      ...userData,
      role: 'customer'
    };
    this.data.users.push(newUser);
    this.save();
    const { passwordHash, ...safeUser } = newUser;
    return safeUser;
  }

  updateUserProfile(id, updates) {
    const user = this.getUserRecord(id);
    if (!user) return null;
    if (updates.name) user.name = updates.name;
    if (updates.phone) user.phone = updates.phone;
    if (updates.address) user.address = updates.address;
    if (updates.passwordHash) user.passwordHash = updates.passwordHash;
    this.save();
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }

  setPassword(id, passwordHash) {
    const user = this.getUserRecord(id);
    if (!user) return false;
    user.passwordHash = passwordHash;
    user.passwordChangedAt = now();
    this.save();
    return true;
  }

  getAllUsers() {
    return this.data.users.map(({ passwordHash, ...u }) => {
      const orders = this.data.orders.filter(o => o.confirmedAt !== undefined || o.status !== 'Awaiting Payment').filter(o =>
        o.userId === u.id || (o.customer && o.customer.email && u.email && o.customer.email.toLowerCase() === u.email.toLowerCase())
      );
      return { ...u, orderCount: orders.length, totalSpent: orders.reduce((s, o) => s + (o.total || 0), 0) };
    });
  }

  // --- Orders ---
  nextOrderNumber() {
    if (!this.data.counters.order) {
      const max = this.data.orders.reduce((m, o) => Math.max(m, Number(String(o.id).replace(/\D/g, '')) || 0), 1000);
      this.data.counters.order = max;
    }
    return this.nextCounter('order');
  }

  /**
   * @param priced result of pricing.priceOrder
   * @param {{customer, notes, paymentMethod: 'razorpay'|'cod', userId}} meta
   */
  createOrder(priced, { customer, notes, paymentMethod, userId }) {
    const id = `ML-ORD-${this.nextOrderNumber()}`;
    const online = paymentMethod === 'razorpay';
    const order = {
      id,
      accessKey: crypto.randomBytes(12).toString('hex'),
      userId: userId || 'guest',
      customer,
      items: priced.items,
      subtotal: priced.subtotal,
      discount: priced.discount,
      coupon: priced.coupon,
      shippingFee: 0,
      taxableValue: priced.taxableValue,
      gst: priced.gst,
      total: priced.total,
      paymentMethod: online ? 'Online (Razorpay)' : this.getSettings().payments.codLabel,
      paymentMode: online ? 'razorpay' : 'cod',
      paymentStatus: 'Pending',
      status: online ? 'Awaiting Payment' : 'Placed',
      freight: { status: 'To be quoted', amount: 0 },
      payments: [],
      refunds: [],
      notes: String(notes || '').slice(0, 2000),
      statusHistory: [{ status: online ? 'Awaiting Payment' : 'Placed', at: now(), note: online ? 'Waiting for online payment' : 'Order placed (pay on delivery)' }],
      createdAt: now()
    };
    this.data.orders.unshift(order);
    if (!online) this.confirmOrder(order, { note: 'Order confirmed' });
    this.save();
    return order;
  }

  // Runs once per order, when it is paid online or placed as pay-on-delivery:
  // reserves stock, counts the coupon use and gives the order an invoice number.
  confirmOrder(order, { paymentId, amount, note } = {}) {
    if (paymentId) {
      if (!order.payments.some((p) => p.id === paymentId)) {
        order.payments.push({ id: paymentId, kind: 'order', amount: amount || order.total, at: now() });
      }
      order.paymentStatus = 'Paid';
      order.razorpayPaymentId = paymentId;
    }
    if (order.confirmedAt) {
      this.save();
      return order;
    }
    order.confirmedAt = now();
    if (order.status === 'Awaiting Payment') {
      order.status = 'Placed';
      order.statusHistory.push({ status: 'Placed', at: now(), note: note || 'Payment received' });
    }

    const shortages = [];
    for (const item of order.items) {
      const product = this.data.products.find((p) => p.id === item.productId);
      if (!product || typeof product.stockCount !== 'number') continue;
      if (product.stockCount < item.quantity) shortages.push(product.name);
      product.stockCount = Math.max(0, product.stockCount - item.quantity);
      if (product.stockCount === 0) product.inStock = false;
    }
    order.stockDeducted = true;
    if (shortages.length) {
      order.statusHistory.push({ status: order.status, at: now(), note: `⚠️ Stock ran out for: ${shortages.join(', ')} — check before dispatch` });
    }

    if (order.coupon) {
      const coupon = this.data.coupons.find((c) => c.id === order.coupon.id);
      if (coupon) coupon.usedCount = (coupon.usedCount || 0) + 1;
    }

    const fy = financialYear();
    const seq = this.nextCounter(`invoice-${fy}`);
    order.invoiceNumber = `ML/${fy}/${String(seq).padStart(4, '0')}`;
    order.invoiceDate = now();
    this.save();
    return order;
  }

  restoreStock(order) {
    if (!order.stockDeducted || order.stockRestored) return;
    for (const item of order.items) {
      const product = this.data.products.find((p) => p.id === item.productId);
      if (!product || typeof product.stockCount !== 'number') continue;
      product.stockCount += item.quantity;
      if (product.stockCount > 0) product.inStock = true;
    }
    order.stockRestored = true;
  }

  hasConfirmedOrder({ phone, email }) {
    return this.data.orders.some((o) => {
      if (!o.confirmedAt || o.status === 'Cancelled') return false;
      const c = o.customer || {};
      return (phone && last10(c.phone) === phone) || (email && String(c.email || '').toLowerCase() === email);
    });
  }

  getOrdersByUser(userId) {
    return this.data.orders.filter(o => o.userId === userId);
  }

  getOrderById(id) {
    return this.data.orders.find(o => o.id === id);
  }

  findOrderByRazorpayOrderId(rzpOrderId) {
    return this.data.orders.find(o => o.razorpayOrderId === rzpOrderId);
  }

  findOrderByFreightLinkId(linkId) {
    return this.data.orders.find(o => o.freight && o.freight.linkId === linkId);
  }

  getAllOrders() {
    return this.data.orders;
  }

  updateOrder(order, patch) {
    Object.assign(order, patch, { updatedAt: now() });
    this.save();
    return order;
  }

  addOrderHistory(order, note, status) {
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({ status: status || order.status, at: now(), note });
    this.save();
  }

  updateOrderStatus(id, { status, paymentStatus, courier, trackingNumber, trackingUrl, adminNotes, note }) {
    const order = this.getOrderById(id);
    if (!order) return null;
    if (!order.statusHistory) {
      order.statusHistory = [{ status: order.status, at: order.createdAt, note: 'Order placed' }];
    }
    const previous = order.status;
    if (status && status !== order.status) {
      order.status = status;
      order.statusHistory.push({ status, at: now(), note: note || '' });
      if (status === 'Cancelled') this.restoreStock(order);
      // Re-opening a cancelled order takes its stock back off the shelf.
      if (previous === 'Cancelled' && order.stockRestored) {
        for (const item of order.items) {
          const product = this.data.products.find((p) => p.id === item.productId);
          if (!product || typeof product.stockCount !== 'number') continue;
          product.stockCount = Math.max(0, product.stockCount - item.quantity);
          if (product.stockCount === 0) product.inStock = false;
        }
        order.stockRestored = false;
      }
      if ((previous === 'Awaiting Payment' || previous === 'Cancelled') && status !== 'Cancelled' && !order.confirmedAt) this.confirmOrder(order, { note: 'Confirmed by admin' });
    } else if (note) {
      order.statusHistory.push({ status: order.status, at: now(), note });
    }
    if (paymentStatus) order.paymentStatus = paymentStatus;
    if (courier !== undefined) order.courier = courier;
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (trackingUrl !== undefined) order.trackingUrl = trackingUrl;
    if (adminNotes !== undefined) order.adminNotes = adminNotes;
    order.updatedAt = now();
    this.save();
    return { order, statusChanged: previous !== order.status, previous };
  }

  // --- Appointments / Showroom Visits ---
  createAppointment(aptData) {
    const newApt = { id: 'apt-' + Date.now(), status: 'Pending', createdAt: now(), ...aptData };
    this.data.appointments.unshift(newApt);
    this.save();
    return newApt;
  }

  getAllAppointments() {
    return this.data.appointments;
  }

  updateAppointmentStatus(id, status) {
    const apt = this.data.appointments.find(a => a.id === id);
    if (!apt) return null;
    apt.status = status;
    this.save();
    return apt;
  }

  deleteAppointment(id) {
    const before = this.data.appointments.length;
    this.data.appointments = this.data.appointments.filter(a => a.id !== id);
    this.save();
    return this.data.appointments.length < before;
  }

  // --- Inquiries ---
  createInquiry(inqData) {
    const newInq = { id: 'inq-' + Date.now(), status: 'New', createdAt: now(), ...inqData };
    this.data.inquiries.unshift(newInq);
    this.save();
    return newInq;
  }

  getAllInquiries() {
    return this.data.inquiries;
  }

  updateInquiryStatus(id, status) {
    const inq = this.data.inquiries.find(i => i.id === id);
    if (!inq) return null;
    inq.status = status;
    this.save();
    return inq;
  }

  deleteInquiry(id) {
    const before = this.data.inquiries.length;
    this.data.inquiries = this.data.inquiries.filter(i => i.id !== id);
    this.save();
    return this.data.inquiries.length < before;
  }

  // --- Coupons ---
  getCoupons() {
    return this.data.coupons;
  }

  findCouponByCode(code) {
    const c = String(code || '').trim().toUpperCase();
    return this.data.coupons.find(x => x.code.toUpperCase() === c);
  }

  saveCoupon(input, id) {
    const code = String(input.code || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) throw new Error('Code must be 3–30 letters, numbers, - or _');
    const clash = this.findCouponByCode(code);
    if (clash && clash.id !== id) throw new Error('Another coupon already uses this code');
    const type = input.type === 'fixed' ? 'fixed' : 'percent';
    const value = Number(input.value);
    if (!(value > 0) || (type === 'percent' && value > 100)) throw new Error('Enter a valid discount value');
    const clean = {
      code,
      description: String(input.description || ''),
      type,
      value,
      minOrder: Number(input.minOrder) || 0,
      maxDiscount: Number(input.maxDiscount) || 0,
      startsAt: input.startsAt || '',
      endsAt: input.endsAt || '',
      usageLimit: Number(input.usageLimit) || 0,
      firstOrderOnly: !!input.firstOrderOnly,
      active: input.active !== false
    };
    if (id) {
      const existing = this.data.coupons.find(c => c.id === id);
      if (!existing) return null;
      Object.assign(existing, clean, { updatedAt: now() });
      this.save();
      return existing;
    }
    const coupon = { id: 'cpn-' + Date.now(), usedCount: 0, createdAt: now(), ...clean };
    this.data.coupons.unshift(coupon);
    this.save();
    return coupon;
  }

  deleteCoupon(id) {
    const before = this.data.coupons.length;
    this.data.coupons = this.data.coupons.filter(c => c.id !== id);
    this.save();
    return this.data.coupons.length < before;
  }

  // --- Settings (business / GST / payments / alerts) ---
  getSettings() {
    return mergeDefaults(DEFAULT_SETTINGS, this.data.settings || {});
  }

  updateSettings(section, value) {
    if (!(section in DEFAULT_SETTINGS) || !value || typeof value !== 'object') return null;
    this.data.settings = { ...this.data.settings, [section]: value };
    this.save();
    return this.getSettings();
  }

  // --- Website Content (CMS) ---
  getContent() {
    return mergeDefaults(defaultContent, this.data.content || {});
  }

  updateContentSection(section, value) {
    if (!(section in defaultContent)) return null;
    this.data.content = { ...this.data.content, [section]: value };
    this.data.contentUpdatedAt = now();
    this.save();
    return this.getContent()[section];
  }

  resetContentSection(section) {
    if (!(section in defaultContent)) return null;
    const { [section]: _removed, ...rest } = this.data.content || {};
    this.data.content = rest;
    this.save();
    return this.getContent()[section];
  }

  // --- Admin Stats ---
  getAdminStats() {
    const real = this.data.orders.filter(o => o.status !== 'Awaiting Payment');
    const paidRevenue = real
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.total || 0) + (o.freight && o.freight.status === 'Paid' ? Number(o.freight.amount) || 0 : 0), 0);
    const ordersByStatus = real.reduce((acc, o) => {
      acc[o.status] = (acc[o.status] || 0) + 1;
      return acc;
    }, {});
    return {
      totalOrders: real.length,
      awaitingPayment: this.data.orders.length - real.length,
      totalRevenue: paidRevenue,
      totalProducts: this.data.products.length,
      totalUsers: this.data.users.length,
      totalAppointments: this.data.appointments.length,
      pendingAppointments: this.data.appointments.filter(a => a.status === 'Pending').length,
      recentOrders: real.slice(0, 5),
      ordersByStatus,
      freightToQuote: real.filter(o => o.status !== 'Cancelled' && o.freight && o.freight.status === 'To be quoted').length,
      newInquiries: this.data.inquiries.filter(i => i.status === 'New').length,
      lowStock: this.data.products.filter(p => !p.inStock || (typeof p.stockCount === 'number' && p.stockCount <= 1)).length,
      totalReviews: this.data.reviews.length
    };
  }
}

const store = new DataStore();
module.exports = store;
module.exports.financialYear = financialYear;
