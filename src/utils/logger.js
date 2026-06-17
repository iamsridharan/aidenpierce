const crypto = require('crypto');
const { readLogs, writeLogs } = require('../database');
const { detectQueryType, computeCost } = require('./helpers');

function logSearch(query, limitVal, lang, status, dbCount = 0, itemCount = 0, clientInfo = '') {
  const logs = readLogs();
  logs.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    query,
    query_type: detectQueryType(query),
    limit_val: limitVal,
    lang,
    status,
    db_count: dbCount,
    item_count: itemCount,
    cost: status === 'success' ? computeCost(limitVal) : 0,
    client_info: clientInfo,
  });
  writeLogs(logs.slice(0, 5000));
}

function fetchLogs(keyword, statusFilter, limit, offset) {
  let logs = readLogs();

  if (keyword) {
    const q = keyword.toLowerCase();
    logs = logs.filter((log) => log.query.toLowerCase().includes(q));
  }
  if (statusFilter) {
    logs = logs.filter((log) => log.status === statusFilter);
  }

  const total = logs.length;
  const page = logs.slice(offset, offset + limit);
  return { logs: page, total };
}

function parseLogFilters(req) {
  const body = req.method === 'POST' ? req.body || {} : {};
  const query = req.method === 'GET' ? req.query : body;

  return {
    keyword: String(query.keyword || '').trim(),
    statusFilter: query.status || '',
    limit: Math.min(parseInt(query.limit || '100', 10), 500),
    offset: parseInt(query.offset || '0', 10),
  };
}

module.exports = { logSearch, fetchLogs, parseLogFilters };