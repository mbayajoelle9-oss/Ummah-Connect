const router = require('express').Router();
const { Member, Event, Mosque, Delivery, SocialRequest } = require('../models');
const { requireRole, tenantFilter } = require('../middleware/auth');

// Agrégats uniquement : aucune donnée nominative.
router.get('/summary', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  const w = tenantFilter(req.user);
  const since = new Date(Date.now() - 30 * 864e5);
  const [members, newMembers30d, events, mosques, by] = await Promise.all([
    Member.countDocuments({ ...w, deletedAt: null }), Member.countDocuments({ ...w, deletedAt: null, createdAt: { $gte: since } }),
    Event.countDocuments(w), req.user.role === 'SUPER_ADMIN' ? Mosque.countDocuments() : 1,
    Delivery.aggregate([{ $match: w.mosqueId ? { mosqueId: new (require('mongoose').Types.ObjectId)(w.mosqueId) } : {} }, { $group: { _id: '$status', n: { $sum: 1 } } }]),
  ]);
  const social = await SocialRequest.aggregate([{ $match: w.mosqueId ? { mosqueId: new (require('mongoose').Types.ObjectId)(w.mosqueId) } : {} }, { $group: { _id: '$status', n: { $sum: 1 } } }]);
  const socialTotal = social.reduce((a, b) => a + b.n, 0);
  const socialClosed = social.find((b) => b._id === 'CLOSED')?.n || 0;
  const c = (s) => by.find((b) => b._id === s)?.n || 0;
  const done = c('SENT') + c('FAILED') + c('FAILED_NO_PROVIDER');
  res.json({ socialRequests: socialTotal, socialClosed, members, newMembers30d, mosques, events, messagesSent: c('SENT'), deliveryRate: done ? c('SENT') / done : null });
});
module.exports = router;
