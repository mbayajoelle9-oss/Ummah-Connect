const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer /, '');
  try { req.user = jwt.verify(token, process.env.JWT_ACCESS_SECRET); next(); }
  catch { res.status(401).json({ error: 'Non authentifié' }); }
}
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ error: 'Accès refusé' });

const { tenantFilter, resolveMosqueId } = require('./tenant');
module.exports = { requireAuth, requireRole, tenantFilter, resolveMosqueId };
