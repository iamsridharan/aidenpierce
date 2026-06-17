const express = require('express');
const config = require('../config');
const { countResults } = require('../utils/helpers');
const { logSearch } = require('../utils/logger');

const router = express.Router();

router.post('/osint-search', async (req, res) => {
  const query = String(req.body?.query || '').trim();
  let limitVal = parseInt(req.body?.limit || '100', 10);
  const lang = req.body?.lang || 'en';

  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  if (!config.leakToken) {
    return res.status(503).json({ error: 'OSINT API token is not configured on the server.' });
  }

  limitVal = Math.max(100, Math.min(10000, limitVal));
  const clientInfo = String(req.headers['user-agent'] || '').slice(0, 200);

  try {
    const response = await fetch(config.leakUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: config.leakToken,
        request: query,
        limit: limitVal,
        lang,
        type: 'json',
      }),
      signal: AbortSignal.timeout(60000),
    });

    const data = await response.json();

    if (data['Error code']) {
      logSearch(query, limitVal, lang, 'error', 0, 0, clientInfo);
      return res.status(502).json({
        error: 'The OSINT engine is currently unavailable. Please try again.',
      });
    }

    const { dbCount, itemCount } = countResults(data);
    logSearch(query, limitVal, lang, 'success', dbCount, itemCount, clientInfo);
    return res.json(data);
  } catch {
    logSearch(query, limitVal, lang, 'error', 0, 0, clientInfo);
    return res.status(503).json({
      error: 'The OSINT engine is currently unavailable. Please try again.',
    });
  }
});

module.exports = router;