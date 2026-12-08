const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const morgan = require('morgan');
const config = require('./config');
const store = require('./data/store');
const apiRoutes = require('./routes/api');

const app = express();
const PORT = config.port;

// Behind a host's proxy (Render, Railway, Nginx) so req.ip is the visitor's address.
app.set('trust proxy', 1);

// Middleware
app.use(cors(config.isProduction ? { origin: config.siteUrl } : undefined));
// Big bodies only for CMS image uploads; everything else stays small.
app.use('/api/media', express.json({ limit: '15mb' }));
// Keep the raw body so Razorpay webhook signatures can be checked.
app.use(express.json({ limit: '1mb', verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve Static Product & Brand Images from client/public/images
const imagesPath = path.join(__dirname, '../client/public/images');
app.use('/images', express.static(imagesPath));

// Load data before any API request, and finish saving before the response goes out
// (on Vercel the function can be frozen right after it replies).
const ready = store.init();
ready.catch(() => {}); // reported by the request handler below, or at startup when run directly
app.use('/api', async (req, res, next) => {
  try {
    await ready;
    await store.refresh();
  } catch (err) {
    return next(err);
  }
  // Catalogue-only (Vercel without MONGODB_URI): browsing works, anything that saves is refused.
  const readOnlyOk = req.method === 'GET' || req.path === '/checkout/quote' || req.path === '/orders/track';
  if (config.catalogueOnly && !readOnlyOk) {
    return res.status(503).json({
      message: 'Sign-up, orders and changes are switched off until the online database is connected. Please call or WhatsApp us to order.'
    });
  }
  const end = res.end;
  res.end = function (...args) {
    store.persistence.flush().finally(() => end.apply(res, args));
    return res;
  };
  next();
});

// API Routes
app.use('/api', apiRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    name: 'Manduva Logillu Furnitures API',
    location: 'Shamshabad, Hyderabad',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Serve the Admin Portal build from admin/dist/admin at /admin
const adminDistPath = path.join(__dirname, '../admin/dist/admin');
if (fs.existsSync(adminDistPath)) {
  app.use('/admin', express.static(adminDistPath));
  app.get('/admin/*', (req, res) => res.sendFile(path.join(adminDistPath, 'index.html')));
}

// Serve Production React Frontend from client/dist if present
const distPath = path.join(__dirname, '../client/dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Global 404 Handler for API
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    error: config.isProduction ? {} : err.stack
  });
});

// Vercel imports the app; `node server.js` runs it as a normal server.
module.exports = app;
if (require.main === module) ready.then(() => app.listen(PORT, '0.0.0.0', () => {
  console.log(`=======================================================`);
  console.log(`🛋️  MANDUVA LOGILLU FURNITURES - MERN API SERVER`);
  console.log(`📍  Resort & Farm Furnitures — Shamshabad, Hyderabad`);
  console.log(`🚀  Server running on http://localhost:${PORT}`);
  console.log(`📡  Local IPv4: http://127.0.0.1:${PORT}`);
  console.log(`📡  API Base: http://localhost:${PORT}/api`);
  const on = (v) => (v ? 'on' : 'off (not set up)');
  console.log(`💳  Razorpay: ${on(config.integrations.razorpay)} · ✉️  Email: ${on(config.integrations.email)} · 💬 WhatsApp: ${on(config.integrations.whatsapp)}`);
  console.log(`=======================================================`);
})).catch((err) => {
  console.error('Server failed to start:', err.message);
  process.exit(1);
});
