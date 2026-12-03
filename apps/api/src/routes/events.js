const router = require('express').Router();
const { z } = require('zod');
const { Event, Attendance, Member } = require('../models');
const { requireRole, tenantFilter, resolveMosqueId } = require('../middleware/auth');

router.post('/', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  const { mosqueId, ...d } = z.object({
    category: z.enum(['PRAYER', 'JUMUAH', 'RAMADAN', 'EID', 'CONFERENCE', 'TEACHING', 'YOUTH', 'GATHERING', 'CHARITY']),
    title: z.string(), description: z.string().optional(), startsAt: z.coerce.date(), location: z.string().optional(),
    responsible: z.string().optional(), capacity: z.number().int().positive().optional(), registrationOpen: z.boolean().optional(), mosqueId: z.string().optional(),
  }).parse(req.body);
  res.status(201).json(await Event.create({ ...d, mosqueId: resolveMosqueId(req.user, mosqueId) }));
});
// Liste avec statistiques agrégées uniquement (compteurs), jamais les identités des inscrits ou des présents.
router.get('/', async (req, res) => {
  const events = await Event.find(tenantFilter(req.user)).sort('startsAt').limit(200).lean();
  const counts = await Attendance.aggregate([{ $match: { eventId: { $in: events.map((e) => e._id) } } }, { $group: { _id: '$eventId', n: { $sum: 1 } } }]);
  res.json(events.map(({ registrations, ...e }) => ({ ...e, registrationsCount: registrations.length, attendanceCount: counts.find((c) => String(c._id) === String(e._id))?.n || 0 })));
});

router.post('/:id/register', async (req, res) => {
  const { memberId } = z.object({ memberId: z.string() }).parse(req.body);
  const ev = await Event.findOne({ _id: req.params.id, registrationOpen: true, ...tenantFilter(req.user) });
  if (!ev) return res.status(404).json({ error: 'Introuvable ou inscriptions fermées' });
  if (!(await Member.exists({ _id: memberId, mosqueId: ev.mosqueId }))) return res.status(404).json({ error: 'Membre introuvable' });
  // Capacité vérifiée de façon atomique.
  const filter = { _id: ev._id, ...(ev.capacity && { $expr: { $lt: [{ $size: '$registrations' }, ev.capacity] } }) };
  const r = await Event.updateOne(filter, { $addToSet: { registrations: memberId } });
  r.matchedCount ? res.json({ ok: true }) : res.status(409).json({ ok: false, reason: 'FULL' });
});
// Présence volontaire uniquement : aucun score, aucune sanction.
router.post('/:id/attendance', requireRole('SUPER_ADMIN', 'IMAM', 'AGENT', 'MEMBER'), async (req, res) => {
  const { memberId, method } = z.object({ memberId: z.string(), method: z.enum(['QR', 'APP', 'MANUAL_WITH_CONSENT']).default('APP') }).parse(req.body);
  const ev = await Event.findOne({ _id: req.params.id, ...tenantFilter(req.user) });
  if (!ev) return res.status(404).json({ error: 'Introuvable' });
  if (!(await Member.exists({ _id: memberId, mosqueId: ev.mosqueId }))) return res.status(404).json({ error: 'Membre introuvable' });
  await Attendance.updateOne({ eventId: ev._id, memberId }, { $setOnInsert: { mosqueId: ev.mosqueId, method } }, { upsert: true });
  res.status(201).json({ ok: true });
});
module.exports = router;
