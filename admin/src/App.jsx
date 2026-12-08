import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard, Package, ShoppingBag, FileText, Image, CalendarDays, MessageSquare,
  Users, Star, LogOut, ExternalLink, Menu, Lock, Ticket, Settings, Boxes
} from 'lucide-react';
import { api, auth, setUnauthorizedHandler, SITE_URL } from './api';
import { Loading } from './components/ui';
import DashboardPage from './pages/DashboardPage';
import OrdersPage from './pages/OrdersPage';
import ProductsPage from './pages/ProductsPage';
import StockPage from './pages/StockPage';
import ContentPage from './pages/ContentPage';
import MediaPage from './pages/MediaPage';
import AppointmentsPage from './pages/AppointmentsPage';
import InquiriesPage from './pages/InquiriesPage';
import CustomersPage from './pages/CustomersPage';
import ReviewsPage from './pages/ReviewsPage';
import CouponsPage from './pages/CouponsPage';
import SettingsPage from './pages/SettingsPage';

const NAV = [
  { group: 'Overview', items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, page: DashboardPage }] },
  {
    group: 'Store',
    items: [
      { id: 'orders', label: 'Orders & Tracking', icon: ShoppingBag, page: OrdersPage },
      { id: 'products', label: 'Products', icon: Package, page: ProductsPage },
      { id: 'stock', label: 'Stock', icon: Boxes, page: StockPage },
      { id: 'coupons', label: 'Coupons', icon: Ticket, page: CouponsPage },
      { id: 'customers', label: 'Customers', icon: Users, page: CustomersPage },
      { id: 'reviews', label: 'Reviews', icon: Star, page: ReviewsPage }
    ]
  },
  {
    group: 'Website',
    items: [
      { id: 'content', label: 'Website Content', icon: FileText, page: ContentPage },
      { id: 'media', label: 'Media Library', icon: Image, page: MediaPage }
    ]
  },
  {
    group: 'Leads',
    items: [
      { id: 'appointments', label: 'Showroom Visits', icon: CalendarDays, page: AppointmentsPage },
      { id: 'inquiries', label: 'Inquiries', icon: MessageSquare, page: InquiriesPage }
    ]
  },
  { group: 'Setup', items: [{ id: 'settings', label: 'Settings', icon: Settings, page: SettingsPage }] }
];
const ALL = NAV.flatMap((g) => g.items);

function useHashRoute() {
  const read = () => {
    const [page, ...rest] = window.location.hash.replace(/^#\/?/, '').split('/');
    return { page: page || 'dashboard', param: rest.join('/') ? decodeURIComponent(rest.join('/')) : '' };
  };
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onChange = () => setRoute(read());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export const navigate = (page, param) => {
  window.location.hash = `/${page}${param ? '/' + encodeURIComponent(param) : ''}`;
};

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await api.login(email, password);
      if (res.user.role !== 'admin') throw new Error('This account does not have admin access.');
      auth.setToken(res.token);
      onLogin(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <form className="login-card" onSubmit={submit}>
        <img src="/images/logo.jpg" alt="" className="login-logo" />
        <h1>Manduva Logillu</h1>
        <p className="muted">Admin Portal</p>
        {error && <div className="alert alert-error">{error}</div>}
        <label className="field">
          <span className="field-label">Email</span>
          <input className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Password</span>
          <input className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button className="btn btn-primary btn-block" disabled={busy}>
          <Lock size={15} /> {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="muted small">Only accounts with the admin role can sign in.</p>
      </form>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(!!auth.getToken());
  const [menuOpen, setMenuOpen] = useState(false);
  const route = useHashRoute();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      auth.clear();
      setUser(null);
    });
    if (!auth.getToken()) return;
    api.me()
      .then((r) => (r.user.role === 'admin' ? setUser(r.user) : auth.clear()))
      .catch(() => auth.clear())
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => setMenuOpen(false), [route.page]);

  if (checking) return <Loading label="Checking session…" />;
  if (!user) return <LoginScreen onLogin={setUser} />;

  const current = ALL.find((i) => i.id === route.page) || ALL[0];
  const Page = current.page;

  const logout = () => {
    auth.clear();
    setUser(null);
  };

  return (
    <div className="shell">
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <img src="/images/logo.jpg" alt="" />
          <div>
            <strong>Manduva Logillu</strong>
            <span>Admin Portal</span>
          </div>
        </div>
        <nav>
          {NAV.map((g) => (
            <div key={g.group} className="nav-group">
              <span className="nav-group-label">{g.group}</span>
              {g.items.map((item) => {
                const Icon = item.icon;
                return (
                  <a key={item.id} href={`#/${item.id}`} className={`nav-item ${current.id === item.id ? 'active' : ''}`}>
                    <Icon size={17} /> {item.label}
                  </a>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-foot">
          <a className="nav-item" href={SITE_URL} target="_blank" rel="noreferrer">
            <ExternalLink size={16} /> View website
          </a>
          <div className="user-chip">
            <div className="avatar">{(user.name || 'A')[0]}</div>
            <div className="user-chip-text">
              <strong>{user.name}</strong>
              <span>{user.email}</span>
            </div>
            <button className="icon-btn" title="Sign out" onClick={logout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      {menuOpen && <div className="sidebar-scrim" onClick={() => setMenuOpen(false)} />}
      <main className="main">
        <div className="mobile-bar">
          <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Menu"><Menu size={20} /></button>
          <strong>{current.label}</strong>
        </div>
        <Page param={route.param} />
      </main>
    </div>
  );
}
