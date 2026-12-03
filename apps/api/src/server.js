const mongoose = require('mongoose');
const app = require('./app');
const { startWorker } = require('./services/dispatch');

(async () => {
  for (const k of ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) if (!process.env[k]) throw new Error(`${k} manquant (voir .env.example)`);
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  startWorker();
  app.listen(process.env.PORT || 3001, () => console.log('API sur :' + (process.env.PORT || 3001)));
})();
