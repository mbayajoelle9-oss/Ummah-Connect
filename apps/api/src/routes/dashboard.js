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
  res.json({ socialByStatus: Object.fromEntries(social.map((b) => [b._id, b.n])), socialRequests: socialTotal, socialClosed, members, newMembers30d, mosques, events, messagesSent: c('SENT'), deliveryRate: done ? c('SENT') / done : null });
});

// Série mensuelle (6 derniers mois) : nouveaux membres et activités. Agrégats uniquement.
router.get('/trends', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  const w = tenantFilter(req.user);
  const from = new Date(); from.setDate(1); from.setHours(0, 0, 0, 0); from.setMonth(from.getMonth() - 5);
  const match = (field) => ({ $match: { ...(w.mosqueId && { mosqueId: new (require('mongoose').Types.ObjectId)(w.mosqueId) }), [field]: { $gte: from } } });
  const group = (field) => ({ $group: { _id: { y: { $year: `$${field}` }, m: { $month: `$${field}` } }, n: { $sum: 1 } } });
  const [mem, ev] = await Promise.all([Member.aggregate([match('createdAt'), group('createdAt')]), Event.aggregate([match('startsAt'), group('startsAt')])]);
  const out = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(from); d.setMonth(from.getMonth() + i);
    const k = (a) => a.find((x) => x._id.y === d.getFullYear() && x._id.m === d.getMonth() + 1)?.n || 0;
    out.push({ month: d.toISOString().slice(0, 7), members: k(mem), events: k(ev) });
  }
  res.json(out);
});
module.exports = router;
