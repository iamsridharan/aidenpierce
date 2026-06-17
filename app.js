const path = require('path');
const express = require('express');
const session = require('express-session');
const config = require('./src/config');
const searchRoutes = require('./src/routes/search');
const adminRoutes = require('./src/routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';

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

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', searchRoutes);
app.use('/api/admin', adminRoutes);

app.listen(PORT, HOST, () => {
  console.log(`AIDENPIERCE running on port ${PORT}`);
});

module.exports = app;