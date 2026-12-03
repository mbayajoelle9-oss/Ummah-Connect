const router = require('express').Router();
const { z } = require('zod');
const { Member } = require('../models');
const { requireRole, tenantFilter, resolveMosqueId } = require('../middleware/auth');
const audit = require('../services/audit');

const staff = requireRole('SUPER_ADMIN', 'IMAM', 'AGENT');
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.post('/', staff, async (req, res) => {
  const { followUpConsent, smsConsent, mosqueId, ...d } = z.object({
    firstName: z.string(), lastName: z.string(), phone: z.string(), email: z.string().email().optional(), commune: z.string().optional(),
    locale: z.enum(['fr', 'ar', 'en', 'ln', 'sw']).optional(), mosqueId: z.string().optional(),
    followUpConsent: z.boolean().optional(), smsConsent: z.boolean().optional(),
  }).parse(req.body);
  const consents = [];
  if (followUpConsent) consents.push({ type: 'FOLLOW_UP', granted: true });
  if (smsConsent) consents.push({ type: 'SMS', granted: true });
  const m = await Member.create({ ...d, mosqueId: resolveMosqueId(req.user, mosqueId), consents });
  await audit(req.user.sub, 'MEMBER_CREATE', 'Member', m._id);
  res.status(201).json(m);
});
router.get('/', requireRole('SUPER_ADMIN', 'IMAM', 'AGENT', 'SOCIAL'), async (req, res) => {
  const { q, newcomers } = req.query;
  const f = { ...tenantFilter(req.user), deletedAt: null, ...(newcomers === 'true' && { isNewcomer: true }) };
  if (q) { const r = new RegExp(escape(String(q)), 'i'); f.$or = [{ firstName: r }, { lastName: r }, { phone: r }]; }
  res.json(await Member.find(f).sort('lastName').limit(100).select('-__v'));
});
router.patch('/:id', staff, async (req, res) => {
  const d = z.object({ firstName: z.string().optional(), lastName: z.string().optional(), email: z.string().email().optional(), commune: z.string().optional() }).strict().parse(req.body);
  const m = await Member.findOneAndUpdate({ _id: req.params.id, ...tenantFilter(req.user) }, d, { new: true });
  m ? res.json(m) : res.status(404).json({ error: 'Introuvable' });
});
// Consentement révocable à tout moment.
router.post('/:id/consents', requireRole('SUPER_ADMIN', 'IMAM', 'AGENT', 'MEMBER'), async (req, res) => {
  const c = z.object({ type: z.enum(['FOLLOW_UP', 'SMS', 'WHATSAPP', 'PUSH', 'DATA_PROCESSING']), granted: z.boolean() }).parse(req.body);
  const m = await Member.findOneAndUpdate({ _id: req.params.id, ...tenantFilter(req.user) }, { $push: { consents: c } }, { new: true });
  if (!m) return res.status(404).json({ error: 'Introuvable' });
  await audit(req.user.sub, `CONSENT_${c.granted ? 'GRANT' : 'REVOKE'}_${c.type}`, 'Member', m._id);
  res.json(m);
});
// Droit à l'effacement : anonymisation.
router.delete('/:id', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  const m = await Member.findOneAndUpdate({ _id: req.params.id, ...tenantFilter(req.user) },
    { firstName: 'Supprimé', lastName: 'Supprimé', phone: `deleted-${req.params.id}`, $unset: { email: 1, commune: 1, pushToken: 1 }, consents: [], deletedAt: new Date() });
  if (!m) return res.status(404).json({ error: 'Introuvable' });
  await audit(req.user.sub, 'MEMBER_ANONYMIZE', 'Member', m._id);
  res.status(204).end();
});
module.exports = router;
