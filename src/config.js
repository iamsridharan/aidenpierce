const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

module.exports = {
  rootDir: path.join(__dirname, '..'),
  publicDir: path.join(__dirname, '..', 'public'),
  dataDir: path.join(__dirname, '..', 'data'),
  dbPath: path.join(__dirname, '..', 'data', 'search_logs.db'),

  leakToken: process.env.LEAK_TOKEN || '',
  leakUrl: process.env.LEAK_URL || 'https://leakosintapi.com/',
  adminPassword: (process.env.ADMIN_PASSWORD || '').trim(),
  sessionSecret:
    process.env.SESSION_SECRET ||
    process.env.FLASK_SECRET_KEY ||
    'change-me-in-hostinger-env-vars',

  host: process.env.HOST || '0.0.0.0',
  port: parseInt(process.env.PORT || '3000', 10),
  isProduction: process.env.NODE_ENV === 'production',
};