const router = require('express').Router();
const { z } = require('zod');
const { SocialRequest, Member, SOCIAL_STATUS } = require('../models');
const { requireRole, tenantFilter } = require('../middleware/auth');
const audit = require('../services/audit');

const CATS = ['FOOD', 'MEDICAL', 'SCHOOL', 'FINANCIAL', 'ORPHAN', 'WIDOW', 'FAMILY', 'PROFESSIONAL', 'EMERGENCY'];
const { NEXT } = require('../services/socialWorkflow');
const handlers = requireRole('SUPER_ADMIN', 'IMAM', 'SOCIAL');

// Création : un membre pour lui-même, ou un agent / responsable pour un membre (avec son accord).
router.post('/', requireRole('MEMBER', 'AGENT', 'SOCIAL', 'IMAM'), async (req, res) => {
  const d = z.object({ category: z.enum(CATS), details: z.string().max(2000).optional(), memberId: z.string().optional() }).parse(req.body);
  const memberId = req.user.role === 'MEMBER' ? req.user.memberId : d.memberId;
  if (!memberId) return res.status(400).json({ error: 'memberId requis' });
  const m = await Member.findOne({ _id: memberId, ...(req.user.role === 'MEMBER' ? {} : tenantFilter(req.user)), deletedAt: null });
  if (!m) return res.status(404).json({ error: 'Membre introuvable' });
  const r = await SocialRequest.create({ mosqueId: m.mosqueId, memberId, category: d.category, details: d.details, urgent: d.category === 'EMERGENCY' });
  await audit(req.user.sub, 'SOCIAL_CREATE', 'SocialRequest', r._id);
  res.status(201).json(r);
});
// Un membre ne voit que ses demandes.
router.get('/mine', requireRole('MEMBER'), async (req, res) =>
  res.json(await SocialRequest.find({ memberId: req.user.memberId }).sort('-createdAt').select('-interventions.byId')));

router.get('/', handlers, async (req, res) => {
  const f = { ...tenantFilter(req.user), ...(req.query.status && { status: String(req.query.status) }) };
  const list = await SocialRequest.find(f).sort({ urgent: -1, createdAt: -1 }).limit(200).populate('memberId', 'firstName lastName phone');
  await audit(req.user.sub, 'SOCIAL_LIST', 'SocialRequest', '');
  res.json(list);
});
router.patch('/:id/status', handlers, async (req, res) => {
  const { status } = z.object({ status: z.enum([...SOCIAL_STATUS, 'REFERRED', 'REJECTED']) }).parse(req.body);
  const r = await SocialRequest.findOne({ _id: req.params.id, ...tenantFilter(req.user) });
  if (!r) return res.status(404).json({ error: 'Introuvable' });
  if (!NEXT[r.status].includes(status)) return res.status(409).json({ error: `Transition ${r.status} → ${status} interdite`, allowed: NEXT[r.status] });
  r.status = status; await r.save();
  await audit(req.user.sub, `SOCIAL_STATUS_${status}`, 'SocialRequest', r._id);
  res.json(r);
});
router.post('/:id/interventions', handlers, async (req, res) => {
  const d = z.object({ note: z.string().max(2000), kind: z.enum(['VISIT', 'DISTRIBUTION', 'CALL', 'REFERRAL', 'OTHER']).default('OTHER') }).parse(req.body);
  const r = await SocialRequest.findOneAndUpdate({ _id: req.params.id, ...tenantFilter(req.user) }, { $push: { interventions: { ...d, byId: req.user.sub } } }, { new: true });
  if (!r) return res.status(404).json({ error: 'Introuvable' });
  await audit(req.user.sub, 'SOCIAL_INTERVENTION', 'SocialRequest', r._id);
  res.status(201).json(r);
});
module.exports = router;
