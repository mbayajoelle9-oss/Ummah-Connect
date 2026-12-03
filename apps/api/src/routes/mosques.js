const router = require('express').Router();
const { z } = require('zod');
const { Mosque } = require('../models');
const { requireRole } = require('../middleware/auth');

router.post('/', requireRole('SUPER_ADMIN'), async (req, res) => {
  const d = z.object({ name: z.string(), city: z.string().optional(), commune: z.string().optional() }).parse(req.body);
  res.status(201).json(await Mosque.create(d));
});
router.get('/', requireRole('SUPER_ADMIN'), async (_req, res) => res.json(await Mosque.find().sort('name')));
router.get('/:id', requireRole('SUPER_ADMIN', 'IMAM'), async (req, res) => {
  if (req.user.role === 'IMAM' && req.params.id !== req.user.mosqueId) return res.status(403).json({ error: 'Accès refusé' });
  const m = await Mosque.findById(req.params.id);
  m ? res.json(m) : res.status(404).json({ error: 'Introuvable' });
});
module.exports = router;
