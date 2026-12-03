// Crée (ou met à jour) une mosquée et un compte de gestion, sans passer par le seed.
// Les valeurs sont lues dans l'environnement : aucun secret n'est écrit dans le code.
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Mosque, User } = require('./models');

(async () => {
  const { MONGODB_URI, ADMIN_PHONE, ADMIN_PASSWORD, MOSQUE_NAME, ADMIN_ROLE = 'IMAM' } = process.env;
  if (!MONGODB_URI || !ADMIN_PHONE || !ADMIN_PASSWORD) throw new Error('Définir MONGODB_URI, ADMIN_PHONE et ADMIN_PASSWORD');
  if (!/^\+\d{8,15}$/.test(ADMIN_PHONE)) throw new Error('ADMIN_PHONE : format international, ex. +243XXXXXXXXX');
  if (ADMIN_PASSWORD.length < 12) throw new Error('ADMIN_PASSWORD : 12 caractères minimum');
  if (!['IMAM', 'SUPER_ADMIN'].includes(ADMIN_ROLE)) throw new Error('ADMIN_ROLE : IMAM ou SUPER_ADMIN');

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 15000 });

  const set = { role: ADMIN_ROLE, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), active: true };
  if (ADMIN_ROLE === 'IMAM') {
    if (!MOSQUE_NAME) throw new Error('MOSQUE_NAME requis pour un imam');
    const mosque = (await Mosque.findOne({ name: MOSQUE_NAME })) || (await Mosque.create({ name: MOSQUE_NAME }));
    set.mosqueId = mosque._id;
  }
  await User.updateOne({ phone: ADMIN_PHONE }, { $set: set }, { upsert: true });

  console.log(`Compte prêt : ${ADMIN_PHONE} (${ADMIN_ROLE})`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
