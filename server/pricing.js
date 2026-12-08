// Server-side order pricing. The browser only sends product ids and quantities;
// every price, discount and tax amount is worked out here from the database.
//
// Prices in the catalogue INCLUDE GST. Tax is extracted from each line:
//   taxable value = amount / (1 + rate/100),  GST = amount - taxable value
// Inside the business's home state GST is split into CGST + SGST, otherwise IGST.

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

const last10 = (phone) => String(phone || '').replace(/\D/g, '').slice(-10);

function normalizeState(s) {
  return String(s || '').toLowerCase().replace(/[^a-z]/g, '');
}

class PricingError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function availableStock(product) {
  if (!product.inStock) return 0;
  if (typeof product.stockCount === 'number') return Math.max(0, product.stockCount);
  return Infinity;
}

// Checks a coupon against a cart. Returns { coupon, discount } or throws PricingError.
function evaluateCoupon(store, code, subtotal, customer) {
  const coupon = store.findCouponByCode(code);
  if (!coupon || !coupon.active) throw new PricingError('This coupon code is not valid.');
  const now = Date.now();
  if (coupon.startsAt && now < new Date(coupon.startsAt).getTime()) throw new PricingError('This coupon is not active yet.');
  if (coupon.endsAt && now > new Date(coupon.endsAt).getTime() + 24 * 3600 * 1000 - 1) throw new PricingError('This coupon has expired.');
  if (coupon.usageLimit && (coupon.usedCount || 0) >= coupon.usageLimit) throw new PricingError('This coupon has reached its usage limit.');
  if (coupon.minOrder && subtotal < coupon.minOrder) {
    throw new PricingError(`This coupon needs a minimum order of ₹${Number(coupon.minOrder).toLocaleString('en-IN')}.`);
  }
  if (coupon.firstOrderOnly) {
    const phone = last10(customer && customer.phone);
    const email = String((customer && customer.email) || '').trim().toLowerCase();
    if (!phone && !email) throw new PricingError('Enter your phone number to use this first-order coupon.');
    if (store.hasConfirmedOrder({ phone, email })) throw new PricingError('This coupon is only for your first order.');
  }
  let discount = coupon.type === 'fixed' ? Number(coupon.value) : (subtotal * Number(coupon.value)) / 100;
  if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
  discount = Math.min(Math.round(discount), subtotal);
  return { coupon, discount };
}

/**
 * @param store DataStore
 * @param {{items: {productId: string, quantity: number}[], couponCode?: string, customer?: object}} input
 * @param {{ignoreCouponErrors?: boolean}} opts  quote mode reports coupon problems instead of failing
 */
function priceOrder(store, { items, couponCode, customer }, opts = {}) {
  if (!Array.isArray(items) || !items.length) throw new PricingError('Your cart is empty.');
  const settings = store.getSettings();
  const defaultRate = Number(settings.tax.defaultGstRate) || 0;

  const merged = new Map();
  for (const it of items) {
    const qty = Math.floor(Number(it && it.quantity));
    if (!it || !it.productId || !Number.isFinite(qty) || qty < 1 || qty > 100) {
      throw new PricingError('Invalid item in cart.');
    }
    merged.set(it.productId, (merged.get(it.productId) || 0) + qty);
  }

  const lines = [];
  for (const [productId, quantity] of merged) {
    const product = store.getProductById(productId);
    if (!product) throw new PricingError('A product in your cart is no longer available. Please remove it.');
    const stock = availableStock(product);
    if (stock <= 0) throw new PricingError(`“${product.name}” is sold out. Please remove it from your cart.`);
    if (quantity > stock) throw new PricingError(`Only ${stock} of “${product.name}” left in stock.`);
    const unitPrice = Number(product.price);
    lines.push({
      productId: product.id,
      name: product.name,
      sku: product.sku || '',
      image: product.image || '',
      hsnCode: product.hsnCode || '',
      gstRate: product.gstRate !== undefined && product.gstRate !== null && product.gstRate !== '' ? Number(product.gstRate) : defaultRate,
      price: unitPrice,
      quantity,
      lineTotal: unitPrice * quantity
    });
  }

  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);

  let discount = 0;
  let coupon = null;
  let couponError = '';
  if (couponCode && String(couponCode).trim()) {
    try {
      const res = evaluateCoupon(store, String(couponCode).trim(), subtotal, customer);
      discount = res.discount;
      coupon = { id: res.coupon.id, code: res.coupon.code, type: res.coupon.type, value: res.coupon.value };
    } catch (err) {
      if (!opts.ignoreCouponErrors) throw err;
      couponError = err.message;
    }
  }

  // Spread the discount across lines in proportion to their value (needed for per-line GST).
  const homeState = normalizeState(settings.business.state);
  const interState = !!(customer && customer.state) && normalizeState(customer.state) !== homeState;
  let remaining = discount;
  lines.forEach((l, i) => {
    const share = i === lines.length - 1 ? remaining : round2((discount * l.lineTotal) / subtotal);
    remaining = round2(remaining - share);
    l.discount = share;
    const net = l.lineTotal - share;
    l.taxableValue = round2(net / (1 + l.gstRate / 100));
    l.gstAmount = round2(net - l.taxableValue);
    l.netAmount = round2(net);
  });

  const taxableValue = round2(lines.reduce((s, l) => s + l.taxableValue, 0));
  const gstTotal = round2(lines.reduce((s, l) => s + l.gstAmount, 0));
  const total = round2(subtotal - discount);

  return {
    items: lines,
    subtotal,
    discount,
    coupon,
    couponError,
    shippingFee: 0, // delivery is quoted after the order and paid via a payment link
    taxableValue,
    gst: interState
      ? { type: 'IGST', igst: gstTotal, cgst: 0, sgst: 0, total: gstTotal }
      : { type: 'CGST+SGST', igst: 0, cgst: round2(gstTotal / 2), sgst: round2(gstTotal - round2(gstTotal / 2)), total: gstTotal },
    total
  };
}

module.exports = { priceOrder, evaluateCoupon, PricingError, availableStock, last10, round2 };
