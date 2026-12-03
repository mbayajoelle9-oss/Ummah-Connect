const router = require('express').Router();
const { z } = require('zod');
const { Campaign } = require('../models');
const { requireRole, tenantFilter, resolveMosqueId } = require('../middleware/auth');
const { createCampaign } = require('../services/dispatch');

router.use(requireRole('SUPER_ADMIN', 'IMAM'));
router.post('/campaigns', async (req, res) => {
  const { mosqueId, ...d } = z.object({
    title: z.string(), body: z.string().max(480), channel: z.enum(['PUSH', 'SMS']), fallbackToSms: z.boolean(),
    scheduledAt: z.coerce.date().optional(), mosqueId: z.string().optional(),
  }).parse(req.body);
  res.status(201).json(await createCampaign(req.user, resolveMosqueId(req.user, mosqueId), d));
});
router.get('/campaigns', async (req, res) => res.json(await Campaign.find(tenantFilter(req.user)).sort('-createdAt').limit(50)));
module.exports = router;
