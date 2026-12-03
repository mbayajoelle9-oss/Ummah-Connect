# Déploiement : MongoDB Atlas + Render (API) + Vercel (web)

## 1. MongoDB Atlas
1. Créer un cluster (M0 gratuit pour démarrer, M10+ pour la production).
2. *Database Access* : créer un utilisateur dédié (mot de passe fort), droits `readWrite` sur la base `ummah`.
3. *Network Access* : Render n'a pas d'IP fixe sur le plan Starter → autoriser `0.0.0.0/0` **ou** utiliser les IP sortantes Render (Settings → Outbound IPs) si disponibles. L'accès reste protégé par l'utilisateur et le mot de passe.
4. *Connect → Drivers* : copier l'URI `mongodb+srv://…/ummah?retryWrites=true&w=majority`.
5. Activer les sauvegardes (Cloud Backup) dès le plan M10.

## 2. Render (API)
1. Pousser le dépôt sur GitHub.
2. Render → *New → Blueprint* → choisir le dépôt (lit `render.yaml`), ou créer un *Web Service* à la main : Root Directory `apps/api`, Build `npm install`, Start `npm start`, Health check `/api/v1/health`.
3. Renseigner `MONGODB_URI` (Atlas) et, une fois le web déployé, `WEB_ORIGIN` (URL Vercel). Les secrets JWT sont générés automatiquement.
4. Données de démo (une seule fois) : onglet *Shell* de Render → `SEED_PASSWORD='un-mot-de-passe-fort' npm run seed:prod`.
5. Vérifier : `https://<service>.onrender.com/api/v1/health` renvoie `{"ok":true}`.

**Important — plan gratuit** : le service s'endort après ~15 min d'inactivité. Le premier appel prend alors ~30 s, et la file d'envoi des SMS (worker intégré à l'API) est à l'arrêt tant que le service dort. Pour un usage réel, prendre le plan Starter, ou séparer le worker.

## 3. Vercel (web)
1. *Add New → Project* → importer le dépôt, **Root Directory = `apps/web`**, framework Next.js.
2. Variable d'environnement : `API_URL = https://<service>.onrender.com/api/v1` (utilisée côté serveur uniquement : le navigateur ne parle jamais directement à l'API et ne voit jamais les jetons).
3. Déployer, puis recopier l'URL Vercel dans `WEB_ORIGIN` sur Render.

## 4. Après le déploiement
- Se connecter avec les comptes du seed, puis **changer ou supprimer les comptes de démonstration**.
- SMS : renseigner `SMS_PROVIDER=africastalking`, `AT_USERNAME`, `AT_API_KEY` sur Render (voir `.env.example`).
- Ne jamais committer `.env` ; les secrets vivent uniquement dans Render, Vercel et Atlas.
