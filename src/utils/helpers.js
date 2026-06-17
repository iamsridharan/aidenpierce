function detectQueryType(query) {
  const q = query.trim().toLowerCase();
  if (q.includes('@') && q.split('@')[1]?.includes('.')) return 'email';
  if (q.includes('.') && !q.includes(' ')) return 'domain';
  if (q.includes(' ')) return 'name';
  return 'username';
}

function computeCost(limit, complexity = 1) {
  return 0.0002 * (5 + Math.sqrt(limit * complexity));
}

function countResults(data) {
  const leakList = data.List || {};
  if (!leakList || leakList['No results found']) {
    return { dbCount: 0, itemCount: 0 };
  }
  const entries = Object.values(leakList).filter((v) => typeof v === 'object');
  return {
    dbCount: Object.keys(leakList).length,
    itemCount: entries.reduce((sum, db) => sum + (db.Data?.length || 0), 0),
  };
}

module.exports = { detectQueryType, computeCost, countResults };