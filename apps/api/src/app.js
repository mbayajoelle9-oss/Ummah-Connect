const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { ZodError } = require('zod');
const { requireAuth } = require('./middleware/auth');

const app = express();
app.set('trust proxy', 1); // Render place l'API derrière un proxy : nécessaire pour le rate limiting
app.use(helmet(), express.json({ limit: '100kb' }), rateLimit({ windowMs: 60_000, limit: 200 }));
app.use(cors({ origin: process.env.WEB_ORIGIN ? process.env.WEB_ORIGIN.split(',') : false }));
app.get('/api/v1/health', (_q, r) => r.json({ ok: true }));
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1', requireAuth);
app.use('/api/v1/mosques', require('./routes/mosques'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/members', require('./routes/members'));
app.use('/api/v1/events', require('./routes/events'));
app.use('/api/v1/communication', require('./routes/communication'));
app.use('/api/v1/social', require('./routes/social'));
app.use('/api/v1/followup', require('./routes/followup'));
app.use('/api/v1/dashboard', require('./routes/dashboard'));

app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: 'Validation', details: err.issues });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Identifiant invalide' });
  if (err.code === 11000) return res.status(409).json({ error: 'Doublon' });
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Erreur interne' });
});
module.exports = app;
