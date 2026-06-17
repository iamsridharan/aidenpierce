const ADMIN_SESSION_KEY = 'admin_authenticated';

function requireAdmin(req, res, next) {
  if (!req.session[ADMIN_SESSION_KEY]) {
    return res.status(401).json({ error: 'Admin access required' });
  }
  next();
}

module.exports = { requireAdmin, ADMIN_SESSION_KEY };