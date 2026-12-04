const router = require('express').Router();
const { z } = require('zod');
const { Mosque, Member, User } = require('../models');
const { requireRole } = require('../middleware/auth');
const audit = require('../services/audit');

const text = (max) => z.string().trim().max(max);
const fields = {
  name: text(120).min(2),
  city: text(80).optional(), commune: text(80).optional(), address: text(200).optional(), phone: text(25).optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  estimatedFaithful: z.number().int().min(0).max(1_000_000).nullable().optional(),
};
const samePosition = (d) => (d.lat == null) === (d.lng == null);
const posMsg = { message: 'La latitude et la longitude vont ensemble' };
const createSchema = z.object(fields).refine(samePosition, posMsg);
const updateSchema = z.object(fields).partial().strict().refine(samePosition, posMsg);

/** Ajoute à chaque mosquée ses effectifs réels (membres inscrits, nouveaux, comptes actifs). */
async function withStats(mosques) {
  const ids = mosques.map((m) => m._id);
  const [members, users] = await Promise.all([
    Member.aggregate([
      { $match: { mosqueId: { $in: ids }, deletedAt: null } },
      { $group: { _id: '$mosqueId', members: { $sum: 1 }, newcomers: { $sum: { $cond: ['$isNewcomer', 1, 0] } } } },
    ]),
    User.aggregate([{ $match: { mosqueId: { $in: ids }, active: true } }, { $group: { _id: '$mosqueId', users: { $sum: 1 } } }]),
  ]);
  const M = new Map(members.map((x) => [String(x._id), x]));
  const U = new Map(users.map((x) => [String(x._id), x]));
  return mosques.map((m) => ({
    ...m.toObject(),
    stats: { members: M.get(String(m._id))?.members ?? 0, newcomers: M.get(String(m._id))?.newcomers ?? 0, users: U.get(String(m._id))?.users ?? 0 },
  }));
}

// Seul l'administrateur général crée une mosquée.
router.post('/', requireRole('SUPER_ADMIN'), async (req, res) => {
  const m = await Mosque.create(createSchema.parse(req.body));
  await audit(req.user.sub, 'MOSQUE_CREATE', 'Mosque', m._id);
  res.status(201).json((await withStats([m]))[0]);
});

// L'administrateur général voit toutes les mosquées ; l'imam (ou l'agent) uniquement la sienne.
router.get('/', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  const filter = req.user.role === 'SUPER_ADMIN' ? {} : { _id: req.user.mosqueId };
  if (req.user.role !== 'SUPER_ADMIN' && !req.user.mosqueId) return res.json([]);
  res.json(await withStats(await Mosque.find(filter).sort('name')));
});

router.get('/:id', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  if (req.user.role === 'IMAM' && req.params.id !== req.user.mosqueId) return res.status(403).json({ error: 'Accès refusé' });
  const m = await Mosque.findById(req.params.id);
  m ? res.json((await withStats([m]))[0]) : res.status(404).json({ error: 'Introuvable' });
});

router.patch('/:id', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  if (req.user.role === 'IMAM' && req.params.id !== req.user.mosqueId) return res.status(403).json({ error: 'Accès refusé' });
  const m = await Mosque.findByIdAndUpdate(req.params.id, { $set: updateSchema.parse(req.body) }, { new: true, runValidators: true });
  if (!m) return res.status(404).json({ error: 'Introuvable' });
  await audit(req.user.sub, 'MOSQUE_UPDATE', 'Mosque', m._id);
  res.json((await withStats([m]))[0]);
});

module.exports = router;
