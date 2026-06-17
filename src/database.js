const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');
const config = require('./config');

fs.mkdirSync(config.dataDir, { recursive: true });

const db = new DatabaseSync(config.dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS search_logs (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    query TEXT NOT NULL,
    query_type TEXT,
    limit_val INTEGER,
    lang TEXT,
    status TEXT,
    db_count INTEGER DEFAULT 0,
    item_count INTEGER DEFAULT 0,
    cost REAL,
    client_info TEXT
  )
`);

module.exports = db;