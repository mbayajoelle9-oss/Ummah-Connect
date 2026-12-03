# UMMAH CONNECT

Monorepo pnpm : `apps/api` (Node/Express + MongoDB/Mongoose), `apps/web` (Next.js), `apps/mobile` (Expo), `packages/*`, `infrastructure`, `documentation`.

## Déploiement (production)
API sur **Render**, base sur **MongoDB Atlas**, web sur **Vercel** : voir `documentation/DEPLOIEMENT.md` et `render.yaml`.
Variables : Render → `MONGODB_URI`, `WEB_ORIGIN` (+ secrets JWT générés) ; Vercel → `API_URL` (URL Render + `/api/v1`).

## Démarrage
```bash
cp .env.example .env     # renseigner JWT_ACCESS_SECRET, JWT_REFRESH_SECRET (longues chaînes aléatoires) et SEED_PASSWORD
docker compose -f infrastructure/docker-compose.yml up -d   # MongoDB (ou utiliser MongoDB Atlas via MONGODB_URI)
pnpm install
pnpm db:seed             # données fictives
pnpm dev:api             # http://localhost:3001/api/v1/health
pnpm dev:web             # http://localhost:3000
pnpm dev:mobile          # Expo
pnpm --filter api test   # tests d'isolation
```
Connexion : `POST /api/v1/auth/login` avec `{phone:"+243000000002", password:<SEED_PASSWORD>}`. Pour le dashboard web en démo : `DEMO_ACCESS_TOKEN` dans `apps/web/.env.local`.

## État
Fait : API Express/MongoDB (auth JWT + refresh, RBAC, isolation par mosquée, membres avec consentements et anonymisation, activités avec inscriptions et présence volontaire, campagnes SMS/Push en file persistante, **suivi communautaire** volontaire sans score, **assistance sociale** avec workflow en 7 étapes et interventions, journal d'audit). Web Next.js (interface moderne : mode clair/sombre, mobile, graphiques, états vides, accessibilité) : connexion (cookies httpOnly, jetons jamais visibles du navigateur), tableau de bord, membres, activités, suivi, assistance sociale.
**Non vérifié** : le code n'a pas pu être installé ni exécuté dans l'environnement de création (pas de réseau). Seuls les tests purs (isolation, workflow) et la syntaxe ont été vérifiés.
Prochain : USSD, application mobile Expo (hors connexion), dons/finances, partenaires, WhatsApp, Mobile Money, OTP/MFA, tests d'intégration.
