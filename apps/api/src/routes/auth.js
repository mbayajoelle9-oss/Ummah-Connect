const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { User } = require('../models');
const audit = require('../services/audit');

const tokens = (u) => ({
  accessToken: jwt.sign({ sub: String(u._id), role: u.role, mosqueId: u.mosqueId ? String(u.mosqueId) : null, memberId: u.memberId ? String(u.memberId) : null }, process.env.JWT_ACCESS_SECRET, { expiresIn: '15m' }),
  refreshToken: jwt.sign({ sub: String(u._id) }, process.env.JWT_REFRESH_SECRET, { expiresIn: '30d' }),
});
router.post('/login', rateLimit({ windowMs: 60_000, limit: 5 }), async (req, res) => {
  const { phone, password } = z.object({ phone: z.string(), password: z.string().min(8) }).parse(req.body);
  const u = await User.findOne({ phone });
  if (!u?.active || !u.passwordHash || !(await bcrypt.compare(password, u.passwordHash))) return res.status(401).json({ error: 'Identifiants invalides' });
  // TODO: MFA obligatoire pour SUPER_ADMIN / IMAM / SOCIAL.
  await audit(u._id, 'LOGIN', 'User', u._id);
  res.json(tokens(u));
});
router.post('/refresh', async (req, res) => {
  try {
    const p = jwt.verify(req.body.refreshToken, process.env.JWT_REFRESH_SECRET);
    const u = await User.findById(p.sub);
    if (!u?.active) throw new Error();
    res.json(tokens(u));
  } catch { res.status(401).json({ error: 'Jeton invalide' }); }
});
module.exports = router;
