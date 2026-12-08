// Central configuration. Every secret comes from server/.env (see server/.env.example).
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const env = process.env;
const isProduction = env.NODE_ENV === 'production';
const DEV_JWT_SECRET = 'manduva_logillu_secret_key_2026_hyd';

const config = {
  isProduction,
  port: Number(env.PORT) || 5001,
  // Public address of the website, used in emails and payment links.
  siteUrl: (env.SITE_URL || 'http://localhost:3000').replace(/\/$/, ''),
  jwtSecret: env.JWT_SECRET || DEV_JWT_SECRET,

  mongoUri: env.MONGODB_URI || '',

  admin: {
    email: env.ADMIN_EMAIL || '',
    password: env.ADMIN_PASSWORD || '',
    name: env.ADMIN_NAME || 'Admin'
  },

  razorpay: {
    keyId: env.RAZORPAY_KEY_ID || '',
    keySecret: env.RAZORPAY_KEY_SECRET || '',
    webhookSecret: env.RAZORPAY_WEBHOOK_SECRET || ''
  },

  smtp: {
    host: env.SMTP_HOST || '',
    port: Number(env.SMTP_PORT) || 587,
    user: env.SMTP_USER || '',
    pass: env.SMTP_PASS || '',
    from: env.MAIL_FROM || ''
  },

  whatsapp: {
    token: env.WHATSAPP_TOKEN || '',
    phoneNumberId: env.WHATSAPP_PHONE_NUMBER_ID || '',
    // Names of Meta-approved message templates (see .env.example for their parameters)
    templates: {
      ownerNewOrder: env.WA_TEMPLATE_OWNER_NEW_ORDER || 'new_order_alert',
      orderConfirmed: env.WA_TEMPLATE_ORDER_CONFIRMED || 'order_confirmed',
      freightLink: env.WA_TEMPLATE_FREIGHT_LINK || 'freight_payment_link',
      orderDispatched: env.WA_TEMPLATE_ORDER_DISPATCHED || 'order_dispatched'
    },
    language: env.WA_TEMPLATE_LANGUAGE || 'en'
  }
};

config.integrations = {
  mongo: !!config.mongoUri,
  razorpay: !!(config.razorpay.keyId && config.razorpay.keySecret),
  razorpayWebhook: !!config.razorpay.webhookSecret,
  email: !!(config.smtp.host && config.smtp.user && config.smtp.pass),
  whatsapp: !!(config.whatsapp.token && config.whatsapp.phoneNumberId)
};

// On Vercel without a database, the site runs as a read-only catalogue: products and
// content are shown from the bundled db.json, and anything that saves is refused.
config.catalogueOnly = !!env.VERCEL && !config.mongoUri;

if (isProduction && config.jwtSecret === DEV_JWT_SECRET) {
  if (config.catalogueOnly) {
    // No sign-ins happen in catalogue-only mode, so a throwaway secret is safe here.
    config.jwtSecret = require('crypto').randomBytes(32).toString('hex');
  } else {
    console.error('FATAL: set JWT_SECRET in server/.env before running in production.');
    process.exit(1);
  }
}

module.exports = config;
