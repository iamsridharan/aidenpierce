const crypto = require('crypto');
const db = require('../database');
const { detectQueryType, computeCost } = require('./helpers');

function logSearch(query, limitVal, lang, status, dbCount = 0, itemCount = 0, clientInfo = '') {
  const id = crypto.randomUUID();
  const timestamp = new Date().toISOString();
  const queryType = detectQueryType(query);
  const cost = status === 'success' ? computeCost(limitVal) : 0;

  db.prepare(
    `INSERT INTO search_logs
     (id, timestamp, query, query_type, limit_val, lang, status, db_count, item_count, cost, client_info)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, timestamp, query, queryType, limitVal, lang, status, dbCount, itemCount, cost, clientInfo);
}

function fetchLogs(keyword, statusFilter, limit, offset) {
  let sql = 'SELECT * FROM search_logs WHERE 1=1';
  const params = [];

  if (keyword) {
    sql += ' AND query LIKE ?';
    params.push(`%${keyword}%`);
  }
  if (statusFilter) {
    sql += ' AND status = ?';
    params.push(statusFilter);
  }

  const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
  sql += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';

  const rows = db.prepare(sql).all(...params, limit, offset);
  const countRow = db.prepare(countSql).get(...params);

  return { logs: rows, total: countRow?.total ?? 0 };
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