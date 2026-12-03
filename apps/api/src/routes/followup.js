const router = require('express').Router();
const { z } = require('zod');
const { Member, Event, Attendance, FollowUp, Delivery, Campaign } = require('../models');
const { requireRole, tenantFilter, resolveMosqueId } = require('../middleware/auth');
const audit = require('../services/audit');

const WELCOME = "Assalamu Alaykum, nous espérons que vous allez bien. Si vous avez besoin d'un accompagnement ou d'une assistance, notre communauté reste à votre disposition.";
const consented = (m, t) => [...m.consents].filter((c) => c.type === t).sort((a, b) => b.at - a.at)[0]?.granted === true;
const staff = requireRole('SUPER_ADMIN', 'IMAM', 'AGENT');

/**
 * Membres éligibles à un message bienveillant : consentement FOLLOW_UP actif, inscrits à des activités passées
 * mais absents des N dernières. Aucun score ni compteur n'est renvoyé ; la liste sert uniquement à écrire à la personne.
 */
async function eligible(mosqueId, lastN = 3) {
  const events = await Event.find({ mosqueId, startsAt: { $lt: new Date() } }).sort('-startsAt').limit(lastN).select('_id registrations');
  if (!events.length) return [];
  const ids = events.map((e) => e._id);
  const registered = new Set(events.flatMap((e) => e.registrations.map(String)));
  const present = new Set((await Attendance.find({ eventId: { $in: ids } }).select('memberId')).map((a) => String(a.memberId)));
  const recently = new Date(Date.now() - 14 * 864e5);
  const already = new Set((await FollowUp.find({ mosqueId, sentAt: { $gte: recently } }).select('memberId')).map((f) => String(f.memberId)));
  const members = await Member.find({ _id: { $in: [...registered] }, mosqueId, deletedAt: null, unsubscribedAt: null });
  return members.filter((m) => consented(m, 'FOLLOW_UP') && consented(m, 'SMS') && !present.has(String(m._id)) && !already.has(String(m._id)));
}

router.get('/eligible', staff, async (req, res) => {
  const list = await eligible(resolveMosqueId(req.user, req.query.mosqueId));
  res.json(list.map((m) => ({ id: m._id, firstName: m.firstName, lastName: m.lastName })));
});
// Envoi du message bienveillant (SMS via la file de communication) aux membres choisis.
router.post('/send', staff, async (req, res) => {
  const { memberIds, mosqueId } = z.object({ memberIds: z.array(z.string()).min(1).max(200), mosqueId: z.string().optional() }).parse(req.body);
  const mid = resolveMosqueId(req.user, mosqueId);
  const ok = new Set((await eligible(mid)).map((m) => String(m._id)));
  const ids = memberIds.filter((i) => ok.has(i));
  if (!ids.length) return res.status(400).json({ error: 'Aucun membre éligible dans la sélection' });
  const campaign = await Campaign.create({ mosqueId: mid, title: 'Prise de nouvelles', body: WELCOME, channel: 'SMS', fallbackToSms: false, createdById: req.user.sub });
  for (const id of ids) {
    await FollowUp.create({ mosqueId: mid, memberId: id, handledById: req.user.sub });
    await Delivery.create({ campaignId: campaign._id, mosqueId: mid, memberId: id, channel: 'SMS', idempotencyKey: `${campaign._id}:${id}:SMS` });
  }
  await audit(req.user.sub, 'FOLLOWUP_SEND', 'Campaign', campaign._id);
  res.status(201).json({ sent: ids.length });
});
// Le membre indique volontairement un motif (jamais obligatoire).
router.post('/:id/reason', requireRole('MEMBER', 'AGENT', 'IMAM', 'SUPER_ADMIN'), async (req, res) => {
  const { reason } = z.object({ reason: z.enum(['TRAVEL', 'WORK', 'FAMILY', 'NEED_HELP', 'OTHER', 'PREFER_NOT_SAY']) }).parse(req.body);
  const f = await FollowUp.findOne({ _id: req.params.id, ...(req.user.role === 'MEMBER' ? { memberId: req.user.memberId } : tenantFilter(req.user)) });
  if (!f) return res.status(404).json({ error: 'Introuvable' });
  f.reason = reason; f.answeredAt = new Date(); await f.save();
  res.json({ ok: true });
});
// Compte rendu de l'agent de suivi.
router.post('/:id/report', staff, async (req, res) => {
  const { report } = z.object({ report: z.string().max(2000) }).parse(req.body);
  const f = await FollowUp.findOneAndUpdate({ _id: req.params.id, ...tenantFilter(req.user) }, { report }, { new: true });
  f ? res.json({ ok: true }) : res.status(404).json({ error: 'Introuvable' });
});
router.get('/', staff, async (req, res) =>
  res.json(await FollowUp.find(tenantFilter(req.user)).sort('-sentAt').limit(100).populate('memberId', 'firstName lastName')));
module.exports = router;
