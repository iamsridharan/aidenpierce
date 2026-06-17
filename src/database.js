const fs = require('fs');
const path = require('path');
const config = require('./config');

const logsPath = path.join(config.dataDir, 'logs.json');

fs.mkdirSync(config.dataDir, { recursive: true });

if (!fs.existsSync(logsPath)) {
  fs.writeFileSync(logsPath, '[]', 'utf8');
}

function readLogs() {
  try {
    const raw = fs.readFileSync(logsPath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLogs(logs) {
  fs.writeFileSync(logsPath, JSON.stringify(logs, null, 2), 'utf8');
}

module.exports = { readLogs, writeLogs };