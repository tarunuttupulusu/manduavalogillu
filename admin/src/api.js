// API client for the CMS portal. Uses its own token so the portal login is separate from the shop login.
const TOKEN_KEY = 'ml_cms_token';

export const auth = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY)
};

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(endpoint, { method = 'GET', body } = {}) {
  const token = auth.getToken();
  const res = await fetch(`/api${endpoint}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) onUnauthorized();
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  me: () => request('/auth/me'),

  stats: () => request('/admin/stats'),

  orders: () => request('/orders'),
  updateOrder: (id, data) => request(`/orders/${encodeURIComponent(id)}/status`, { method: 'PUT', body: data }),
  saveFreight: (id, amount, note) => request(`/orders/${encodeURIComponent(id)}/freight`, { method: 'PUT', body: { amount, note } }),
  sendFreightLink: (id) => request(`/orders/${encodeURIComponent(id)}/freight-link`, { method: 'POST' }),
  markFreightPaid: (id, method) => request(`/orders/${encodeURIComponent(id)}/freight-paid`, { method: 'POST', body: { method } }),
  refund: (id, amount, reason) => request(`/orders/${encodeURIComponent(id)}/refund`, { method: 'POST', body: { amount, reason } }),

  coupons: () => request('/admin/coupons'),
  saveCoupon: (data, id) => request(id ? `/admin/coupons/${encodeURIComponent(id)}` : '/admin/coupons', { method: id ? 'PUT' : 'POST', body: data }),
  deleteCoupon: (id) => request(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  settings: () => request('/admin/settings'),
  saveSettings: (section, value) => request(`/admin/settings/${section}`, { method: 'PUT', body: { value } }),
  testNotification: (channel, to) => request('/admin/test-notification', { method: 'POST', body: { channel, to } }),
  changePassword: (currentPassword, newPassword) => request('/auth/password', { method: 'PUT', body: { currentPassword, newPassword } }),

  products: () => request('/products'),
  createProduct: (data) => request('/products', { method: 'POST', body: data }),
  updateProduct: (id, data) => request(`/products/${encodeURIComponent(id)}`, { method: 'PUT', body: data }),
  deleteProduct: (id) => request(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  appointments: () => request('/appointments'),
  updateAppointment: (id, status) => request(`/appointments/${encodeURIComponent(id)}/status`, { method: 'PUT', body: { status } }),
  deleteAppointment: (id) => request(`/appointments/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  inquiries: () => request('/inquiries'),
  updateInquiry: (id, status) => request(`/inquiries/${encodeURIComponent(id)}/status`, { method: 'PUT', body: { status } }),
  deleteInquiry: (id) => request(`/inquiries/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  customers: () => request('/admin/customers'),

  reviews: () => request('/admin/reviews'),
  deleteReview: (id) => request(`/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  content: () => request('/content'),
  saveContent: (section, value) => request(`/content/${section}`, { method: 'PUT', body: { value } }),
  resetContent: (section) => request(`/content/${section}`, { method: 'DELETE' }),

  media: () => request('/media'),
  uploadImage: (filename, dataUrl) => request('/media', { method: 'POST', body: { filename, dataUrl } }),
  deleteImage: (url) => request(`/media?url=${encodeURIComponent(url)}`, { method: 'DELETE' })
};

export const SITE_URL = import.meta.env.DEV ? 'http://localhost:3000' : '/';

export const formatINR = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export const formatDate = (d) =>
  d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
