const path = require('path');
const express = require('express');
const session = require('express-session');
const config = require('./config');
const searchRoutes = require('./routes/search');
const adminRoutes = require('./routes/admin');

const app = express();

app.set('trust proxy', 1);
app.use(express.json());

app.use(
  session({
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000,
      secure: config.isProduction,
    },
  })
);

app.use(express.static(config.publicDir));

app.get('/', (_req, res) => {
  res.sendFile(path.join(config.publicDir, 'index.html'));
});

app.use('/api', searchRoutes);
app.use('/api/admin', adminRoutes);

app.use((req, res) => {
  if (req.method === 'GET' && !req.path.startsWith('/api')) {
    return res.sendFile(path.join(config.publicDir, 'index.html'));
  }
  res.status(404).json({ error: 'Not found' });
});

app.listen(config.port, config.host, () => {
  console.log(`AIDENPIERCE v4 running on port ${config.port}`);
  if (!config.adminPassword) {
    console.warn('ADMIN_PASSWORD not set — admin logs disabled.');
  }
  if (!config.leakToken) {
    console.warn('LEAK_TOKEN not set — search will not work.');
  }
});

module.exports = app;