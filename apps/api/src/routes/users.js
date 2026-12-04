const router = require('express').Router();
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const { User, Mosque } = require('../models');
const { requireRole } = require('../middleware/auth');
const audit = require('../services/audit');
const { creatableRoles, needsMosque, canManage, generatePassword } = require('../services/userPolicy');

const manager = requireRole('SUPER_ADMIN', 'IMAM');
const hash = (p) => bcrypt.hash(p, 12);
const clean = (u) => { const o = u.toObject ? u.toObject() : { ...u }; delete o.passwordHash; delete o.__v; return o; };
const ROLES = ['SUPER_ADMIN', 'IMAM', 'AGENT', 'SOCIAL'];

// --- Mon compte -------------------------------------------------------------
router.get('/me', async (req, res) => {
  const u = await User.findById(req.user.sub).populate('mosqueId', 'name');
  if (!u?.active) return res.status(401).json({ error: 'Non authentifié' });
  res.json({ id: String(u._id), phone: u.phone, role: u.role, mosque: u.mosqueId ? { id: String(u.mosqueId._id), name: u.mosqueId.name } : null });
});

// 400 (et non 401) en cas d'erreur du mot de passe actuel : le web redirige vers /login sur un 401.
router.post('/me/password', rateLimit({ windowMs: 60_000, limit: 5 }), async (req, res) => {
  const { currentPassword, newPassword } = z.object({ currentPassword: z.string(), newPassword: z.string().min(12).max(100) }).parse(req.body);
  const u = await User.findById(req.user.sub);
  if (!u?.passwordHash || !(await bcrypt.compare(currentPassword, u.passwordHash))) return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
  u.passwordHash = await hash(newPassword);
  await u.save();
  await audit(u._id, 'PASSWORD_CHANGE', 'User', u._id);
  res.json({ ok: true });
});

// --- Gestion des comptes ----------------------------------------------------
router.get('/', manager, async (req, res) => {
  let filter;
  if (req.user.role === 'SUPER_ADMIN') filter = req.query.mosqueId ? { mosqueId: String(req.query.mosqueId) } : {};
  else if (!req.user.mosqueId) return res.status(403).json({ error: 'Aucune mosquée associée' });
  else filter = { mosqueId: req.user.mosqueId, role: { $ne: 'SUPER_ADMIN' } };
  const users = await User.find(filter).sort('role phone').limit(200).select('-passwordHash -__v').populate('mosqueId', 'name');
  res.json(users);
});

router.post('/', manager, async (req, res) => {
  const d = z.object({
    phone: z.string().regex(/^\+\d{8,15}$/, 'Numéro au format international, ex. +243…'),
    role: z.enum(ROLES), mosqueId: z.string().optional(),
    email: z.string().email().optional(), password: z.string().min(12).max(100).optional(),
  }).parse(req.body);
  if (!creatableRoles(req.user).includes(d.role)) return res.status(403).json({ error: 'Rôle non autorisé' });

  let mosqueId = null;
  if (needsMosque(d.role)) {
    mosqueId = req.user.role === 'SUPER_ADMIN' ? d.mosqueId : req.user.mosqueId; // l'imam crée toujours dans SA mosquée
    if (!mosqueId) return res.status(400).json({ error: 'Choisissez une mosquée' });
    if (!(await Mosque.exists({ _id: mosqueId }))) return res.status(404).json({ error: 'Mosquée introuvable' });
  }
  const temporary = d.password ? null : generatePassword();
  const u = await User.create({ phone: d.phone, email: d.email, role: d.role, mosqueId, active: true, passwordHash: await hash(d.password ?? temporary) });
  await audit(req.user.sub, 'USER_CREATE', 'User', u._id);
  res.status(201).json({ ...clean(u), ...(temporary && { temporaryPassword: temporary }) });
});

router.patch('/:id', manager, async (req, res) => {
  const d = z.object({ active: z.boolean().optional(), role: z.enum(ROLES).optional(), email: z.string().email().optional() }).strict().parse(req.body);
  const target = await User.findById(req.params.id);
  if (!target || !canManage(req.user, target)) return res.status(404).json({ error: 'Introuvable' });
  if (String(target._id) === req.user.sub && (d.active === false || d.role)) return res.status(400).json({ error: 'Vous ne pouvez pas modifier votre propre rôle ni vous désactiver' });
  if (d.role) {
    if (!creatableRoles(req.user).includes(d.role)) return res.status(403).json({ error: 'Rôle non autorisé' });
    if (needsMosque(d.role) && !target.mosqueId) return res.status(400).json({ error: "Ce compte n'est rattaché à aucune mosquée" });
  }
  Object.assign(target, d);
  await target.save();
  await audit(req.user.sub, 'USER_UPDATE', 'User', target._id);
  res.json(clean(target));
});

// Mot de passe provisoire : affiché une seule fois à celui qui le demande.
router.post('/:id/reset-password', manager, async (req, res) => {
  const target = await User.findById(req.params.id);
  if (!target || !canManage(req.user, target)) return res.status(404).json({ error: 'Introuvable' });
  if (String(target._id) === req.user.sub) return res.status(400).json({ error: 'Utilisez « Changer mon mot de passe »' });
  const temporary = generatePassword();
  target.passwordHash = await hash(temporary);
  await target.save();
  await audit(req.user.sub, 'USER_PASSWORD_RESET', 'User', target._id);
  res.json({ temporaryPassword: temporary });
});

module.exports = router;
