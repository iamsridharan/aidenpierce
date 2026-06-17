const express = require('express');
const config = require('../config');
const { requireAdmin, ADMIN_SESSION_KEY } = require('../middleware/admin');
const { fetchLogs, parseLogFilters } = require('../utils/logger');

const router = express.Router();

router.get('/session', (req, res) => {
  res.json({ authenticated: !!req.session[ADMIN_SESSION_KEY] });
});

router.post('/login', (req, res) => {
  if (!config.adminPassword) {
    return res.status(503).json({ error: 'Admin access is not configured on the server' });
  }

  const password = req.body?.password || '';
  if (password === config.adminPassword) {
    req.session[ADMIN_SESSION_KEY] = true;
    return res.json({ authenticated: true });
  }

  return res.status(401).json({ authenticated: false, error: 'Invalid password' });
});

router.post('/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ authenticated: false });
  });
});

router.get('/logs', requireAdmin, (req, res) => {
  const filters = parseLogFilters(req);
  res.json(fetchLogs(filters.keyword, filters.statusFilter, filters.limit, filters.offset));
});

router.post('/logs', requireAdmin, (req, res) => {
  const filters = parseLogFilters(req);
  res.json(fetchLogs(filters.keyword, filters.statusFilter, filters.limit, filters.offset));
});

module.exports = router;