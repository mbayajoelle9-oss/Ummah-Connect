// Données FICTIVES uniquement. Le mot de passe de démo vient de SEED_PASSWORD (ne rien committer).
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { Mosque, User, Member, Event } = require('./models');

(async () => {
  if (!process.env.SEED_PASSWORD || process.env.SEED_PASSWORD.length < 8) throw new Error('Définir SEED_PASSWORD (8+ caractères) dans .env');
  await mongoose.connect(process.env.MONGODB_URI);
  const hash = await bcrypt.hash(process.env.SEED_PASSWORD, 10);
  const mosque = await Mosque.create({ name: 'Mosquée Démo', city: 'Kinshasa', commune: 'Lingwala' });
  await User.create([{ phone: '+243000000001', role: 'SUPER_ADMIN', passwordHash: hash }, { phone: '+243000000002', role: 'IMAM', mosqueId: mosque._id, passwordHash: hash }]);
  await Member.create([['Amina', 'Demo', '+243000000101'], ['Yusuf', 'Test', '+243000000102'], ['Fatima', 'Exemple', '+243000000103']]
    .map(([firstName, lastName, phone]) => ({ mosqueId: mosque._id, firstName, lastName, phone, consents: [{ type: 'SMS', granted: true }] })));
  await Event.create({ mosqueId: mosque._id, category: 'JUMUAH', title: 'Prière du vendredi', startsAt: new Date(Date.now() + 3 * 864e5) });
  console.log('Seed OK : +243000000001 (super admin), +243000000002 (imam)');
  await mongoose.disconnect();
})();
