# UMMAH CONNECT — Architecture (Phase 1)

## 1. Principes directeurs
- **Privacy by Design** : données sociales, données de présence et données d'identité sont dans des modules et tables séparés ; consentement explicite et révocable (table `Consent`).
- **Multi-tenant strict** : chaque ligne métier porte `mosqueId` (et `organizationId`). Toute requête passe par un `TenantGuard` qui injecte le périmètre de l'utilisateur ; aucune requête sans filtre de tenant.
- **Offline first** : le mobile écrit dans SQLite, pousse une file d'opérations (`outbox`) et tire les changements (`/sync/pull?since=`). Conflits : *last-write-wins* par champ + `updatedAt`/`version`.
- **Canaux de communication abstraits** : interface `ChannelProvider` (PUSH, SMS, WHATSAPP, INTERNAL). Aucun envoi simulé comme réussi : sans fournisseur configuré, le statut est `FAILED_NO_PROVIDER`.
- **Interdits** : géolocalisation permanente, reconnaissance faciale, score de religiosité, sanction liée à l'absence.

## 2. Vue d'ensemble

```mermaid
flowchart LR
  subgraph Clients
    M[Mobile Expo<br/>SQLite offline]
    W[Web Next.js<br/>Admin + Partenaires]
  end
  M & W -->|HTTPS JWT| API[API Express]
  M <-->|WebSocket| API
  API --> PG[(MongoDB)]
  API --> 
  R --> Q[Worker (file Mongo)]
  Q --> FCM[FCM / APNs]
  Q --> SMS[Africa's Talking / Twilio / local]
  Q --> WA[WhatsApp Cloud API]
  API --> S3[(S3 compatible)]
```

## 3. Moteur de distribution

```mermaid
sequenceDiagram
  participant A as Admin
  participant API
  participant Q as Worker
  participant P as Push
  participant S as SMS
  A->>API: POST /communication/campaigns
  API->>API: filtre consentements + désabonnements + déduplication (idempotencyKey)
  API->>Q: 1 job / destinataire
  Q->>P: canal préféré = PUSH ?
  alt échec ou pas de token
    Q->>S: bascule SMS si règle fallback + consentement SMS
  end
  Q->>API: MessageDelivery(status, cost)
```

Règles : retry exponentiel (3 tentatives), `idempotencyKey = campaignId:memberId:channel`, contenu sensible interdit dans les notifications (le payload push ne contient qu'un titre générique + id).

## 4. Matrice RBAC (extrait)

| Permission | SUPER_ADMIN | IMAM | AGENT | SOCIAL | MEMBER | PARTNER |
|---|---|---|---|---|---|---|
| mosque:manage | ✔ | own | | | | |
| member:read | ✔ | own | own* | | self | |
| member:write | ✔ | own | own | | self | |
| event:write | ✔ | own | | | | |
| attendance:write | | ✔ | ✔ | | self | |
| followup:read | | ✔ | ✔** | | | |
| social:read | | ✔ | | ✔ | self | |
| social:write | | | ✔ (créer) | ✔ | self | |
| campaign:send | ✔ | own | | | | |
| finance:read | ✔ | own | | | | agrégé |
| report:partner | ✔ | | | | | ✔ anonymisé |
(* membres ayant consenti ; ** uniquement ceux avec consentement FOLLOW_UP actif)

Les partenaires n'ont **aucun** accès aux tables `Member`, `Attendance`, `FollowUpRequest`, `SocialRequest` : uniquement à des vues d'agrégats (`Report`).

## 5. Modèle de données
Voir `apps/api/src/models/index.js` (source de vérité).

```mermaid
erDiagram
  Organization ||--o{ Mosque : has
  Mosque ||--o{ Member : has
  Mosque ||--o{ Event : hosts
  Member ||--o{ Consent : gives
  Member ||--o{ EventRegistration : registers
  Event ||--o{ Attendance : records
  Member ||--o{ SocialRequest : submits
  SocialRequest ||--o{ SocialIntervention : gets
  Mosque ||--o{ CommunicationCampaign : sends
  CommunicationCampaign ||--o{ MessageDelivery : produces
  Mosque ||--o{ Donation : receives
  Mosque ||--o{ HumanitarianProject : runs
  Partner ||--o{ HumanitarianProject : funds
  User ||--o{ AuditLog : acts
```

## 6. API (v1, préfixe `/api/v1`)
- `POST /auth/login`, `/auth/otp/request`, `/auth/otp/verify`, `/auth/refresh`
- `GET/POST /mosques`, `GET/PATCH /mosques/:id`
- `GET/POST /members`, `GET/PATCH/DELETE /members/:id`, `POST /members/:id/consents`
- `GET/POST /events`, `POST /events/:id/register`, `POST /events/:id/attendance`
- `POST /communication/campaigns`, `GET /communication/campaigns`, `POST /communication/unsubscribe`
- `GET /dashboard/summary`
- `GET /sync/pull`, `POST /sync/push` (Phase 3)
- Docs Swagger : `/api/docs`

## 7. Conformité RDC
Collecte minimale, finalité déclarée, droits d'accès/rectification/suppression (endpoints `DELETE /members/:id` = anonymisation), journal d'audit, conservation limitée. À faire valider par un juriste local (loi n° 20/017 du 25 novembre 2020 sur le numérique — à confirmer).

## 8. Feuille de route
Phase 2 (ce dépôt) : auth, mosquées, membres, activités, communication Push/SMS, dashboard.
Phase 3 : messagerie, suivi, social, sync offline. Phase 4 : dons, partenaires, WhatsApp, Mobile Money. Phase 5 : tests E2E, sécurité, déploiement.
